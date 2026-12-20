import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminClient, getRuntimeVar } from "@/lib/supabase/admin";
import { getOrCreateUserOrganization } from "@/lib/org";
import { signCardUpdateToken } from "@/lib/card-token";
import { sendDunningEmail } from "@/lib/mailer";
import { normalizeCurrency } from "@/lib/money";
import type { DeclineCategory } from "@/lib/dunning-engine";

const ActionSchema = z.object({
  action: z.enum(["copy_link", "send_now", "pause"]),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: caseId } = await context.params;
  const auth = await createServerSupabase();
  const user = auth ? (await auth.auth.getUser()).data.user : null;
  if (!user) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide." }, { status: 400 });
  }

  const parsed = ActionSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Action invalide." }, { status: 400 });
  }

  const org = await getOrCreateUserOrganization({
    userId: user.id,
    email: user.email,
  });
  const admin = await createAdminClient();
  if (!org || !admin) {
    return NextResponse.json({ error: "Service indisponible." }, { status: 503 });
  }

  // Strict tenant ownership check (prevents IDOR across organizations)
  const { data: kase } = await admin
    .from("recovery_cases")
    .select(
      "id, org_id, stripe_invoice_id, stripe_customer_id, customer_email, customer_name, customer_locale, amount_due_cents, currency, decline_category, status"
    )
    .eq("id", caseId)
    .eq("org_id", org.id)
    .maybeSingle();

  if (!kase) {
    return NextResponse.json({ error: "Facture introuvable." }, { status: 404 });
  }

  const appUrl =
    (await getRuntimeVar("NEXT_PUBLIC_APP_URL")) ??
    "https://payrescue.logan-fornier.workers.dev";
  const tokenSecret = await getRuntimeVar("CARD_UPDATE_TOKEN_SECRET");

  if (parsed.data.action === "pause") {
    await admin
      .from("dunning_actions")
      .update({ status: "skipped", executed_at: new Date().toISOString() })
      .eq("case_id", kase.id)
      .eq("status", "scheduled");

    return NextResponse.json(
      { ok: true, message: "Relances automatiques mises en pause pour cette facture." },
      { status: 200 }
    );
  }

  const token = signCardUpdateToken(
    {
      caseId: String(kase.id),
      orgId: org.id,
      stripeCustomerId: String(kase.stripe_customer_id),
      stripeInvoiceId: String(kase.stripe_invoice_id),
    },
    60 * 60 * 24 * 7,
    tokenSecret
  );
  const cardUpdateUrl = `${appUrl}/update-card/${token}`;

  if (parsed.data.action === "copy_link") {
    return NextResponse.json({ ok: true, url: cardUpdateUrl }, { status: 200 });
  }

  // send_now
  const resendApiKey = await getRuntimeVar("RESEND_API_KEY");
  const emailFrom =
    (await getRuntimeVar("EMAIL_FROM")) ?? "PayRescue <onboarding@resend.dev>";

  const mailRes = await sendDunningEmail({
    resendApiKey,
    from: emailFrom,
    input: {
      to: String(kase.customer_email),
      customerName: kase.customer_name ? String(kase.customer_name) : null,
      orgName: org.name,
      brandColor: org.brand_color,
      amountDueCents: Number(kase.amount_due_cents),
      currency: normalizeCurrency(String(kase.currency)),
      category: kase.decline_category as DeclineCategory,
      stepIndex: 99,
      locale: String(kase.customer_locale ?? "fr"),
      cardUpdateUrl,
    },
  });

  if (!mailRes.ok) {
    return NextResponse.json(
      { error: mailRes.error ?? "Échec d'envoi de l'email." },
      { status: 502 }
    );
  }

  return NextResponse.json(
    { ok: true, message: `Relance envoyée à ${String(kase.customer_email)} !` },
    { status: 200 }
  );
}
