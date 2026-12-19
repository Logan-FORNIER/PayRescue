"use client";

import { useState } from "react";
import { CheckCircle2, AlertCircle, Settings2 } from "lucide-react";

interface OrgSettingsPanelProps {
  initialName: string;
  initialVipThresholdEuros: number;
  initialVipWebhookUrl: string;
}

export function OrgSettingsPanel({
  initialName,
  initialVipThresholdEuros,
  initialVipWebhookUrl,
}: OrgSettingsPanelProps) {
  const [name, setName] = useState(initialName);
  const [vipThresholdEuros, setVipThresholdEuros] = useState(initialVipThresholdEuros);
  const [vipWebhookUrl, setVipWebhookUrl] = useState(initialVipWebhookUrl);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/organization", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          vipThresholdEuros: Number(vipThresholdEuros),
          vipWebhookUrl,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data.error ?? "Échec de la sauvegarde.",
        });
      } else {
        setFeedback({
          type: "success",
          message: "Paramètres enregistrés.",
        });
      }
    } catch {
      setFeedback({ type: "error", message: "Erreur réseau." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mt-8 rounded-xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex items-center gap-2">
        <Settings2 className="h-4 w-4 text-cobalt" />
        <h2 className="text-base font-semibold text-ink">
          Paramètres de relance & Alertes VIP
        </h2>
      </div>
      <p className="mt-1 text-xs text-ink-muted">
        Ces réglages s&apos;appliquent à vos emails clients et à vos alertes Slack/Discord.
      </p>

      <form onSubmit={handleSave} className="mt-5 grid gap-4 md:grid-cols-12">
        <div className="md:col-span-4">
          <label htmlFor="org-name" className="block text-xs font-medium text-ink">
            Nom de votre marque
          </label>
          <input
            id="org-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-cobalt focus:outline-none"
          />
        </div>

        <div className="md:col-span-3">
          <label htmlFor="org-vip" className="block text-xs font-medium text-ink">
            Seuil alerte VIP (€)
          </label>
          <input
            id="org-vip"
            type="number"
            min={0}
            step={10}
            required
            value={vipThresholdEuros}
            onChange={(e) => setVipThresholdEuros(Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-2 font-mono text-sm text-ink focus:border-cobalt focus:outline-none"
          />
        </div>

        <div className="md:col-span-5">
          <label htmlFor="org-webhook" className="block text-xs font-medium text-ink">
            Webhook Slack ou Discord (optionnel)
          </label>
          <input
            id="org-webhook"
            type="url"
            value={vipWebhookUrl}
            onChange={(e) => setVipWebhookUrl(e.target.value)}
            placeholder="https://hooks.slack.com/... ou https://discord.com/api/webhooks/..."
            className="mt-1 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-cobalt focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-12">
          <div>
            {feedback ? (
              <p
                className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                  feedback.type === "success" ? "text-emerald-ledger" : "text-rose-alert"
                }`}
              >
                {feedback.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <AlertCircle className="h-4 w-4" />
                )}
                <span>{feedback.message}</span>
              </p>
            ) : null}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-ink/85 disabled:opacity-60"
          >
            {saving ? "Enregistrement..." : "Enregistrer les réglages"}
          </button>
        </div>
      </form>
    </section>
  );
}
