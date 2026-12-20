import { NextResponse } from "next/server";
import { z } from "zod";
import { createStripeClient } from "@/lib/stripe-client";
import { verifyCardUpdateToken } from "@/lib/card-token";
import { createAdminClient, getRuntimeVar } from "@/lib/supabase/admin";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

const CardUpdateSchema = z.object({
  token: z.string().min(10),
  action: z.enum(["create_setup_intent", "pay_invoice"]),
  paymentMethodId: z.string().optional(),
});

export async function POST(request: Request) {
  const rl = checkRateLimit({
    key: `card-update:${getClientIp(request)}`,
    limit: 15,
    windowMs: 10 * 60 * 1000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Trop de requêtes. Patientez quelques instants." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON invalide." }, { status: 400 });
  }

  const parsed = CardUpdateSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Paramètres invalides." }, { status: 400 });
  }

  const tokenSecret = await getRuntimeVar("CARD_UPDATE_TOKEN_SECRET");
  const payload = verifyCardUpdateToken(parsed.data.token, tokenSecret);
  if (!payload) {
    return NextResponse.json(
      { error: "Lien expiré ou signature invalide." },
      { status: 401 }
    );
  }

  const stripeSecret = await getRuntimeVar("STRIPE_SECRET_KEY");
  const supabase = await createAdminClient();
  if (!stripeSecret || !supabase) {
    return NextResponse.json(
      { error: "Configuration Stripe ou Supabase incomplète." },
      { status: 503 }
    );
  }

  const { data: conn } = await supabase
    .from("stripe_connections")
    .select("stripe_account_id")
    .eq("org_id", payload.orgId)
    .maybeSingle();

  if (!conn?.stripe_account_id) {
    return NextResponse.json(
      { error: "Compte Stripe marchand introuvable." },
      { status: 404 }
    );
  }

  const stripe = createStripeClient(stripeSecret);
  const stripeAccount = String(conn.stripe_account_id);

  if (parsed.data.action === "create_setup_intent") {
    const setupIntent = await stripe.setupIntents.create(
      {
        customer: payload.stripeCustomerId,
        usage: "off_session",
        metadata: {
          payrescue_case_id: payload.caseId,
          stripe_invoice_id: payload.stripeInvoiceId,
        },
      },
      { stripeAccount }
    );

    return NextResponse.json({ clientSecret: setupIntent.client_secret }, { status: 200 });
  }

  if (!parsed.data.paymentMethodId) {
    return NextResponse.json(
      { error: "paymentMethodId requis pour régler la facture." },
      { status: 400 }
    );
  }

  await stripe.customers.update(
    payload.stripeCustomerId,
    {
      invoice_settings: {
        default_payment_method: parsed.data.paymentMethodId,
      },
    },
    { stripeAccount }
  );

  const paidInvoice = await stripe.invoices.pay(
    payload.stripeInvoiceId,
    { payment_method: parsed.data.paymentMethodId },
    { stripeAccount }
  );

  return NextResponse.json(
    {
      ok: true,
      invoiceStatus: paidInvoice.status,
      amountPaidCents: paidInvoice.amount_paid,
    },
    { status: 200 }
  );
}
