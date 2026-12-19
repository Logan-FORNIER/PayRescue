"use client";

import { useState } from "react";
import { calculateRoiEstimate, formatMoney } from "@/lib/money";

export function RoiCalculator() {
  const [mrrEuros, setMrrEuros] = useState<number>(20_000);
  const estimate = calculateRoiEstimate(mrrEuros);

  return (
    <div className="rounded-xl border border-line bg-surface p-6 shadow-xs sm:p-7">
      <div className="flex items-baseline justify-between gap-4 border-b border-line pb-5">
        <div>
          <h2 className="text-base font-semibold text-ink">
            Simulateur de revenus récupérés
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Hypothèses prudentes : 4 % d&apos;échecs/mois, 55 % récupérés
          </p>
        </div>
        <span className="rounded-md bg-emerald-soft px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-emerald-ledger">
          ROI {estimate.roiMultiplier}x
        </span>
      </div>

      <div className="mt-6">
        <div className="flex items-baseline justify-between">
          <label htmlFor="mrr-slider" className="text-sm font-medium text-ink">
            Votre MRR actuel sur Stripe
          </label>
          <span className="font-mono text-xl font-semibold tabular-nums text-ink">
            {formatMoney(estimate.mrrCents, "EUR")} / mois
          </span>
        </div>

        <input
          id="mrr-slider"
          type="range"
          min={2000}
          max={150000}
          step={1000}
          value={mrrEuros}
          onChange={(e) => setMrrEuros(Number(e.target.value))}
          className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-line accent-cobalt"
        />
        <div className="mt-1.5 flex justify-between font-mono text-[11px] tabular-nums text-ink-muted">
          <span>2 000 €</span>
          <span>50 000 €</span>
          <span>150 000 €</span>
        </div>
      </div>

      <dl className="mt-6 space-y-3 border-t border-line pt-5 text-sm">
        <div className="flex items-center justify-between">
          <dt className="text-ink-muted">Paiements échoués estimés (~4 %)</dt>
          <dd className="font-mono font-medium tabular-nums text-rose-alert">
            -{formatMoney(estimate.estimatedMonthlyFailedCents, "EUR")} / mois
          </dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-ink-muted">Récupérés par PayRescue (55 %)</dt>
          <dd className="font-mono font-semibold tabular-nums text-emerald-ledger">
            +{formatMoney(estimate.estimatedMonthlyRecoveredCents, "EUR")} / mois
          </dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-ink-muted">
            Abonnement fixe ({estimate.recommendedPlanName}, 0 % comm.)
          </dt>
          <dd className="font-mono font-medium tabular-nums text-ink">
            -{formatMoney(estimate.recommendedPlanPriceCents, "EUR")} / mois
          </dd>
        </div>
      </dl>

      <div className="mt-5 flex items-center justify-between rounded-lg bg-emerald-soft px-4 py-3.5">
        <span className="text-sm font-semibold text-ink">Gain net estimé</span>
        <span className="font-mono text-lg font-semibold tabular-nums text-emerald-ledger">
          +{formatMoney(estimate.netMonthlyGainCents, "EUR")} / mois
        </span>
      </div>
    </div>
  );
}
