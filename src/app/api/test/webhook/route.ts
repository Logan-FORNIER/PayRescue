import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { getOrCreateUserOrganization } from "@/lib/org";
import { sendVipAlert } from "@/lib/alerts";

export async function POST() {
  const auth = await createServerSupabase();
  const user = auth ? (await auth.auth.getUser()).data.user : null;
  if (!user) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  const org = await getOrCreateUserOrganization({
    userId: user.id,
    email: user.email,
  });

  if (!org?.vip_webhook_url) {
    return NextResponse.json(
      { error: "Enregistrez d'abord une URL de webhook Slack ou Discord." },
      { status: 400 }
    );
  }

  const res = await sendVipAlert({
    webhookUrl: org.vip_webhook_url,
    customerEmail: user.email ?? "test@payrescue.io",
    customerName: `${org.name} (Test Webhook)`,
    amountDueCents: Math.max(org.vip_threshold_cents, 14900),
    currency: "EUR",
    declineCode: "insufficient_funds",
    stripeInvoiceId: "in_test_webhook_check",
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: res.error ?? "Échec d'envoi du webhook." },
      { status: 502 }
    );
  }

  return NextResponse.json(
    { ok: true, message: "Alerte VIP de test envoyée sur votre webhook !" },
    { status: 200 }
  );
}
