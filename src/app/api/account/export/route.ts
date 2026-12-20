import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getOrCreateUserOrganization } from "@/lib/org";

export async function GET() {
  const auth = await createServerSupabase();
  const user = auth ? (await auth.auth.getUser()).data.user : null;
  if (!user) {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }

  const org = await getOrCreateUserOrganization({
    userId: user.id,
    email: user.email,
  });
  const admin = await createAdminClient();
  if (!org || !admin) {
    return NextResponse.json({ error: "Données introuvables." }, { status: 404 });
  }

  const { data: cases } = await admin
    .from("recovery_cases")
    .select(
      "id, stripe_invoice_id, customer_email, customer_name, amount_due_cents, recovered_amount_cents, currency, decline_code, status, is_vip, created_at, resolved_at"
    )
    .eq("org_id", org.id)
    .order("created_at", { ascending: false });

  const exportPayload = {
    exportedAt: new Date().toISOString(),
    account: {
      userId: user.id,
      email: user.email,
    },
    organization: {
      id: org.id,
      name: org.name,
      brandColor: org.brand_color,
      planTier: org.plan_tier,
      defaultCurrency: org.default_currency,
    },
    recoveryCases: cases ?? [],
  };

  return new NextResponse(JSON.stringify(exportPayload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="payrescue-gdpr-export-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
