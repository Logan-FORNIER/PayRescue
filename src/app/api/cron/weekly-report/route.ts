import { NextResponse } from "next/server";
import { createAdminClient, getRuntimeVar } from "@/lib/supabase/admin";
import { timingSafeStringEqual } from "@/lib/card-token";
import { formatMoney, normalizeCurrency } from "@/lib/money";

export const runtime = "nodejs";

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

  const admin = await createAdminClient();
  const resendApiKey = await getRuntimeVar("RESEND_API_KEY");
  const emailFrom =
    (await getRuntimeVar("EMAIL_FROM")) ?? "PayRescue <onboarding@resend.dev>";

  if (!admin || !resendApiKey) {
    return NextResponse.json(
      { error: "Supabase or Resend not configured." },
      { status: 503 }
    );
  }

  const sinceIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data: orgs } = await admin
    .from("organizations")
    .select("id, owner_user_id, name, default_currency")
    .limit(100);

  let sent = 0;

  for (const org of orgs ?? []) {
    const { data: userRes } = await admin.auth.admin.getUserById(
      String(org.owner_user_id)
    );
    const ownerEmail = userRes.user?.email;
    if (!ownerEmail) continue;

    const { data: recentCases } = await admin
      .from("recovery_cases")
      .select("status, amount_due_cents, recovered_amount_cents, currency")
      .eq("org_id", org.id)
      .gte("created_at", sinceIso);

    const currency = normalizeCurrency(String(org.default_currency ?? "EUR"));
    let recoveredCents = 0;
    let recoveringCents = 0;
    let recoveredCount = 0;

    for (const row of recentCases ?? []) {
      if (normalizeCurrency(String(row.currency)) !== currency) continue;
      if (row.status === "recovered") {
        recoveredCents += Number(row.recovered_amount_cents ?? 0);
        recoveredCount += 1;
      } else if (row.status === "recovering") {
        recoveringCents += Number(row.amount_due_cents ?? 0);
      }
    }

    const recoveredText = formatMoney(recoveredCents, currency, "fr-FR");
    const atRiskText = formatMoney(recoveringCents, currency, "fr-FR");

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: emailFrom,
        to: [ownerEmail],
        subject: `[PayRescue] Rapport hebdo ${String(org.name)} : +${recoveredText} récupérés`,
        text: `Bonjour,\n\nVoici le bilan PayRescue des 7 derniers jours pour ${String(org.name)} :\n- Revenus récupérés : ${recoveredText} (${recoveredCount} facture(s))\n- En cours de relance : ${atRiskText}\n\n— L'équipe PayRescue`,
      }),
    });

    if (res.ok) sent += 1;
  }

  return NextResponse.json({ ok: true, reportsSent: sent }, { status: 200 });
}
