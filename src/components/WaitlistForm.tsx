"use client";

import { useState } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";

type SubmitState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "success"; message: string }
  | { status: "error"; message: string };

export function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [mrrBand, setMrrBand] = useState<"under_5k" | "5k_20k" | "20k_100k" | "over_100k">(
    "5k_20k"
  );
  const [state, setState] = useState<SubmitState>({ status: "idle" });

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state.status === "submitting") return;

    setState({ status: "submitting" });
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, companyName, mrrBand }),
      });

      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setState({
          status: "error",
          message: data.error ?? "Impossible de valider l'inscription.",
        });
        return;
      }

      setState({
        status: "success",
        message:
          data.message ??
          "Inscription confirmée. Vous bénéficiez de -50 % à vie dès l'ouverture.",
      });
      setEmail("");
      setCompanyName("");
    } catch {
      setState({
        status: "error",
        message: "Erreur réseau. Vérifiez votre connexion et réessayez.",
      });
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="waitlist-email" className="block text-xs font-medium text-ink">
            Email professionnel
          </label>
          <input
            id="waitlist-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="fondateur@mon-saas.fr"
            className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-cobalt focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="waitlist-company" className="block text-xs font-medium text-ink">
            Nom du SaaS ou de la boutique
          </label>
          <input
            id="waitlist-company"
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Ex. Acme SaaS"
            className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:border-cobalt focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label htmlFor="waitlist-mrr" className="block text-xs font-medium text-ink">
          Volume mensuel actuel sur Stripe (MRR)
        </label>
        <select
          id="waitlist-mrr"
          value={mrrBand}
          onChange={(e) =>
            setMrrBand(
              e.target.value as "under_5k" | "5k_20k" | "20k_100k" | "over_100k"
            )
          }
          className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-cobalt focus:outline-none"
        >
          <option value="under_5k">Moins de 5 000 € / mois</option>
          <option value="5k_20k">5 000 € – 20 000 € / mois</option>
          <option value="20k_100k">20 000 € – 100 000 € / mois</option>
          <option value="over_100k">Plus de 100 000 € / mois</option>
        </select>
      </div>

      {state.status === "success" ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-emerald-ledger/30 bg-emerald-soft p-3.5 text-sm text-emerald-ledger"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{state.message}</span>
        </div>
      ) : null}

      {state.status === "error" ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-rose-alert/30 bg-rose-soft p-3.5 text-sm text-rose-alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{state.message}</span>
        </div>
      ) : null}

      <button
        type="submit"
        disabled={state.status === "submitting"}
        className="w-full rounded-lg bg-cobalt px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-cobalt-hover disabled:opacity-60"
      >
        {state.status === "submitting"
          ? "Enregistrement..."
          : "Réserver mon accès bêta (-50 % à vie)"}
      </button>
      <p className="text-xs text-ink-muted">
        Gratuit jusqu&apos;au 1er paiement récupéré. Aucune carte bancaire requise.
      </p>
    </form>
  );
}
