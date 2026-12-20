"use client";

import { useEffect, useMemo, useState } from "react";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { AlertCircle, CheckCircle2, Lock } from "lucide-react";

interface CardUpdateFormProps {
  token: string;
  invoiceId: string;
  amountFormatted: string;
  isDemo: boolean;
  stripePublishableKey?: string;
  stripeAccountId?: string;
}

function LiveStripeCheckoutForm({
  token,
  invoiceId,
  amountFormatted,
}: {
  token: string;
  invoiceId: string;
  amountFormatted: string;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!stripe || !elements || submitting) return;

    setSubmitting(true);
    setErrorMsg(null);

    const { error, setupIntent } = await stripe.confirmSetup({
      elements,
      redirect: "if_required",
    });

    if (error) {
      setErrorMsg(error.message ?? "Impossible de valider cette carte.");
      setSubmitting(false);
      return;
    }

    const paymentMethodId =
      typeof setupIntent?.payment_method === "string"
        ? setupIntent.payment_method
        : setupIntent?.payment_method?.id;

    if (!paymentMethodId) {
      setErrorMsg("Moyen de paiement non confirmé par Stripe.");
      setSubmitting(false);
      return;
    }

    const payRes = await fetch("/api/card-update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token,
        action: "pay_invoice",
        paymentMethodId,
      }),
    });

    const payData = (await payRes.json()) as { ok?: boolean; error?: string };
    if (!payRes.ok || !payData.ok) {
      setErrorMsg(
        payData.error ??
          "La carte a été enregistrée mais le paiement de la facture a échoué."
      );
      setSubmitting(false);
      return;
    }

    setDone(true);
    setSubmitting(false);
  }

  if (done) {
    return (
      <div className="rounded-lg border border-emerald-ledger/30 bg-emerald-soft p-5 text-center">
        <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-ledger" />
        <h2 className="mt-3 text-base font-semibold text-ink">
          Carte mise à jour et facture réglée
        </h2>
        <p className="mt-1.5 text-sm text-ink-muted">
          Le paiement de <strong className="font-mono text-ink">{amountFormatted}</strong>{" "}
          (facture <code className="font-mono">{invoiceId}</code>) a été validé.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <PaymentElement />

      {errorMsg ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-rose-alert/30 bg-rose-soft p-3 text-xs text-rose-alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      <button
        type="submit"
        disabled={!stripe || submitting}
        className="w-full rounded-lg bg-cobalt px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-cobalt-hover disabled:opacity-60"
      >
        {submitting
          ? "Validation sécurisée..."
          : `Mettre à jour et régler ${amountFormatted}`}
      </button>

      <p className="flex items-center justify-center gap-1.5 text-xs text-ink-muted">
        <Lock className="h-3.5 w-3.5" />
        <span>Chiffré de bout en bout via Stripe Elements (PCI-DSS)</span>
      </p>
    </form>
  );
}

export function CardUpdateForm({
  token,
  invoiceId,
  amountFormatted,
  isDemo,
  stripePublishableKey,
  stripeAccountId,
}: CardUpdateFormProps) {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [initError, setInitError] = useState<string | null>(null);

  // Demo state (only used on /update-card/demo)
  const [cardholder, setCardholder] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [demoStatus, setDemoStatus] = useState<"idle" | "processing" | "done">("idle");

  const stripePromise = useMemo(() => {
    if (isDemo || !stripePublishableKey) return null;
    return loadStripe(
      stripePublishableKey,
      stripeAccountId ? { stripeAccount: stripeAccountId } : undefined
    );
  }, [isDemo, stripePublishableKey, stripeAccountId]);

  useEffect(() => {
    if (isDemo || !stripePublishableKey) return;
    let active = true;

    async function initSetupIntent() {
      try {
        const res = await fetch("/api/card-update", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, action: "create_setup_intent" }),
        });
        const data = (await res.json()) as { clientSecret?: string; error?: string };
        if (!active) return;
        if (!res.ok || !data.clientSecret) {
          setInitError(data.error ?? "Impossible d'initialiser Stripe Elements.");
          return;
        }
        setClientSecret(data.clientSecret);
      } catch {
        if (active) setInitError("Erreur réseau lors de la connexion à Stripe.");
      }
    }

    void initSetupIntent();
    return () => {
      active = false;
    };
  }, [isDemo, stripePublishableKey, token]);

  if (!isDemo) {
    if (initError) {
      return (
        <div className="rounded-lg border border-rose-alert/30 bg-rose-50 p-4 text-xs text-rose-alert">
          {initError}
        </div>
      );
    }
    if (!stripePromise || !clientSecret) {
      return (
        <div className="rounded-lg border border-line bg-canvas p-6 text-center text-sm text-ink-muted">
          Chargement du formulaire sécurisé Stripe...
        </div>
      );
    }
    return (
      <Elements stripe={stripePromise} options={{ clientSecret }}>
        <LiveStripeCheckoutForm
          token={token}
          invoiceId={invoiceId}
          amountFormatted={amountFormatted}
        />
      </Elements>
    );
  }

  function handleDemoSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (demoStatus !== "idle") return;
    setDemoStatus("processing");
    window.setTimeout(() => {
      setDemoStatus("done");
    }, 600);
  }

  if (demoStatus === "done") {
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
    <form onSubmit={handleDemoSubmit} className="space-y-4">
      <div className="rounded-lg border border-cobalt/20 bg-cobalt/5 px-3.5 py-2.5 text-xs text-cobalt">
        Mode démonstration : sur un vrai lien client, ce formulaire charge directement Stripe
        Elements (PCI-DSS niveau 1).
      </div>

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
        disabled={demoStatus === "processing"}
        className="w-full rounded-lg bg-cobalt px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-cobalt-hover disabled:opacity-60"
      >
        {demoStatus === "processing"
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
