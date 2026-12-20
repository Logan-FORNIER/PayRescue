"use client";

import { useEffect, useState } from "react";
import { calculateRoiEstimate, formatMoney, type CurrencyCode } from "@/lib/money";
import type { FxRatesResponse } from "@/app/api/fx/route";

const CURRENCY_OPTIONS: readonly {
  code: CurrencyCode;
  label: string;
  symbol: string;
  locale: string;
}[] = [
  { code: "EUR", label: "EUR €", symbol: "€", locale: "fr-FR" },
  { code: "USD", label: "USD $", symbol: "$", locale: "en-US" },
  { code: "GBP", label: "GBP £", symbol: "£", locale: "en-GB" },
];

export function RoiCalculator() {
  const [currency, setCurrency] = useState<CurrencyCode>("EUR");
  const [mrrMajor, setMrrMajor] = useState<number>(20_000);
  const [fx, setFx] = useState<FxRatesResponse>({
    base: "EUR",
    rates: { EUR: 1, USD: 1.08, GBP: 0.85 },
    date: "fallback",
    source: "fallback",
  });

  useEffect(() => {
    let active = true;
    fetch("/api/fx")
      .then((res) => (res.ok ? (res.json() as Promise<FxRatesResponse>) : null))
      .then((data) => {
        if (active && data?.rates) {
          setFx(data);
        }
      })
      .catch(() => {
        // Keep fallback rates silently
      });
    return () => {
      active = false;
    };
  }, []);

  const currentOpt =
    CURRENCY_OPTIONS.find((c) => c.code === currency) ?? CURRENCY_OPTIONS[0]!;
  const rateFromEur = fx.rates[currency];
  const estimate = calculateRoiEstimate(mrrMajor, currency, rateFromEur);

  return (
    <div className="rounded-xl border border-line bg-surface p-6 shadow-xs sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-5">
        <div>
          <h2 className="text-base font-semibold text-ink">
            Simulateur de revenus récupérés
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Hypothèses prudentes : 4 % d&apos;échecs/mois, 55 % récupérés
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Devise du simulateur"
            className="inline-flex rounded-lg border border-line bg-canvas p-0.5"
          >
            {CURRENCY_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setCurrency(opt.code)}
                className={`rounded-md px-2 py-1 font-mono text-[11px] font-semibold transition-colors ${
                  currency === opt.code
                    ? "bg-cobalt text-white"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <span className="rounded-md bg-emerald-soft px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-emerald-ledger">
            ROI {estimate.roiMultiplier}x
          </span>
        </div>
      </div>

      <div className="mt-6">
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor="mrr-slider" className="text-sm font-medium text-ink">
            Votre MRR actuel sur Stripe
          </label>
          <span className="font-mono text-xl font-semibold tabular-nums text-ink">
            {formatMoney(estimate.mrrCents, currency, currentOpt.locale)} / mois
          </span>
        </div>

        <input
          id="mrr-slider"
          type="range"
          min={2000}
          max={150000}
          step={1000}
          value={mrrMajor}
          onChange={(e) => setMrrMajor(Number(e.target.value))}
          className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-lg bg-line accent-cobalt"
        />
        <div className="mt-1.5 flex justify-between font-mono text-[11px] tabular-nums text-ink-muted">
          <span>{formatMoney(200_000, currency, currentOpt.locale)}</span>
          <span>{formatMoney(5_000_000, currency, currentOpt.locale)}</span>
          <span>{formatMoney(15_000_000, currency, currentOpt.locale)}</span>
        </div>
      </div>

      <dl className="mt-6 space-y-3 border-t border-line pt-5 text-sm">
        <div className="flex items-center justify-between">
          <dt className="text-ink-muted">Paiements échoués estimés (~4 %)</dt>
          <dd className="font-mono font-medium tabular-nums text-rose-alert">
            -{formatMoney(estimate.estimatedMonthlyFailedCents, currency, currentOpt.locale)}{" "}
            / mois
          </dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-ink-muted">Récupérés par PayRescue (55 %)</dt>
          <dd className="font-mono font-semibold tabular-nums text-emerald-ledger">
            +
            {formatMoney(
              estimate.estimatedMonthlyRecoveredCents,
              currency,
              currentOpt.locale
            )}{" "}
            / mois
          </dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-ink-muted">
            Abonnement fixe ({estimate.recommendedPlanName}, 0 % comm.)
          </dt>
          <dd className="font-mono font-medium tabular-nums text-ink">
            -
            {formatMoney(
              estimate.recommendedPlanPriceCents,
              currency,
              currentOpt.locale
            )}{" "}
            / mois
          </dd>
        </div>
      </dl>

      <div className="mt-5 flex items-center justify-between rounded-lg bg-emerald-soft px-4 py-3.5">
        <span className="text-sm font-semibold text-ink">Gain net estimé</span>
        <span className="font-mono text-lg font-semibold tabular-nums text-emerald-ledger">
          +{formatMoney(estimate.netMonthlyGainCents, currency, currentOpt.locale)} / mois
        </span>
      </div>

      {currency !== "EUR" ? (
        <p className="mt-3 text-right font-mono text-[11px] text-ink-muted">
          Taux {fx.source === "ecb_live" ? `BCE (${fx.date})` : "indicatif"} : 1 € ={" "}
          {rateFromEur.toFixed(4)} {currentOpt.symbol}
        </p>
      ) : null}
    </div>
  );
}
