import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { getRuntimeVar } from "@/lib/supabase/admin";
import { getOrCreateUserOrganization } from "@/lib/org";
import { signOAuthState } from "@/lib/card-token";

export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const appUrl = (await getRuntimeVar("NEXT_PUBLIC_APP_URL")) ?? origin;

  const authSupabase = await createServerSupabase();
  const userRes = authSupabase ? await authSupabase.auth.getUser() : null;
  const user = userRes?.data.user ?? null;

  if (!user) {
    return NextResponse.redirect(`${appUrl}/login`);
  }

  const org = await getOrCreateUserOrganization({
    userId: user.id,
    email: user.email,
  });

  if (!org) {
    return NextResponse.redirect(`${appUrl}/dashboard?stripe_error=org_init_failed`);
  }

  const clientId = await getRuntimeVar("STRIPE_CONNECT_CLIENT_ID");
  const tokenSecret = await getRuntimeVar("CARD_UPDATE_TOKEN_SECRET");
  if (!clientId || !tokenSecret) {
    return NextResponse.redirect(`${appUrl}/dashboard?stripe_error=connect_not_configured`);
  }

  const signedState = signOAuthState(
    { orgId: org.id, userId: user.id },
    60 * 10,
    tokenSecret
  );

  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    scope: "read_write",
    state: signedState,
    redirect_uri: `${appUrl}/api/stripe/callback`,
  });

  return NextResponse.redirect(
    `https://connect.stripe.com/oauth/authorize?${params.toString()}`
  );
}
