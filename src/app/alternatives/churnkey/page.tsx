import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Flat-Rate Churnkey Alternative (0% Commission) — PayRescue",
  description:
    "Looking for a flat-rate Churnkey alternative for Stripe failed payments? PayRescue starts at €29/month with 0% revenue share, decline-code segmentation, and 1-click Stripe Elements card updates.",
};

const COMPARISON_ROWS = [
  {
    feature: "Pricing model",
    payrescue: "Flat monthly rate (€29 / €59 / €119) — 0% cut",
    enterprise: "High base fee ($250+/mo) or % of recovered revenue",
  },
  {
    feature: "Ideal MRR stage",
    payrescue: "Bootstrapped & indie SaaS ($2k – $100k MRR)",
    enterprise: "Scale-ups ($100k+ MRR) with dedicated retention teams",
  },
  {
    feature: "Stripe decline_code segmentation",
    payrescue: "Included on all plans (payday retries + 1-click expired card)",
    enterprise: "Included on higher tiers",
  },
  {
    feature: "1-Click no-login card update",
    payrescue: "Included (Stripe Elements, PCI-DSS Level 1, mobile-first)",
    enterprise: "Included",
  },
  {
    feature: "Slack / Discord VIP alerts",
    payrescue: "Included from Growth (€59/mo)",
    enterprise: "Included",
  },
  {
    feature: "Card data stored on servers",
    payrescue: "Zero (100% handled by Stripe Elements)",
    enterprise: "Zero (Stripe Elements)",
  },
] as const;

export default function ChurnkeyAlternativePage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to PayRescue</span>
        </Link>

        <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
          Looking for a flat-rate Churnkey alternative with 0% revenue share?
        </h1>

        <p className="mt-4 text-base leading-relaxed text-ink-muted">
          <strong className="text-ink">Direct answer:</strong> PayRescue is a lightweight,
          flat-rate Stripe failed-payment recovery tool built specifically for bootstrapped
          SaaS and subscription businesses (€29–€119/month, 0% commission). Instead of paying
          enterprise retainers or giving up a percentage of recovered revenue, you get
          decline-code segmentation, payday-aligned retries, and a 1-click no-login Stripe
          Elements card update page in 2 minutes.
        </p>

        <section className="mt-10 overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas text-xs font-semibold text-ink">
                <th className="px-5 py-3.5">Criterion</th>
                <th className="px-5 py-3.5 text-cobalt">PayRescue</th>
                <th className="px-5 py-3.5 text-ink-muted">
                  Enterprise dunning tools (e.g. Churnkey)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature}>
                  <td className="px-5 py-4 font-medium text-ink">{row.feature}</td>
                  <td className="px-5 py-4 text-ink">
                    <span className="inline-flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-ledger" />
                      <span>{row.payrescue}</span>
                    </span>
                  </td>
                  <td className="px-5 py-4 text-ink-muted">{row.enterprise}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="mt-10 rounded-xl border border-line bg-surface p-6">
          <h2 className="text-lg font-semibold text-ink">
            Honest note: when should you choose Churnkey instead?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            If you are above $150k MRR and need complex voluntary cancel-flow surveys,
            multi-provider billing (Paddle + Chargebee + Stripe), or dedicated account
            managers, an enterprise suite like Churnkey makes sense. If you run on{" "}
            <strong className="text-ink">Stripe</strong> and want to recover 40%–70% of
            involuntary failed payments at a predictable flat price, PayRescue is built for
            you.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/#beta"
              className="rounded-lg bg-cobalt px-5 py-2.5 text-sm font-semibold text-white hover:bg-cobalt-hover"
            >
              Join private beta (50% off for life)
            </Link>
            <Link
              href="/demo"
              className="rounded-lg border border-line bg-canvas px-5 py-2.5 text-sm font-semibold text-ink hover:border-ink/30"
            >
              Explore interactive demo
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
