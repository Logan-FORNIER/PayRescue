import Link from "next/link";
import { ShieldCheck, AlertTriangle } from "lucide-react";
import { verifyCardUpdateToken } from "@/lib/card-token";
import { formatMoney } from "@/lib/money";
import { CardUpdateForm } from "@/components/CardUpdateForm";

export default async function UpdateCardPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const isDemo = token === "demo";
  const verified = isDemo ? null : verifyCardUpdateToken(token);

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

  const invoiceId = verified?.stripeInvoiceId ?? "in_1Qx92KLm8a201";
  const amountFormatted = formatMoney(14900, "EUR");

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-line bg-surface p-6 shadow-xs sm:p-8">
        <div className="flex items-center justify-between border-b border-line pb-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cobalt text-white">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-ink">Atelier Lumière SAS</p>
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
          votre banque (<code className="font-mono text-xs text-ink">expired_card</code>).
          Enregistrez une nouvelle carte ci-dessous pour maintenir votre abonnement actif —
          aucun mot de passe requis.
        </p>

        <div className="mt-6">
          <CardUpdateForm
            invoiceId={invoiceId}
            amountFormatted={amountFormatted}
            isDemo={isDemo}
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
