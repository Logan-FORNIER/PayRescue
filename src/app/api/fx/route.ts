import { NextResponse } from "next/server";

export interface FxRatesResponse {
  readonly base: "EUR";
  readonly rates: {
    readonly EUR: number;
    readonly USD: number;
    readonly GBP: number;
  };
  readonly date: string;
  readonly source: "ecb_live" | "fallback";
}

const FALLBACK_RATES: FxRatesResponse = {
  base: "EUR",
  rates: {
    EUR: 1,
    USD: 1.08,
    GBP: 0.85,
  },
  date: "fallback",
  source: "fallback",
};

export async function GET() {
  try {
    const res = await fetch(
      "https://api.frankfurter.app/latest?from=EUR&to=USD,GBP",
      { next: { revalidate: 3600 } }
    );

    if (!res.ok) {
      return NextResponse.json(FALLBACK_RATES, { status: 200 });
    }

    const data = (await res.json()) as {
      date?: string;
      rates?: { USD?: number; GBP?: number };
    };

    const usd = data.rates?.USD;
    const gbp = data.rates?.GBP;

    if (
      typeof usd !== "number" ||
      typeof gbp !== "number" ||
      !Number.isFinite(usd) ||
      !Number.isFinite(gbp)
    ) {
      return NextResponse.json(FALLBACK_RATES, { status: 200 });
    }

    const payload: FxRatesResponse = {
      base: "EUR",
      rates: {
        EUR: 1,
        USD: usd,
        GBP: gbp,
      },
      date: data.date ?? new Date().toISOString().slice(0, 10),
      source: "ecb_live",
    };

    return NextResponse.json(payload, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch {
    return NextResponse.json(FALLBACK_RATES, { status: 200 });
  }
}
