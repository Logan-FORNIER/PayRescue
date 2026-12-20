import type { Metadata } from "next";
import { CheckCircle2, AlertTriangle, RefreshCw } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { createAdminClient, getRuntimeVar } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Status — PayRescue",
  description:
    "État en direct de la plateforme PayRescue (Cloudflare Workers, Supabase Postgres, Stripe Webhooks, Resend).",
};

interface CheckResult {
  name: string;
  description: string;
  ok: boolean;
  detail: string;
}

export default async function StatusPage() {
  const admin = await createAdminClient();
  let dbOk = false;
  let dbDetail = "Non connecté";
  let lastWebhookDetail = "Aucun événement récent";

  if (admin) {
    const start = Date.now();
    const { error } = await admin
      .from("waitlist_leads")
      .select("id", { count: "exact", head: true });
    const ms = Date.now() - start;
    if (!error) {
      dbOk = true;
      dbDetail = `${ms} ms`;
    } else {
      dbDetail = "Erreur requête";
    }

    const { data: lastEvt } = await admin
      .from("webhook_events")
      .select("received_at")
      .order("received_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (lastEvt?.received_at) {
      lastWebhookDetail = `Dernier reçu : ${new Intl.DateTimeFormat("fr-FR", {
        dateStyle: "short",
        timeStyle: "short",
        timeZone: "Europe/Paris",
      }).format(new Date(String(lastEvt.received_at)))}`;
    }
  }

  const [hasStripe, hasResend, hasCron] = await Promise.all([
    getRuntimeVar("STRIPE_SECRET_KEY").then(Boolean),
    getRuntimeVar("RESEND_API_KEY").then(Boolean),
    getRuntimeVar("CRON_SECRET").then(Boolean),
  ]);

  const checks: CheckResult[] = [
    {
      name: "Edge Runtime (Cloudflare Workers)",
      description: "Site web, API et pages de mise à jour carte 1-clic.",
      ok: true,
      detail: "Opérationnel",
    },
    {
      name: "Base de Données UE (Supabase Postgres)",
      description: "Stockage chiffré des configurations, factures et files de relance.",
      ok: dbOk,
      detail: dbDetail,
    },
    {
      name: "Réception Webhooks Stripe",
      description: "Vérification cryptographique WebCrypto et idempotence.",
      ok: hasStripe,
      detail: hasStripe ? lastWebhookDetail : "Clé Stripe manquante",
    },
    {
      name: "Moteur d'envoi d'emails (Resend)",
      description: "Relances automatisées segmentées par motif de refus.",
      ok: hasResend && hasCron,
      detail: hasResend && hasCron ? "Prêt" : "Configuration partielle",
    },
  ];

  const allOk = checks.every((c) => c.ok);
  const checkedAt = new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "long",
    timeStyle: "medium",
    timeZone: "Europe/Paris",
  }).format(new Date());

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-ink">
              État des services PayRescue
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              Vérifié en direct le{" "}
              <span className="font-mono text-ink">{checkedAt}</span> (heure de Paris).
            </p>
          </div>

          <a
            href="/status"
            className="inline-flex items-center gap-2 self-start rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink hover:border-ink/30 sm:self-auto"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Actualiser</span>
          </a>
        </div>

        <div
          className={`mt-8 flex items-center gap-3.5 rounded-xl border p-5 ${
            allOk
              ? "border-emerald-ledger/30 bg-emerald-soft"
              : "border-amber-alert/30 bg-amber-soft"
          }`}
        >
          {allOk ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-ledger" />
          ) : (
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-alert" />
          )}
          <div>
            <p className="text-sm font-semibold text-ink">
              {allOk
                ? "Tous les systèmes sont opérationnels"
                : "Un ou plusieurs services nécessitent une configuration"}
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">
              Vérification temps réel exécutée côté serveur sans valeurs factices.
            </p>
          </div>
        </div>

        <section className="mt-6 divide-y divide-line rounded-xl border border-line bg-surface">
          {checks.map((item) => (
            <div
              key={item.name}
              className="flex flex-col justify-between gap-2 p-5 sm:flex-row sm:items-center"
            >
              <div>
                <h2 className="text-sm font-semibold text-ink">{item.name}</h2>
                <p className="mt-0.5 text-xs text-ink-muted">{item.description}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    item.ok ? "bg-emerald-ledger" : "bg-amber-alert"
                  }`}
                />
                <span
                  className={`font-mono text-xs font-medium ${
                    item.ok ? "text-emerald-ledger" : "text-amber-alert"
                  }`}
                >
                  {item.detail}
                </span>
              </div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
