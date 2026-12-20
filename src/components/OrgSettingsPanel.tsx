"use client";

import { useState } from "react";
import {
  CheckCircle2,
  AlertCircle,
  Settings2,
  Send,
  BellRing,
  Download,
} from "lucide-react";

interface OrgSettingsPanelProps {
  orgId: string;
  initialName: string;
  initialBrandColor: string;
  initialLogoUrl: string;
  initialVipThresholdEuros: number;
  initialVipWebhookUrl: string;
}

export function OrgSettingsPanel({
  orgId,
  initialName,
  initialBrandColor,
  initialLogoUrl,
  initialVipThresholdEuros,
  initialVipWebhookUrl,
}: OrgSettingsPanelProps) {
  const [name, setName] = useState(initialName);
  const [brandColor, setBrandColor] = useState(initialBrandColor);
  const [logoUrl, setLogoUrl] = useState(initialLogoUrl);
  const [vipThresholdEuros, setVipThresholdEuros] = useState(initialVipThresholdEuros);
  const [vipWebhookUrl, setVipWebhookUrl] = useState(initialVipWebhookUrl);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState<"email" | "webhook" | null>(null);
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
          brandColor,
          logoUrl,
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
          message: "Paramètres et charte de marque enregistrés.",
        });
      }
    } catch {
      setFeedback({ type: "error", message: "Erreur réseau." });
    } finally {
      setSaving(false);
    }
  }

  async function runTest(kind: "email" | "webhook") {
    if (testing) return;
    setTesting(kind);
    setFeedback(null);
    try {
      const res = await fetch(`/api/test/${kind}`, { method: "POST" });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data.error ?? "Échec du test.",
        });
      } else {
        setFeedback({
          type: "success",
          message: data.message ?? "Test réussi !",
        });
      }
    } catch {
      setFeedback({ type: "error", message: "Erreur réseau." });
    } finally {
      setTesting(null);
    }
  }

  const widgetSnippet = `<script src="https://payrescue.logan-fornier.workers.dev/api/widget/status?org=${orgId}&email=USER_EMAIL" async></script>`;

  return (
    <section className="mt-8 rounded-xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Settings2 className="h-4 w-4 text-cobalt" />
            <h2 className="text-base font-semibold text-ink">
              Marque, Relances & Alertes VIP
            </h2>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            Personnalisez vos emails, votre page carte 1-clic et testez vos intégrations en
            direct.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void runTest("email")}
            disabled={testing !== null}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-cobalt disabled:opacity-60"
          >
            <Send className="h-3.5 w-3.5 text-cobalt" />
            <span>
              {testing === "email" ? "Envoi..." : "M'envoyer un email de test"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void runTest("webhook")}
            disabled={testing !== null}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-cobalt disabled:opacity-60"
          >
            <BellRing className="h-3.5 w-3.5 text-amber-alert" />
            <span>
              {testing === "webhook" ? "Test..." : "Tester mon webhook"}
            </span>
          </button>

          <a
            href="/api/account/export"
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:border-ink/30 hover:text-ink"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export RGPD</span>
          </a>
        </div>
      </div>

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
          <label htmlFor="org-color" className="block text-xs font-medium text-ink">
            Couleur principale
          </label>
          <div className="mt-1 flex items-center gap-2">
            <input
              id="org-color"
              type="color"
              value={brandColor}
              onChange={(e) => setBrandColor(e.target.value)}
              className="h-9 w-11 cursor-pointer rounded border border-line bg-canvas p-1"
            />
            <input
              type="text"
              value={brandColor}
              onChange={(e) => setBrandColor(e.target.value)}
              pattern="^#[0-9A-Fa-f]{6}$"
              className="w-full rounded-lg border border-line bg-canvas px-3 py-2 font-mono text-xs text-ink focus:border-cobalt focus:outline-none"
            />
          </div>
        </div>

        <div className="md:col-span-5">
          <label htmlFor="org-logo" className="block text-xs font-medium text-ink">
            URL du logo (HTTPS, optionnel)
          </label>
          <input
            id="org-logo"
            type="url"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            placeholder="https://mon-saas.fr/logo.png"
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

        <div className="md:col-span-9">
          <label htmlFor="org-webhook" className="block text-xs font-medium text-ink">
            Webhook Slack ou Discord (HTTPS officiel)
          </label>
          <input
            id="org-webhook"
            type="url"
            value={vipWebhookUrl}
            onChange={(e) => setVipWebhookUrl(e.target.value)}
            placeholder="https://hooks.slack.com/services/... ou https://discord.com/api/webhooks/..."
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
            className="rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-canvas transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {saving ? "Enregistrement..." : "Enregistrer les réglages"}
          </button>
        </div>
      </form>

      {/* Snippet Widget In-App 1 ligne */}
      <div className="mt-6 border-t border-line pt-5">
        <p className="text-xs font-semibold text-ink">
          Widget Bannière In-App (1 ligne à coller dans votre SaaS)
        </p>
        <p className="mt-0.5 text-xs text-ink-muted">
          Remplacez <code className="font-mono">USER_EMAIL</code> par l&apos;email de
          l&apos;utilisateur connecté pour afficher un bandeau de mise à jour carte en 1 clic.
        </p>
        <pre className="mt-2 overflow-x-auto rounded-lg border border-line bg-canvas p-3 font-mono text-[11px] text-ink">
          <code>{widgetSnippet}</code>
        </pre>
      </div>
    </section>
  );
}
