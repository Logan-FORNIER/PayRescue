"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  ExternalLink,
  Search,
  Download,
  Copy,
  Send,
  PauseCircle,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { formatMoney } from "@/lib/money";
import { getDeclineCategoryLabel } from "@/lib/dunning-engine";
import type { RecoveryCaseRecord } from "@/lib/demo-data";

type FilterMode = "all" | "recovering" | "recovered" | "vip";

interface RecoveryDashboardClientProps {
  cases: readonly RecoveryCaseRecord[];
  isInteractive?: boolean;
}

function escapeCsvCell(raw: string): string {
  // Neutralize spreadsheet formula injection (=, +, -, @)
  const neutralized = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replaceAll('"', '""')}"`;
}

export function RecoveryDashboardClient({
  cases,
  isInteractive = false,
}: RecoveryDashboardClientProps) {
  const [filter, setFilter] = useState<FilterMode>("all");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const filteredCases = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cases.filter((c) => {
      if (filter === "recovering" && c.status !== "recovering") return false;
      if (filter === "recovered" && c.status !== "recovered") return false;
      if (filter === "vip" && !c.isVip) return false;
      if (!q) return true;
      return (
        c.customerName.toLowerCase().includes(q) ||
        c.customerEmail.toLowerCase().includes(q) ||
        c.stripeInvoiceId.toLowerCase().includes(q) ||
        c.declineCode.toLowerCase().includes(q)
      );
    });
  }, [cases, filter, query]);

  function handleExportCsv() {
    const header = [
      "Facture Stripe",
      "Client",
      "Email",
      "Montant (centimes)",
      "Devise",
      "Motif",
      "Statut",
      "VIP",
      "Date",
    ];
    const rows = filteredCases.map((c) => [
      c.stripeInvoiceId,
      c.customerName,
      c.customerEmail,
      String(c.amountDueCents),
      c.currency,
      c.declineCode,
      c.status,
      c.isVip ? "OUI" : "NON",
      c.createdAtIso,
    ]);

    const csv = [header, ...rows]
      .map((line) => line.map(escapeCsvCell).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payrescue-export-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function runCaseAction(
    caseId: string,
    action: "copy_link" | "send_now" | "pause"
  ) {
    if (busyId) return;
    setBusyId(caseId);
    setToast(null);
    try {
      const res = await fetch(`/api/cases/${caseId}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        url?: string;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setToast({
          type: "error",
          message: data.error ?? "Action impossible.",
        });
      } else if (action === "copy_link" && data.url) {
        await navigator.clipboard.writeText(data.url);
        setToast({
          type: "success",
          message: "Lien sécurisé 1-clic copié dans le presse-papiers !",
        });
      } else {
        setToast({
          type: "success",
          message: data.message ?? "Action exécutée.",
        });
      }
    } catch {
      setToast({ type: "error", message: "Erreur réseau." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="mt-8 rounded-xl border border-line bg-surface">
      <div className="flex flex-col gap-4 border-b border-line p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-ink">
              Journal des factures en récupération
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Chaque facture est classée automatiquement selon son{" "}
              <code className="font-mono">decline_code</code> Stripe.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink/30 sm:self-auto"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exporter CSV</span>
          </button>
        </div>

        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div className="relative w-full md:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-ink-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher client, email, facture..."
              className="w-full rounded-lg border border-line bg-canvas py-1.5 pl-8 pr-3 text-xs text-ink placeholder:text-ink-muted focus:border-cobalt focus:outline-none"
            />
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
                    ? "bg-ink text-canvas"
                    : "border border-line bg-canvas text-ink-muted hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {toast ? (
          <div
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
              toast.type === "success"
                ? "border-emerald-ledger/30 bg-emerald-soft text-emerald-ledger"
                : "border-rose-alert/30 bg-rose-soft text-rose-alert"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        ) : null}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-canvas text-xs font-medium text-ink-muted">
              <th className="px-5 py-3">Client / Facture</th>
              <th className="px-5 py-3">Montant</th>
              <th className="px-5 py-3">Motif Stripe</th>
              <th className="px-5 py-3">Statut & Action</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filteredCases.map((item) => {
              const catInfo = getDeclineCategoryLabel(item.declineCategory);
              const isBusy = busyId === item.id;
              return (
                <tr key={item.id} className="hover:bg-canvas/60">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-ink">{item.customerName}</span>
                      {item.isVip ? (
                        <span className="rounded bg-amber-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-alert">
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
                          : "bg-amber-soft text-amber-alert"
                      }`}
                    >
                      {item.status === "recovered" ? "Récupérée" : "En relance"}
                    </span>
                    <p className="mt-1 text-xs text-ink-muted">{item.nextActionLabel}</p>
                  </td>

                  <td className="px-5 py-4 text-right">
                    {isInteractive ? (
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void runCaseAction(item.id, "copy_link")}
                          title="Copier le lien sécurisé 1-clic"
                          className="rounded-md border border-line bg-canvas p-1.5 text-ink-muted transition-colors hover:border-cobalt hover:text-cobalt disabled:opacity-50"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        {item.status === "recovering" ? (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void runCaseAction(item.id, "send_now")}
                              title="Envoyer une relance maintenant"
                              className="rounded-md border border-line bg-canvas p-1.5 text-ink-muted transition-colors hover:border-cobalt hover:text-cobalt disabled:opacity-50"
                            >
                              <Send className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void runCaseAction(item.id, "pause")}
                              title="Mettre en pause les relances"
                              className="rounded-md border border-line bg-canvas p-1.5 text-ink-muted transition-colors hover:border-amber-alert hover:text-amber-alert disabled:opacity-50"
                            >
                              <PauseCircle className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : null}
                      </div>
                    ) : (
                      <Link
                        href="/update-card/demo"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-cobalt hover:underline"
                      >
                        <span>Page 1-clic</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    )}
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
