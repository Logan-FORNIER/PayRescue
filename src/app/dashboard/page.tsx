import Link from "next/link";
import { ArrowLeft, Link2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { RecoveryDashboardClient } from "@/components/RecoveryDashboardClient";
import { DEMO_RECOVERY_CASES, type RecoveryCaseRecord } from "@/lib/demo-data";
import { formatMoney, normalizeCurrency, sumMoney } from "@/lib/money";
import { createAdminClient } from "@/lib/supabase/admin";
import type { DeclineCategory } from "@/lib/dunning-engine";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Dashboard ROI — PayRescue",
  description: "Suivi temps réel des paiements Stripe récupérés et des relances en cours.",
};

interface DbRecoveryRow {
  id: string;
  stripe_invoice_id: string;
  customer_name: string | null;
  customer_email: string;
  amount_due_cents: number;
  recovered_amount_cents: number;
  currency: string;
  decline_code: string;
  decline_category: DeclineCategory;
  status: "recovering" | "recovered" | "failed" | "canceled";
  is_vip: boolean;
  attempt_count: number;
  created_at: string;
}

async function loadCases(): Promise<{
  cases: readonly RecoveryCaseRecord[];
  isLiveData: boolean;
}> {
  const supabase = await createAdminClient();
  if (!supabase) {
    return { cases: DEMO_RECOVERY_CASES, isLiveData: false };
  }

  const { data, error } = await supabase
    .from("recovery_cases")
    .select(
      "id, stripe_invoice_id, customer_name, customer_email, amount_due_cents, recovered_amount_cents, currency, decline_code, decline_category, status, is_vip, attempt_count, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !data || data.length === 0) {
    return { cases: DEMO_RECOVERY_CASES, isLiveData: false };
  }

  const mapped: RecoveryCaseRecord[] = (data as unknown as DbRecoveryRow[]).map((row) => ({
    id: row.id,
    stripeInvoiceId: row.stripe_invoice_id,
    customerName: row.customer_name ?? row.customer_email,
    customerEmail: row.customer_email,
    amountDueCents: Number(row.amount_due_cents),
    recoveredAmountCents: Number(row.recovered_amount_cents),
    currency: normalizeCurrency(row.currency),
    declineCode: row.decline_code,
    declineCategory: row.decline_category,
    status: row.status,
    isVip: Boolean(row.is_vip),
    emailsSent: Number(row.attempt_count ?? 1),
    nextActionLabel:
      row.status === "recovered"
        ? "Paiement récupéré via Stripe"
        : "Séquence de relance active",
    createdAtIso: row.created_at,
  }));

  return { cases: mapped, isLiveData: true };
}

export default async function DashboardPage() {
  const { cases, isLiveData } = await loadCases();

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
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Tableau de bord ROI
              </h1>
              <span
                className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium ${
                  isLiveData
                    ? "bg-emerald-soft text-emerald-ledger"
                    : "border border-line bg-surface text-ink-muted"
                }`}
              >
                {isLiveData ? "Données Stripe en direct" : "Mode démonstration"}
              </span>
            </div>
            <p className="mt-1 text-sm text-ink-muted">
              {isLiveData
                ? "Synchronisé en temps réel avec vos webhooks Stripe et votre base Supabase."
                : "Vue de démonstration avec données simulées — connectez votre compte Stripe pour suivre vos vraies factures."}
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
            <p className="mt-1 text-xs text-ink-muted">
              {recoveredCases.length} facture{recoveredCases.length > 1 ? "s" : ""} sauvée
              {recoveredCases.length > 1 ? "s" : ""}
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
              {recoveringCases.length} facture{recoveringCases.length > 1 ? "s" : ""} active
              {recoveringCases.length > 1 ? "s" : ""}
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
