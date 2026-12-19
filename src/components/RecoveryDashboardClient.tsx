"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { formatMoney } from "@/lib/money";
import { getDeclineCategoryLabel } from "@/lib/dunning-engine";
import type { RecoveryCaseRecord } from "@/lib/demo-data";

type FilterMode = "all" | "recovering" | "recovered" | "vip";

interface RecoveryDashboardClientProps {
  cases: readonly RecoveryCaseRecord[];
}

export function RecoveryDashboardClient({ cases }: RecoveryDashboardClientProps) {
  const [filter, setFilter] = useState<FilterMode>("all");

  const filteredCases = useMemo(() => {
    switch (filter) {
      case "recovering":
        return cases.filter((c) => c.status === "recovering");
      case "recovered":
        return cases.filter((c) => c.status === "recovered");
      case "vip":
        return cases.filter((c) => c.isVip);
      default:
        return cases;
    }
  }, [cases, filter]);

  return (
    <section className="mt-8 rounded-xl border border-line bg-surface">
      <div className="flex flex-col justify-between gap-4 border-b border-line p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-semibold text-ink">
            Journal des factures en récupération
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Chaque facture est classée automatiquement selon son{" "}
            <code className="font-mono">decline_code</code> Stripe.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "all", label: "Toutes" },
              { id: "recovering", label: "En cours" },
              { id: "recovered", label: "Récupérées" },
              { id: "vip", label: "Comptes VIP" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === tab.id
                  ? "bg-ink text-white"
                  : "border border-line bg-canvas text-ink-muted hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-canvas text-xs font-medium text-ink-muted">
              <th className="px-5 py-3">Client / Facture</th>
              <th className="px-5 py-3">Montant</th>
              <th className="px-5 py-3">Motif Stripe</th>
              <th className="px-5 py-3">Statut & Action</th>
              <th className="px-5 py-3 text-right">Lien client</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filteredCases.map((item) => {
              const catInfo = getDeclineCategoryLabel(item.declineCategory);
              return (
                <tr key={item.id} className="hover:bg-canvas/60">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-ink">{item.customerName}</span>
                      {item.isVip ? (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-alert">
                          VIP
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {item.customerEmail} ·{" "}
                      <span className="font-mono">{item.stripeInvoiceId}</span>
                    </p>
                  </td>

                  <td className="px-5 py-4 font-mono font-semibold tabular-nums text-ink">
                    {formatMoney(item.amountDueCents, item.currency)}
                  </td>

                  <td className="px-5 py-4">
                    <span className="inline-block rounded border border-line bg-canvas px-2 py-0.5 font-mono text-xs text-ink">
                      {item.declineCode}
                    </span>
                    <p className="mt-1 text-xs text-ink-muted">{catInfo.label}</p>
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        item.status === "recovered"
                          ? "bg-emerald-soft text-emerald-ledger"
                          : "bg-amber-50 text-amber-alert"
                      }`}
                    >
                      {item.status === "recovered" ? "Récupérée" : "En relance"}
                    </span>
                    <p className="mt-1 text-xs text-ink-muted">{item.nextActionLabel}</p>
                  </td>

                  <td className="px-5 py-4 text-right">
                    <Link
                      href="/update-card/demo"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-cobalt hover:underline"
                    >
                      <span>Page 1-clic</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
