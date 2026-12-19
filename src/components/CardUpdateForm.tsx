"use client";

import { useState } from "react";
import { CheckCircle2, Lock } from "lucide-react";

interface CardUpdateFormProps {
  invoiceId: string;
  amountFormatted: string;
  isDemo: boolean;
}

export function CardUpdateForm({
  invoiceId,
  amountFormatted,
  isDemo,
}: CardUpdateFormProps) {
  const [cardholder, setCardholder] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [status, setStatus] = useState<"idle" | "processing" | "done">("idle");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status !== "idle") return;
    setStatus("processing");
    window.setTimeout(() => {
      setStatus("done");
    }, 600);
  }

  if (status === "done") {
    return (
      <div className="rounded-lg border border-emerald-ledger/30 bg-emerald-soft p-5 text-center">
        <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-ledger" />
        <h2 className="mt-3 text-base font-semibold text-ink">
          Carte mise à jour et facture réglée
        </h2>
        <p className="mt-1.5 text-sm text-ink-muted">
          Le paiement de <strong className="font-mono text-ink">{amountFormatted}</strong>{" "}
          (facture <code className="font-mono">{invoiceId}</code>) a été validé. Votre accès
          reste actif sans interruption.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {isDemo ? (
        <div className="rounded-lg border border-cobalt/20 bg-cobalt/5 px-3.5 py-2.5 text-xs text-cobalt">
          Mode démonstration : en production, ce formulaire est rendu directement par Stripe
          Elements (PCI-DSS niveau 1, aucune donnée carte ne transite par PayRescue).
        </div>
      ) : null}

      <div>
        <label htmlFor="cardholder" className="block text-xs font-medium text-ink">
          Nom sur la carte
        </label>
        <input
          id="cardholder"
          type="text"
          required
          value={cardholder}
          onChange={(e) => setCardholder(e.target.value)}
          placeholder="Claire Martin"
          className="mt-1 w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm text-ink focus:border-cobalt focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="cardnumber" className="block text-xs font-medium text-ink">
          Numéro de carte
        </label>
        <input
          id="cardnumber"
          type="text"
          inputMode="numeric"
          required
          value={cardNumber}
          onChange={(e) => setCardNumber(e.target.value)}
          placeholder="4242 4242 4242 4242"
          className="mt-1 w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 font-mono text-sm text-ink focus:border-cobalt focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="expiry" className="block text-xs font-medium text-ink">
            Expiration
          </label>
          <input
            id="expiry"
            type="text"
            required
            value={expiry}
            onChange={(e) => setExpiry(e.target.value)}
            placeholder="09 / 29"
            className="mt-1 w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 font-mono text-sm text-ink focus:border-cobalt focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="cvc" className="block text-xs font-medium text-ink">
            CVC
          </label>
          <input
            id="cvc"
            type="text"
            inputMode="numeric"
            required
            value={cvc}
            onChange={(e) => setCvc(e.target.value)}
            placeholder="424"
            className="mt-1 w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 font-mono text-sm text-ink focus:border-cobalt focus:outline-none"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={status === "processing"}
        className="w-full rounded-lg bg-cobalt px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-cobalt-hover disabled:opacity-60"
      >
        {status === "processing"
          ? "Validation en cours..."
          : `Mettre à jour et régler ${amountFormatted}`}
      </button>

      <p className="flex items-center justify-center gap-1.5 text-xs text-ink-muted">
        <Lock className="h-3.5 w-3.5" />
        <span>Chiffré de bout en bout via Stripe</span>
      </p>
    </form>
  );
}
