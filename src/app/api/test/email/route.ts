import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { getRuntimeVar } from "@/lib/supabase/admin";
import { getOrCreateUserOrganization } from "@/lib/org";
import { sendDunningEmail } from "@/lib/mailer";

export async function POST() {
  const auth = await createServerSupabase();
  const user = auth ? (await auth.auth.getUser()).data.user : null;
  if (!user?.email) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  const org = await getOrCreateUserOrganization({
    userId: user.id,
    email: user.email,
  });

  const resendApiKey = await getRuntimeVar("RESEND_API_KEY");
  const emailFrom =
    (await getRuntimeVar("EMAIL_FROM")) ?? "PayRescue <onboarding@resend.dev>";
  const appUrl =
    (await getRuntimeVar("NEXT_PUBLIC_APP_URL")) ??
    "https://payrescue.logan-fornier.workers.dev";

  const res = await sendDunningEmail({
    resendApiKey,
    from: emailFrom,
    input: {
      to: user.email,
      customerName: "Client Test",
      orgName: org?.name ?? "PayRescue",
      brandColor: org?.brand_color,
      amountDueCents: 14900,
      currency: "EUR",
      category: "expired_card",
      stepIndex: 1,
      locale: "fr",
      cardUpdateUrl: `${appUrl}/update-card/demo`,
    },
  });

  if (!res.ok) {
    return NextResponse.json(
      { error: res.error ?? "Échec d'envoi de l'email de test." },
      { status: 502 }
    );
  }

  return NextResponse.json(
    { ok: true, message: `Email de test envoyé à ${user.email} !` },
    { status: 200 }
  );
}
