import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "How to Recover Stripe insufficient_funds Failed Payments — PayRescue",
  description:
    "How to recover Stripe insufficient_funds subscription failures (~44% of failed renewals) using payday-aligned retries, soft Day-0 emails, and 1-click card updates.",
};

export default function InsufficientFundsGuidePage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to PayRescue</span>
        </Link>

        <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
          How do you recover Stripe{" "}
          <code className="font-mono text-2xl text-cobalt">insufficient_funds</code> failed
          payments?
        </h1>

        <p className="mt-4 text-base leading-relaxed text-ink-muted">
          <strong className="text-ink">Direct answer:</strong> Roughly{" "}
          <strong className="text-ink">44% of failed Stripe subscription charges</strong>{" "}
          return <code className="font-mono text-sm text-ink">insufficient_funds</code>. The
          most effective way to recover them is to avoid aggressive immediate retries or
          instant account lockouts, send a soft Day-0 heads-up email, and schedule the next
          Stripe retry on the nearest common payday (1st, 5th, 15th, or 28th of the month)
          while offering a 1-click alternative card link.
        </p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-ink-muted">
          <section className="rounded-xl border border-line bg-surface p-6">
            <h2 className="text-base font-semibold text-ink">
              1. Why default Stripe retries underperform on insufficient_funds
            </h2>
            <p className="mt-2">
              Standard retry schedules treat a temporary cash-flow dip the same way as an
              expired card. Retrying 24 hours later on the 24th of the month almost always
              fails again, triggering bank soft-blocks and frustrated customers.
            </p>
          </section>

          <section className="rounded-xl border border-line bg-surface p-6">
            <h2 className="text-base font-semibold text-ink">
              2. The 4-step PayRescue sequence for insufficient_funds
            </h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5">
              <li>
                <strong className="text-ink">Day 0 (+2h):</strong> Friendly heads-up email
                confirming their access remains active (no scary cancellation threat).
              </li>
              <li>
                <strong className="text-ink">Next Payday Anchor (1st, 5th, 15th, 28th):</strong>{" "}
                Automated Stripe retry aligned with salary/cash-flow inflows.
              </li>
              <li>
                <strong className="text-ink">Payday + 24h:</strong> Follow-up with a
                tokenized 1-click no-login Stripe Elements link to switch cards.
              </li>
              <li>
                <strong className="text-ink">VIP Alert (optional):</strong> Instant Slack or
                Discord alert for high-value invoices so founders can reach out personally.
              </li>
            </ol>
          </section>

          <section className="rounded-xl border border-line bg-surface p-6">
            <h2 className="text-base font-semibold text-ink">
              Automate this in 2 minutes on Stripe (EUR, USD, GBP)
            </h2>
            <p className="mt-2">
              PayRescue automates decline-code segmentation at a flat monthly rate (0%
              revenue share, free until your first recovered payment).
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/"
                className="rounded-lg bg-cobalt px-4 py-2.5 text-sm font-semibold text-white hover:bg-cobalt-hover"
              >
                Estimate your recovered MRR
              </Link>
              <Link
                href="/update-card/demo"
                className="rounded-lg border border-line bg-canvas px-4 py-2.5 text-sm font-semibold text-ink hover:border-ink/30"
              >
                Test the 1-click card page
              </Link>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
