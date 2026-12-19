import { NextResponse } from "next/server";

export async function GET() {
  const clientId = process.env.STRIPE_CONNECT_CLIENT_ID;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  if (!clientId) {
    return NextResponse.json(
      {
        configured: false,
        message:
          "Configurez STRIPE_CONNECT_CLIENT_ID dans .env.local pour activer la connexion Stripe OAuth en 1 clic.",
      },
      { status: 503 }
    );
  }

  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    scope: "read_write",
    redirect_uri: `${appUrl}/api/stripe/callback`,
  });

  return NextResponse.redirect(`https://connect.stripe.com/oauth/authorize?${params.toString()}`);
}
