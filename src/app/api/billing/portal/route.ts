import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { getRuntimeVar } from "@/lib/supabase/admin";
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
  const stripeSecret = await getRuntimeVar("STRIPE_SECRET_KEY");

  if (!org?.billing_stripe_customer_id || !stripeSecret) {
    return NextResponse.redirect(`${appUrl}/dashboard?stripe_error=no_billing_customer`, {
      status: 303,
    });
  }

  const stripe = createStripeClient(stripeSecret);
  const portalSession = await stripe.billingPortal.sessions.create({
    customer: org.billing_stripe_customer_id,
    return_url: `${appUrl}/dashboard`,
  });

  return NextResponse.redirect(portalSession.url, { status: 303 });
}
