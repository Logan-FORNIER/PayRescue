import { NextResponse } from "next/server";
import { createStripeClient } from "@/lib/stripe-client";
import { createAdminClient, getRuntimeVar } from "@/lib/supabase/admin";
import { signCardUpdateToken, timingSafeStringEqual } from "@/lib/card-token";
import { sendDunningEmail } from "@/lib/mailer";
import { sendVipAlert } from "@/lib/alerts";
import { normalizeCurrency } from "@/lib/money";
import type { DeclineCategory } from "@/lib/dunning-engine";

export const runtime = "nodejs";

interface DueActionRow {
  id: string;
  case_id: string;
  org_id: string;
  action_type: "email" | "stripe_retry" | "vip_alert";
  step_index: number;
  recovery_cases: {
    id: string;
    stripe_invoice_id: string;
    stripe_customer_id: string;
    customer_email: string;
    customer_name: string | null;
    customer_locale: string;
    amount_due_cents: number;
    currency: string;
    decline_code: string;
    decline_category: DeclineCategory;
    status: string;
  } | null;
  organizations: {
    name: string;
    brand_color?: string;
    vip_webhook_url: string | null;
  } | null;
}

export async function POST(request: Request) {
  const expectedSecret = await getRuntimeVar("CRON_SECRET");
  const authHeader = request.headers.get("authorization");

  if (
    !expectedSecret ||
    !authHeader ||
    !timingSafeStringEqual(authHeader, `Bearer ${expectedSecret}`)
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createAdminClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase admin client not configured." },
      { status: 503 }
    );
  }

  const nowIso = new Date().toISOString();
  const { data: rows, error } = await supabase
    .from("dunning_actions")
    .select(
      `
      id, case_id, org_id, action_type, step_index,
      recovery_cases (
        id, stripe_invoice_id, stripe_customer_id, customer_email,
        customer_name, customer_locale, amount_due_cents, currency,
        decline_code, decline_category, status
      ),
      organizations (
        name, brand_color, vip_webhook_url
      )
    `
    )
    .eq("status", "scheduled")
    .lte("scheduled_for", nowIso)
    .order("scheduled_for", { ascending: true })
    .limit(25);

  if (error || !rows) {
    return NextResponse.json(
      { error: "Failed to query scheduled dunning actions." },
      { status: 500 }
    );
  }

  const dueActions = rows as unknown as DueActionRow[];
  const appUrl =
    (await getRuntimeVar("NEXT_PUBLIC_APP_URL")) ??
    "https://payrescue.logan-fornier.workers.dev";
  const resendApiKey = await getRuntimeVar("RESEND_API_KEY");
  const emailFrom =
    (await getRuntimeVar("EMAIL_FROM")) ?? "PayRescue <onboarding@resend.dev>";
  const tokenSecret = await getRuntimeVar("CARD_UPDATE_TOKEN_SECRET");
  const stripeSecret = await getRuntimeVar("STRIPE_SECRET_KEY");
  const stripe = stripeSecret ? createStripeClient(stripeSecret) : null;

  let processed = 0;
  let skipped = 0;
  let failed = 0;

  for (const action of dueActions) {
    const kase = action.recovery_cases;
    const org = action.organizations;

    if (!kase || kase.status !== "recovering") {
      await supabase
        .from("dunning_actions")
        .update({ status: "skipped", executed_at: new Date().toISOString() })
        .eq("id", action.id);
      skipped += 1;
      continue;
    }

    const currency = normalizeCurrency(kase.currency);

    if (action.action_type === "email") {
      const token = signCardUpdateToken(
        {
          caseId: kase.id,
          orgId: action.org_id,
          stripeCustomerId: kase.stripe_customer_id,
          stripeInvoiceId: kase.stripe_invoice_id,
        },
        undefined,
        tokenSecret
      );

      const res = await sendDunningEmail({
        resendApiKey,
        from: emailFrom,
        input: {
          to: kase.customer_email,
          customerName: kase.customer_name,
          orgName: org?.name ?? "Votre fournisseur",
          brandColor: org?.brand_color,
          amountDueCents: Number(kase.amount_due_cents),
          currency,
          category: kase.decline_category,
          stepIndex: action.step_index,
          locale: kase.customer_locale,
          cardUpdateUrl: `${appUrl}/update-card/${token}`,
        },
      });

      await supabase
        .from("dunning_actions")
        .update({
          status: res.ok ? "sent" : "failed",
          executed_at: new Date().toISOString(),
          provider_message_id: res.messageId ?? null,
          error_message: res.error ?? null,
        })
        .eq("id", action.id);

      if (res.ok) processed += 1;
      else failed += 1;
    } else if (action.action_type === "vip_alert") {
      if (!org?.vip_webhook_url) {
        await supabase
          .from("dunning_actions")
          .update({ status: "skipped", executed_at: new Date().toISOString() })
          .eq("id", action.id);
        skipped += 1;
        continue;
      }

      const res = await sendVipAlert({
        webhookUrl: org.vip_webhook_url,
        customerEmail: kase.customer_email,
        customerName: kase.customer_name,
        amountDueCents: Number(kase.amount_due_cents),
        currency,
        declineCode: kase.decline_code,
        stripeInvoiceId: kase.stripe_invoice_id,
      });

      await supabase
        .from("dunning_actions")
        .update({
          status: res.ok ? "sent" : "failed",
          executed_at: new Date().toISOString(),
          error_message: res.error ?? null,
        })
        .eq("id", action.id);

      if (res.ok) processed += 1;
      else failed += 1;
    } else if (action.action_type === "stripe_retry") {
      if (!stripe) {
        await supabase
          .from("dunning_actions")
          .update({
            status: "failed",
            executed_at: new Date().toISOString(),
            error_message: "STRIPE_SECRET_KEY missing",
          })
          .eq("id", action.id);
        failed += 1;
        continue;
      }

      const { data: conn } = await supabase
        .from("stripe_connections")
        .select("stripe_account_id")
        .eq("org_id", action.org_id)
        .maybeSingle();

      if (!conn?.stripe_account_id) {
        await supabase
          .from("dunning_actions")
          .update({
            status: "failed",
            executed_at: new Date().toISOString(),
            error_message: "No connected Stripe account",
          })
          .eq("id", action.id);
        failed += 1;
        continue;
      }

      try {
        await stripe.invoices.pay(kase.stripe_invoice_id, undefined, {
          stripeAccount: String(conn.stripe_account_id),
        });
        await supabase
          .from("dunning_actions")
          .update({ status: "sent", executed_at: new Date().toISOString() })
          .eq("id", action.id);
        processed += 1;
      } catch (err) {
        await supabase
          .from("dunning_actions")
          .update({
            status: "failed",
            executed_at: new Date().toISOString(),
            error_message: err instanceof Error ? err.message : "Stripe retry failed",
          })
          .eq("id", action.id);
        failed += 1;
      }
    }
  }

  return NextResponse.json(
    { ok: true, scanned: dueActions.length, processed, skipped, failed },
    { status: 200 }
  );
}
