import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createAdminClient, getRuntimeVar } from "@/lib/supabase/admin";
import { encryptSecret } from "@/lib/crypto-secrets";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const errorParam = url.searchParams.get("error");
  const orgId = url.searchParams.get("state");
  const appUrl = (await getRuntimeVar("NEXT_PUBLIC_APP_URL")) ?? url.origin;

  if (errorParam) {
    return NextResponse.redirect(
      `${appUrl}/dashboard?stripe_error=${encodeURIComponent(errorParam)}`
    );
  }

  if (!code) {
    return NextResponse.redirect(`${appUrl}/dashboard?stripe_error=missing_code`);
  }

  const stripeSecret = await getRuntimeVar("STRIPE_SECRET_KEY");
  if (!stripeSecret) {
    return NextResponse.json(
      { error: "STRIPE_SECRET_KEY is not configured." },
      { status: 503 }
    );
  }

  const stripe = new Stripe(stripeSecret);
  let oauthRes: Stripe.OAuthToken;

  try {
    oauthRes = await stripe.oauth.token({
      grant_type: "authorization_code",
      code,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "oauth_failed";
    return NextResponse.redirect(
      `${appUrl}/dashboard?stripe_error=${encodeURIComponent(message)}`
    );
  }

  const stripeAccountId = oauthRes.stripe_user_id;
  const accessToken = oauthRes.access_token;

  if (!stripeAccountId || !accessToken) {
    return NextResponse.redirect(
      `${appUrl}/dashboard?stripe_error=incomplete_oauth_payload`
    );
  }

  const supabase = await createAdminClient();
  if (supabase && orgId) {
    await supabase.from("stripe_connections").upsert(
      {
        org_id: orgId,
        stripe_account_id: stripeAccountId,
        access_token_encrypted: encryptSecret(accessToken),
        refresh_token_encrypted: oauthRes.refresh_token
          ? encryptSecret(oauthRes.refresh_token)
          : null,
        livemode: Boolean(oauthRes.livemode),
      },
      { onConflict: "stripe_account_id" }
    );
  }

  return NextResponse.redirect(
    `${appUrl}/dashboard?stripe_connected=${encodeURIComponent(stripeAccountId)}`
  );
}
