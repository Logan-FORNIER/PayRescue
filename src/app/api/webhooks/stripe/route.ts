import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createStripeClient } from "@/lib/stripe-client";
import { createAdminClient, getRuntimeVar } from "@/lib/supabase/admin";
import { normalizeCurrency } from "@/lib/money";
import {
  buildDunningSchedule,
  classifyDeclineCode,
} from "@/lib/dunning-engine";

export const runtime = "nodejs";

function extractDeclineCode(invoice: Stripe.Invoice): string {
  const errorCode = invoice.last_finalization_error?.decline_code;
  if (typeof errorCode === "string" && errorCode.length > 0) {
    return errorCode;
  }
  const fallbackCode = invoice.last_finalization_error?.code;
  if (typeof fallbackCode === "string" && fallbackCode.length > 0) {
    return fallbackCode;
  }
  return "generic_decline";
}

export async function POST(request: Request) {
  const stripeKey = await getRuntimeVar("STRIPE_SECRET_KEY");
  const webhookSecret = await getRuntimeVar("STRIPE_WEBHOOK_SECRET");

  if (!stripeKey || !webhookSecret) {
    return NextResponse.json(
      { error: "Stripe webhook environment variables are not configured." },
      { status: 503 }
    );
  }

  const stripe = createStripeClient(stripeKey);

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature header." }, { status: 400 });
  }

  const rawBody = await request.text();
  let event: Stripe.Event;

  try {
    event = await stripe.webhooks.constructEventAsync(
      rawBody,
      signature,
      webhookSecret,
      undefined,
      Stripe.createSubtleCryptoProvider()
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid signature";
    return NextResponse.json({ error: `Webhook signature failed: ${message}` }, { status: 400 });
  }

  const supabase = await createAdminClient();
  if (!supabase) {
    return NextResponse.json(
      { received: true, mode: "dry_run_no_supabase", eventId: event.id },
      { status: 200 }
    );
  }

  // Strict idempotency check via primary key on webhook_events
  const { error: idempotencyError } = await supabase.from("webhook_events").insert({
    stripe_event_id: event.id,
    event_type: event.type,
    payload: event as unknown as Record<string, unknown>,
  });

  if (idempotencyError) {
    // 23505 = unique_violation -> already processed
    if (idempotencyError.code === "23505") {
      return NextResponse.json({ received: true, deduplicated: true }, { status: 200 });
    }
    return NextResponse.json(
      { error: "Failed to persist webhook event." },
      { status: 500 }
    );
  }

  const stripeAccountId = event.account ?? null;
  let orgId: string | null = null;
  let vipThresholdCents = 10000;

  if (stripeAccountId) {
    const { data: connection } = await supabase
      .from("stripe_connections")
      .select("org_id, organizations(vip_threshold_cents)")
      .eq("stripe_account_id", stripeAccountId)
      .maybeSingle();

    if (connection?.org_id) {
      orgId = String(connection.org_id);
      const orgRel = connection.organizations as
        | { vip_threshold_cents?: number }
        | null
        | undefined;
      if (typeof orgRel?.vip_threshold_cents === "number") {
        vipThresholdCents = orgRel.vip_threshold_cents;
      }
    }
  }

  if (event.type === "invoice.payment_failed" && orgId) {
    const invoice = event.data.object as Stripe.Invoice;
    const declineCode = extractDeclineCode(invoice);
    const category = classifyDeclineCode(declineCode);
    const amountDueCents = Math.max(1, invoice.amount_due ?? 0);
    const currency = normalizeCurrency(invoice.currency);
    const isVip = amountDueCents >= vipThresholdCents;
    const customerId =
      typeof invoice.customer === "string"
        ? invoice.customer
        : (invoice.customer?.id ?? "unknown_customer");
    const subRef = invoice.parent?.subscription_details?.subscription;
    const subscriptionId =
      typeof subRef === "string" ? subRef : (subRef?.id ?? null);

    const { data: recoveryCase } = await supabase
      .from("recovery_cases")
      .upsert(
        {
          org_id: orgId,
          stripe_invoice_id: invoice.id,
          stripe_customer_id: customerId,
          stripe_subscription_id: subscriptionId,
          customer_email: invoice.customer_email ?? "unknown@example.com",
          customer_name: invoice.customer_name ?? null,
          amount_due_cents: amountDueCents,
          currency,
          decline_code: declineCode,
          decline_category: category,
          status: "recovering",
          is_vip: isVip,
          hosted_invoice_url: invoice.hosted_invoice_url ?? null,
          attempt_count: Math.max(1, invoice.attempt_count ?? 1),
        },
        { onConflict: "stripe_invoice_id" }
      )
      .select("id")
      .single();

    if (recoveryCase?.id) {
      // Prevent duplicate dunning schedules when Stripe fires subsequent retry failures
      const { count: existingActionsCount } = await supabase
        .from("dunning_actions")
        .select("id", { count: "exact", head: true })
        .eq("case_id", recoveryCase.id);

      if ((existingActionsCount ?? 0) === 0) {
        const plannedActions = buildDunningSchedule({
          category,
          occurredAt: new Date(event.created * 1000),
          isVip,
        });

        await supabase.from("dunning_actions").insert(
          plannedActions.map((action) => ({
            case_id: recoveryCase.id,
            org_id: orgId,
            action_type: action.actionType,
            step_index: action.stepIndex,
            status: "scheduled",
            scheduled_for: action.scheduledFor.toISOString(),
          }))
        );
      }
    }
  } else if (event.type === "invoice.payment_succeeded") {
    const invoice = event.data.object as Stripe.Invoice;
    const amountPaidCents = Math.max(0, invoice.amount_paid ?? 0);

    const { data: updatedCase } = await supabase
      .from("recovery_cases")
      .update({
        status: "recovered",
        recovered_amount_cents: amountPaidCents,
        resolved_at: new Date().toISOString(),
      })
      .eq("stripe_invoice_id", invoice.id)
      .eq("status", "recovering")
      .select("id")
      .maybeSingle();

    if (updatedCase?.id) {
      await supabase
        .from("dunning_actions")
        .update({ status: "skipped" })
        .eq("case_id", updatedCase.id)
        .eq("status", "scheduled");
    }
  } else if (event.type === "customer.subscription.deleted") {
    const subscription = event.data.object as Stripe.Subscription;
    await supabase
      .from("recovery_cases")
      .update({
        status: "canceled",
        resolved_at: new Date().toISOString(),
      })
      .eq("stripe_subscription_id", subscription.id)
      .eq("status", "recovering");
  }

  await supabase
    .from("webhook_events")
    .update({ org_id: orgId, processed_at: new Date().toISOString() })
    .eq("stripe_event_id", event.id);

  return NextResponse.json({ received: true, eventId: event.id }, { status: 200 });
}
