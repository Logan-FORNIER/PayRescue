import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminClient, getRuntimeVar } from "@/lib/supabase/admin";
import { getOrCreateUserOrganization } from "@/lib/org";
import { createStripeClient } from "@/lib/stripe-client";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const origin = new URL(request.url).origin;
  const appUrl = (await getRuntimeVar("NEXT_PUBLIC_APP_URL")) ?? origin;

  const auth = await createServerSupabase();
  const user = auth ? (await auth.auth.getUser()).data.user : null;
  if (!user) {
    return NextResponse.redirect(`${appUrl}/login`, { status: 303 });
  }

  const org = await getOrCreateUserOrganization({
    userId: user.id,
    email: user.email,
  });
  const admin = await createAdminClient();
  if (!org || !admin) {
    return NextResponse.redirect(`${appUrl}/dashboard`, { status: 303 });
  }

  const { data: conn } = await admin
    .from("stripe_connections")
    .select("stripe_account_id")
    .eq("org_id", org.id)
    .maybeSingle();

  if (conn?.stripe_account_id) {
    const stripeSecret = await getRuntimeVar("STRIPE_SECRET_KEY");
    const clientId = await getRuntimeVar("STRIPE_CONNECT_CLIENT_ID");
    if (stripeSecret && clientId) {
      try {
        const stripe = createStripeClient(stripeSecret);
        await stripe.oauth.deauthorize({
          client_id: clientId,
          stripe_user_id: String(conn.stripe_account_id),
        });
      } catch {
        // Proceed with local disconnection even if already revoked on Stripe side
      }
    }

    await admin.from("stripe_connections").delete().eq("org_id", org.id);
  }

  return NextResponse.redirect(`${appUrl}/dashboard?stripe_disconnected=1`, {
    status: 303,
  });
}
