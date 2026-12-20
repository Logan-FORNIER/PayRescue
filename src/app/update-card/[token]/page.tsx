import Link from "next/link";
import { ShieldCheck, AlertTriangle } from "lucide-react";
import { verifyCardUpdateToken } from "@/lib/card-token";
import { formatMoney, normalizeCurrency } from "@/lib/money";
import { createAdminClient, getRuntimeVar } from "@/lib/supabase/admin";
import { CardUpdateForm } from "@/components/CardUpdateForm";

export const dynamic = "force-dynamic";

export default async function UpdateCardPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const isDemo = token === "demo";
  const tokenSecret = await getRuntimeVar("CARD_UPDATE_TOKEN_SECRET");
  const verified = isDemo ? null : verifyCardUpdateToken(token, tokenSecret);

  if (!isDemo && !verified) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <div className="w-full max-w-md rounded-xl border border-line bg-surface p-7 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-amber-alert" />
          <h1 className="mt-4 text-lg font-semibold text-ink">
            Lien expiré ou invalide
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Ce lien sécurisé de mise à jour de carte a expiré. Utilisez le dernier email reçu
            ou contactez le support de votre fournisseur.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-lg border border-line px-4 py-2 text-sm font-medium text-ink hover:border-ink/30"
          >
            Retour à l&apos;accueil
          </Link>
        </div>
      </main>
    );
  }

  let orgName = "Atelier Lumière SAS";
  let brandColor = "#1D4ED8";
  let logoUrl: string | null = null;
  let invoiceId = verified?.stripeInvoiceId ?? "in_1Qx92KLm8a201";
  let amountFormatted = formatMoney(14900, "EUR");
  let declineCode = "expired_card";
  let stripeAccountId: string | undefined;
  const stripePublishableKey = await getRuntimeVar("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY");

  if (verified) {
    const admin = await createAdminClient();
    if (admin) {
      const [caseRes, orgRes, connRes] = await Promise.all([
        admin
          .from("recovery_cases")
          .select("stripe_invoice_id, amount_due_cents, currency, decline_code")
          .eq("id", verified.caseId)
          .maybeSingle(),
        admin
          .from("organizations")
          .select("name, brand_color, logo_url")
          .eq("id", verified.orgId)
          .maybeSingle(),
        admin
          .from("stripe_connections")
          .select("stripe_account_id")
          .eq("org_id", verified.orgId)
          .maybeSingle(),
      ]);

      if (orgRes.data?.name) orgName = String(orgRes.data.name);
      if (orgRes.data?.brand_color) brandColor = String(orgRes.data.brand_color);
      if (orgRes.data?.logo_url) logoUrl = String(orgRes.data.logo_url);
      if (connRes.data?.stripe_account_id) {
        stripeAccountId = String(connRes.data.stripe_account_id);
      }
      if (caseRes.data) {
        invoiceId = String(caseRes.data.stripe_invoice_id);
        declineCode = String(caseRes.data.decline_code ?? "generic_decline");
        amountFormatted = formatMoney(
          Number(caseRes.data.amount_due_cents),
          normalizeCurrency(String(caseRes.data.currency))
        );
      }
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-line bg-surface p-6 shadow-xs sm:p-8">
        <div className="flex items-center justify-between border-b border-line pb-5">
          <div className="flex items-center gap-2.5">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={orgName}
                className="h-8 w-8 rounded-lg border border-line object-cover"
              />
            ) : (
              <span
                className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
                style={{ backgroundColor: brandColor }}
              >
                <ShieldCheck className="h-4 w-4" />
              </span>
            )}
            <div>
              <p className="text-sm font-semibold text-ink">{orgName}</p>
              <p className="text-xs text-ink-muted">Mise à jour de paiement sécurisée</p>
            </div>
          </div>
          <span className="font-mono text-base font-semibold tabular-nums text-ink">
            {amountFormatted}
          </span>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-ink-muted">
          Votre dernier prélèvement (facture{" "}
          <code className="font-mono text-xs text-ink">{invoiceId}</code>) a été refusé par
          votre banque (<code className="font-mono text-xs text-ink">{declineCode}</code>).
          Enregistrez une nouvelle carte ci-dessous pour maintenir votre abonnement actif —
          aucun mot de passe requis.
        </p>

        <div className="mt-6">
          <CardUpdateForm
            token={token}
            invoiceId={invoiceId}
            amountFormatted={amountFormatted}
            isDemo={isDemo}
            stripePublishableKey={stripePublishableKey}
            stripeAccountId={stripeAccountId}
          />
        </div>
      </div>

      <p className="mt-6 text-xs text-ink-muted">
        Propulsé par{" "}
        <Link href="/" className="font-medium text-ink hover:underline">
          PayRescue
        </Link>
      </p>
    </main>
  );
}
