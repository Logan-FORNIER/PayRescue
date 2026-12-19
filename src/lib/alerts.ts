import { formatMoney, type CurrencyCode } from "@/lib/money";

export interface VipAlertPayload {
  readonly webhookUrl: string;
  readonly customerEmail: string;
  readonly customerName: string | null;
  readonly amountDueCents: number;
  readonly currency: CurrencyCode;
  readonly declineCode: string;
  readonly stripeInvoiceId: string;
}

/**
 * Strictly allowlists Slack and Discord webhook URLs to prevent SSRF.
 */
export function isAllowedVipWebhookUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password || parsed.port) return false;

    const host = parsed.hostname.toLowerCase();
    if (host === "hooks.slack.com" && parsed.pathname.startsWith("/services/")) {
      return true;
    }
    if (
      (host === "discord.com" || host === "discordapp.com") &&
      parsed.pathname.startsWith("/api/webhooks/")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Dispatches a VIP failed-payment alert to allowlisted Slack or Discord webhooks.
 */
export async function sendVipAlert(
  payload: VipAlertPayload
): Promise<{ ok: boolean; error?: string }> {
  if (!isAllowedVipWebhookUrl(payload.webhookUrl)) {
    return { ok: false, error: "Blocked non-allowlisted webhook URL" };
  }

  const amount = formatMoney(payload.amountDueCents, payload.currency, "fr-FR");
  const who = payload.customerName
    ? `${payload.customerName} (${payload.customerEmail})`
    : payload.customerEmail;

  const message = `🚨 **Paiement VIP échoué (${amount})** — ${who} | Motif : \`${payload.declineCode}\` | Facture : \`${payload.stripeInvoiceId}\``;

  const isDiscord = payload.webhookUrl.includes("/api/webhooks/");
  const body = isDiscord ? { content: message } : { text: message };

  try {
    const res = await fetch(payload.webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      return { ok: false, error: `Webhook HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Network error sending VIP alert",
    };
  }
}
