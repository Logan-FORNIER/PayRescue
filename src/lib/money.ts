export type CurrencyCode = "EUR" | "USD" | "GBP";

export interface Money {
  readonly amountCents: number;
  readonly currency: CurrencyCode;
}

export interface RoiEstimate {
  readonly currency: CurrencyCode;
  readonly fxRateFromEur: number;
  readonly mrrCents: number;
  readonly estimatedMonthlyFailedCents: number;
  readonly estimatedMonthlyRecoveredCents: number;
  readonly recommendedPlanName: "Starter" | "Growth" | "Scale";
  readonly recommendedPlanPriceCents: number;
  readonly netMonthlyGainCents: number;
  readonly roiMultiplier: number;
}

const SUPPORTED_CURRENCIES = new Set<string>(["EUR", "USD", "GBP"]);

export function normalizeCurrency(raw: string | null | undefined): CurrencyCode {
  const upper = (raw ?? "EUR").toUpperCase();
  if (SUPPORTED_CURRENCIES.has(upper)) {
    return upper as CurrencyCode;
  }
  return "EUR";
}

/**
 * Adds an array of integer minor-unit amounts (cents) sharing the exact same currency.
 * Throws if currencies mismatch to prevent silent cross-currency corruption.
 */
export function sumMoney(items: readonly Money[], currency: CurrencyCode): Money {
  let total = 0;
  for (const item of items) {
    if (item.currency !== currency) {
      throw new Error(
        `Currency mismatch: cannot add ${item.currency} to ${currency} without an explicit FX rate.`
      );
    }
    if (!Number.isSafeInteger(item.amountCents)) {
      throw new Error(`Amount must be a safe integer in minor units: ${item.amountCents}`);
    }
    total += item.amountCents;
  }
  return { amountCents: total, currency };
}

/**
 * Formats integer minor units (cents) into a localized currency string.
 */
export function formatMoney(
  amountCents: number,
  currency: CurrencyCode = "EUR",
  locale = "fr-FR"
): string {
  const major = amountCents / 100;
  const hasFraction = amountCents % 100 !== 0;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(major);
}

/**
 * Computes conservative monthly recovery ROI in integer cents.
 * Assumptions (explicitly shown in UI):
 * - Average involuntary failed payment rate: 4% of MRR (400 bps)
 * - Conservative smart dunning recovery rate: 55% of failed payments (5500 bps)
 */
export function calculateRoiEstimate(
  mrrMajor: number,
  currency: CurrencyCode = "EUR",
  fxRateFromEur = 1
): RoiEstimate {
  const safeRate =
    Number.isFinite(fxRateFromEur) && fxRateFromEur > 0 ? fxRateFromEur : 1;
  const clampedMajor = Math.max(1000, Math.min(500_000, Math.round(mrrMajor)));
  const mrrCents = clampedMajor * 100;

  // 4% failed payment rate (400 / 10_000)
  const estimatedMonthlyFailedCents = Math.round((mrrCents * 400) / 10_000);
  // 55% conservative recovery rate (5500 / 10_000)
  const estimatedMonthlyRecoveredCents = Math.round(
    (estimatedMonthlyFailedCents * 5500) / 10_000
  );

  // Convert MRR back to EUR equivalent to pick the accurate tier threshold
  const mrrEurEquivalent = clampedMajor / safeRate;

  let recommendedPlanName: "Starter" | "Growth" | "Scale" = "Starter";
  let baseEurPlanPriceCents = 2900;

  if (mrrEurEquivalent > 50_000) {
    recommendedPlanName = "Scale";
    baseEurPlanPriceCents = 11900;
  } else if (mrrEurEquivalent > 10_000) {
    recommendedPlanName = "Growth";
    baseEurPlanPriceCents = 5900;
  }

  const recommendedPlanPriceCents = Math.round(baseEurPlanPriceCents * safeRate);

  const netMonthlyGainCents =
    estimatedMonthlyRecoveredCents - recommendedPlanPriceCents;
  const roiMultiplier =
    recommendedPlanPriceCents > 0
      ? Math.round((estimatedMonthlyRecoveredCents / recommendedPlanPriceCents) * 10) / 10
      : 0;

  return {
    currency,
    fxRateFromEur: safeRate,
    mrrCents,
    estimatedMonthlyFailedCents,
    estimatedMonthlyRecoveredCents,
    recommendedPlanName,
    recommendedPlanPriceCents,
    netMonthlyGainCents,
    roiMultiplier,
  };
}
