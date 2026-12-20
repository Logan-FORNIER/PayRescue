import Link from "next/link";
import { ArrowLeft, Link2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { RecoveryDashboardClient } from "@/components/RecoveryDashboardClient";
import { DEMO_RECOVERY_CASES } from "@/lib/demo-data";
import { formatMoney, sumMoney } from "@/lib/money";

export const metadata = {
  title: "Démo Dashboard ROI — PayRescue",
  description:
    "Aperçu interactif du tableau de bord PayRescue avec données de démonstration.",
};

export default function DemoDashboardPage() {
  const cases = DEMO_RECOVERY_CASES;
  const recoveredCases = cases.filter((c) => c.status === "recovered");
  const recoveringCases = cases.filter((c) => c.status === "recovering");

  const recoveredTotal = sumMoney(
    recoveredCases.map((c) => ({ amountCents: c.recoveredAmountCents, currency: "EUR" })),
    "EUR"
  );
  const atRiskTotal = sumMoney(
    recoveringCases.map((c) => ({ amountCents: c.amountDueCents, currency: "EUR" })),
    "EUR"
  );

  const totalProcessedCents = recoveredTotal.amountCents + atRiskTotal.amountCents;
  const recoveryRatePct =
    totalProcessedCents > 0
      ? Math.round((recoveredTotal.amountCents / totalProcessedCents) * 100)
      : 0;
  const roiMultiplier = Math.round((recoveredTotal.amountCents / 5900) * 10) / 10;

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-3 rounded-xl border border-cobalt/30 bg-cobalt/5 px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-sm text-ink">
            <strong>Aperçu interactif (données simulées) :</strong> l&apos;accès privé
            Stripe Live ouvre par vagues bêta sur invitation (-50 % à vie).
          </p>
          <div className="flex shrink-0 gap-2.5">
            <Link
              href="/login"
              className="rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:border-ink/30"
            >
              Espace invité
            </Link>
            <Link
              href="/#beta"
              className="rounded-lg bg-cobalt px-3.5 py-2 text-xs font-semibold text-white hover:bg-cobalt-hover"
            >
              Rejoindre la bêta
            </Link>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Retour à l&apos;accueil</span>
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Tableau de bord ROI
              </h1>
              <span className="rounded-md border border-line bg-surface px-2.5 py-1 font-mono text-xs font-medium text-ink-muted">
                Mode démonstration
              </span>
            </div>
          </div>

          <Link
            href="/#beta"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-cobalt px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cobalt-hover"
          >
            <Link2 className="h-4 w-4" />
            <span>Demander un accès bêta</span>
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="text-xs font-medium text-ink-muted">Récupéré ce mois-ci</p>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-emerald-ledger">
              +{formatMoney(recoveredTotal.amountCents, "EUR")}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {recoveredCases.length} factures sauvées
            </p>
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
            <p className="mt-1 text-xs text-ink-muted">
              {recoveringCases.length} factures actives
            </p>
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
