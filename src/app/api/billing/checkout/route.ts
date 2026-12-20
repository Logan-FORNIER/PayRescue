import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminClient, getRuntimeVar } from "@/lib/supabase/admin";
import { getOrCreateUserOrganization } from "@/lib/org";
import { createStripeClient } from "@/lib/stripe-client";

export const runtime = "nodejs";

const DEFAULT_TEST_PRICES: Record<string, string> = {
  starter: "price_1UoWXxBTOcxsz1qQcfCgNmqD",
  growth: "price_1UoWXxBTOcxsz1qQ7RvvM231",
  scale: "price_1UoWXyBTOcxsz1qQIhhDHIcY",
};

export async function POST(request: Request) {
  const origin = new URL(request.url).origin;
  const appUrl = (await getRuntimeVar("NEXT_PUBLIC_APP_URL")) ?? origin;

  const auth = await createServerSupabase();
  const user = auth ? (await auth.auth.getUser()).data.user : null;
  if (!user?.email) {
    return NextResponse.redirect(`${appUrl}/login`, { status: 303 });
  }

  const formData = await request.formData();
  const plan = String(formData.get("plan") ?? "growth").toLowerCase();
  if (plan !== "starter" && plan !== "growth" && plan !== "scale") {
    return NextResponse.redirect(`${appUrl}/dashboard?stripe_error=invalid_plan`, {
      status: 303,
    });
  }

  const stripeSecret = await getRuntimeVar("STRIPE_SECRET_KEY");
  if (!stripeSecret) {
    return NextResponse.redirect(`${appUrl}/dashboard?stripe_error=stripe_not_configured`, {
      status: 303,
    });
  }

  const envPriceKey = `STRIPE_PRICE_${plan.toUpperCase()}`;
  const priceId = (await getRuntimeVar(envPriceKey)) ?? DEFAULT_TEST_PRICES[plan];
  if (!priceId) {
    return NextResponse.redirect(`${appUrl}/dashboard?stripe_error=missing_price`, {
      status: 303,
    });
  }

  const org = await getOrCreateUserOrganization({
    userId: user.id,
    email: user.email,
  });
  const admin = await createAdminClient();
  if (!org || !admin) {
    return NextResponse.redirect(`${appUrl}/dashboard?stripe_error=org_missing`, {
      status: 303,
    });
  }

  const stripe = createStripeClient(stripeSecret);
  let customerId = org.billing_stripe_customer_id;

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      name: org.name,
      metadata: { payrescue_org_id: org.id },
    });
    customerId = customer.id;
    await admin
      .from("organizations")
      .update({ billing_stripe_customer_id: customerId })
      .eq("id", org.id);
  }

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${appUrl}/dashboard?billing_success=1`,
    cancel_url: `${appUrl}/dashboard`,
    metadata: { payrescue_org_id: org.id, plan_tier: plan },
  });

  if (!session.url) {
    return NextResponse.redirect(`${appUrl}/dashboard?stripe_error=checkout_failed`, {
      status: 303,
    });
  }

  return NextResponse.redirect(session.url, { status: 303 });
}
