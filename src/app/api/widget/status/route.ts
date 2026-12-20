import { NextResponse } from "next/server";
import { createAdminClient, getRuntimeVar } from "@/lib/supabase/admin";
import { signCardUpdateToken } from "@/lib/card-token";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const orgId = url.searchParams.get("org")?.trim();
  const email = url.searchParams.get("email")?.trim().toLowerCase();

  const headers = {
    "Content-Type": "application/javascript; charset=utf-8",
    "Cache-Control": "no-store",
  };

  if (!orgId || !email || email === "user_email") {
    return new NextResponse("/* PayRescue widget: no active banner */", {
      status: 200,
      headers,
    });
  }

  const admin = await createAdminClient();
  if (!admin) {
    return new NextResponse("/* PayRescue widget: unavailable */", {
      status: 200,
      headers,
    });
  }

  const { data: kase } = await admin
    .from("recovery_cases")
    .select("id, org_id, stripe_invoice_id, stripe_customer_id, organizations(brand_color)")
    .eq("org_id", orgId)
    .ilike("customer_email", email)
    .eq("status", "recovering")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!kase) {
    return new NextResponse("/* PayRescue widget: account in good standing */", {
      status: 200,
      headers,
    });
  }

  const appUrl =
    (await getRuntimeVar("NEXT_PUBLIC_APP_URL")) ??
    "https://payrescue.logan-fornier.workers.dev";
  const tokenSecret = await getRuntimeVar("CARD_UPDATE_TOKEN_SECRET");

  const token = signCardUpdateToken(
    {
      caseId: String(kase.id),
      orgId: String(kase.org_id),
      stripeCustomerId: String(kase.stripe_customer_id),
      stripeInvoiceId: String(kase.stripe_invoice_id),
    },
    60 * 60 * 24,
    tokenSecret
  );

  const orgRel = kase.organizations as { brand_color?: string } | null | undefined;
  const rawColor = orgRel?.brand_color ?? "#1D4ED8";
  const safeColor = /^#[0-9A-Fa-f]{6}$/.test(rawColor) ? rawColor : "#1D4ED8";
  const safeLink = JSON.stringify(`${appUrl}/update-card/${token}`);

  const script = `
(function(){
  if (document.getElementById('payrescue-banner')) return;
  var bar = document.createElement('div');
  bar.id = 'payrescue-banner';
  bar.style.cssText = 'position:fixed;bottom:16px;right:16px;z-index:2147483647;background:#0f172a;color:#f8fafc;padding:12px 16px;border-radius:10px;font-family:system-ui,sans-serif;font-size:13px;box-shadow:0 10px 25px rgba(0,0,0,0.25);display:flex;align-items:center;gap:12px;max-width:420px;';
  var text = document.createElement('span');
  text.textContent = 'Votre dernier paiement a échoué. Mettez à jour votre carte pour éviter toute coupure.';
  var link = document.createElement('a');
  link.href = ${safeLink};
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = 'Mettre à jour';
  link.style.cssText = 'background:${safeColor};color:#fff;padding:6px 12px;border-radius:6px;text-decoration:none;font-weight:600;white-space:nowrap;';
  bar.appendChild(text);
  bar.appendChild(link);
  document.body.appendChild(bar);
})();
`.trim();

  return new NextResponse(script, { status: 200, headers });
}
