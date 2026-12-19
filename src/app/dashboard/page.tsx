import Link from "next/link";
import { ArrowLeft, Link2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { RecoveryDashboardClient } from "@/components/RecoveryDashboardClient";
import { DEMO_RECOVERY_CASES } from "@/lib/demo-data";
import { formatMoney, sumMoney } from "@/lib/money";

export const metadata = {
  title: "Dashboard ROI — PayRescue",
  description: "Suivi temps réel des paiements Stripe récupérés et des relances en cours.",
};

export default function DashboardPage() {
  const cases = DEMO_RECOVERY_CASES;

  const recoveredTotal = sumMoney(
    cases
      .filter((c) => c.status === "recovered")
      .map((c) => ({ amountCents: c.recoveredAmountCents, currency: c.currency })),
    "EUR"
  );

  const atRiskTotal = sumMoney(
    cases
      .filter((c) => c.status === "recovering")
      .map((c) => ({ amountCents: c.amountDueCents, currency: c.currency })),
    "EUR"
  );

  const totalProcessedCents = recoveredTotal.amountCents + atRiskTotal.amountCents;
  const recoveryRatePct =
    totalProcessedCents > 0
      ? Math.round((recoveredTotal.amountCents / totalProcessedCents) * 100)
      : 0;

  const planCostCents = 5900; // Growth 59 €/mois
  const roiMultiplier = Math.round((recoveredTotal.amountCents / planCostCents) * 10) / 10;

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Retour à l&apos;accueil</span>
            </Link>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Tableau de bord ROI
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Vue de démonstration avec données simulées — connectez votre compte Stripe pour
              suivre vos vraies factures.
            </p>
          </div>

          <a
            href="/api/stripe/connect"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-cobalt px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cobalt-hover"
          >
            <Link2 className="h-4 w-4" />
            <span>Connecter Stripe OAuth</span>
          </a>
        </div>

        {/* 4 KPI financiers clés */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="text-xs font-medium text-ink-muted">Récupéré ce mois-ci</p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-emerald-ledger">
              +{formatMoney(recoveredTotal.amountCents, "EUR")}
            </p>
            <p className="mt-1 text-xs text-ink-muted">4 factures sauvées</p>
          </div>

          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="text-xs font-medium text-ink-muted">Taux de récupération</p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-ink">
              {recoveryRatePct} %
            </p>
            <p className="mt-1 text-xs text-ink-muted">Sur volume traité (30j)</p>
          </div>

          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="text-xs font-medium text-ink-muted">Montant en relance</p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-amber-alert">
              {formatMoney(atRiskTotal.amountCents, "EUR")}
            </p>
            <p className="mt-1 text-xs text-ink-muted">2 factures actives</p>
          </div>

          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="text-xs font-medium text-ink-muted">Multiplicateur ROI</p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-cobalt">
              {roiMultiplier}x
            </p>
            <p className="mt-1 text-xs text-ink-muted">vs forfait 59 €/mois</p>
          </div>
        </div>

        <RecoveryDashboardClient cases={cases} />
      </main>
    </div>
  );
}
