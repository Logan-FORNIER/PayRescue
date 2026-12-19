import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { createStripeClient } from "@/lib/stripe-client";
import { createAdminClient, getRuntimeVar } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { verifyOAuthState } from "@/lib/card-token";
import { encryptSecret } from "@/lib/crypto-secrets";
import { normalizeCurrency } from "@/lib/money";
import { classifyDeclineCode } from "@/lib/dunning-engine";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const errorParam = url.searchParams.get("error");
  const rawState = url.searchParams.get("state");
  const appUrl = (await getRuntimeVar("NEXT_PUBLIC_APP_URL")) ?? url.origin;

  if (errorParam) {
    return NextResponse.redirect(
      `${appUrl}/dashboard?stripe_error=${encodeURIComponent(errorParam.slice(0, 80))}`
    );
  }

  if (!code || !rawState) {
    return NextResponse.redirect(`${appUrl}/dashboard?stripe_error=missing_code_or_state`);
  }

  const tokenSecret = await getRuntimeVar("CARD_UPDATE_TOKEN_SECRET");
  const verifiedState = verifyOAuthState(rawState, tokenSecret);
  if (!verifiedState) {
    return NextResponse.redirect(`${appUrl}/dashboard?stripe_error=invalid_or_expired_state`);
  }

  const authSupabase = await createServerSupabase();
  const userRes = authSupabase ? await authSupabase.auth.getUser() : null;
  const user = userRes?.data.user ?? null;

  if (!user || user.id !== verifiedState.userId) {
    return NextResponse.redirect(`${appUrl}/dashboard?stripe_error=session_mismatch`);
  }

  const orgId = verifiedState.orgId;

  const stripeSecret = await getRuntimeVar("STRIPE_SECRET_KEY");
  if (!stripeSecret) {
    return NextResponse.redirect(`${appUrl}/dashboard?stripe_error=stripe_secret_missing`);
  }

  const stripe = createStripeClient(stripeSecret);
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
  if (supabase) {
    try {
      const secretKey = await getRuntimeVar("CARD_UPDATE_TOKEN_SECRET");
      await supabase.from("stripe_connections").upsert(
        {
          org_id: orgId,
          stripe_account_id: stripeAccountId,
          access_token_encrypted: encryptSecret(accessToken, secretKey),
          refresh_token_encrypted: oauthRes.refresh_token
            ? encryptSecret(oauthRes.refresh_token, secretKey)
            : null,
          livemode: Boolean(oauthRes.livemode),
        },
        { onConflict: "stripe_account_id" }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "db_save_failed";
      return NextResponse.redirect(
        `${appUrl}/dashboard?stripe_error=${encodeURIComponent(msg)}`
      );
    }

    // Initial 30-day sync of open unpaid invoices so the merchant immediately sees recoverable revenue
    try {
      const thirtyDaysAgo = Math.floor(Date.now() / 1000) - 30 * 24 * 60 * 60;
      const openInvoices = await stripe.invoices.list(
        { status: "open", created: { gte: thirtyDaysAgo }, limit: 25 },
        { stripeAccount: stripeAccountId }
      );

      for (const inv of openInvoices.data) {
        if ((inv.amount_due ?? 0) <= 0 || !inv.attempted) continue;
        const declineCode =
          inv.last_finalization_error?.decline_code ??
          inv.last_finalization_error?.code ??
          "generic_decline";
        const customerId =
          typeof inv.customer === "string"
            ? inv.customer
            : (inv.customer?.id ?? "unknown_customer");

        await supabase.from("recovery_cases").upsert(
          {
            org_id: orgId,
            stripe_invoice_id: inv.id,
            stripe_customer_id: customerId,
            customer_email: inv.customer_email ?? "unknown@example.com",
            customer_name: inv.customer_name ?? null,
            amount_due_cents: Math.max(1, inv.amount_due ?? 0),
            currency: normalizeCurrency(inv.currency),
            decline_code: declineCode,
            decline_category: classifyDeclineCode(declineCode),
            status: "recovering",
            is_vip: (inv.amount_due ?? 0) >= 10000,
            hosted_invoice_url: inv.hosted_invoice_url ?? null,
            attempt_count: Math.max(1, inv.attempt_count ?? 1),
          },
          { onConflict: "stripe_invoice_id" }
        );
      }
    } catch {
      // Initial sync is best-effort; webhooks handle all future failures in real time.
    }
  }

  return NextResponse.redirect(
    `${appUrl}/dashboard?stripe_connected=${encodeURIComponent(stripeAccountId)}`
  );
}
