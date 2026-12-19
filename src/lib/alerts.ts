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
 * Dispatches a VIP failed-payment alert to Slack or Discord webhooks.
 */
export async function sendVipAlert(
  payload: VipAlertPayload
): Promise<{ ok: boolean; error?: string }> {
  const amount = formatMoney(payload.amountDueCents, payload.currency, "fr-FR");
  const who = payload.customerName
    ? `${payload.customerName} (${payload.customerEmail})`
    : payload.customerEmail;

  const message = `🚨 **Paiement VIP échoué (${amount})** — ${who} | Motif : \`${payload.declineCode}\` | Facture : \`${payload.stripeInvoiceId}\``;

  const isDiscord = payload.webhookUrl.includes("discord.com/api/webhooks");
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
