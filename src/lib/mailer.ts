import type { DeclineCategory } from "@/lib/dunning-engine";
import { formatMoney, type CurrencyCode } from "@/lib/money";

export interface DunningEmailInput {
  readonly to: string;
  readonly customerName: string | null;
  readonly orgName: string;
  readonly brandColor?: string;
  readonly amountDueCents: number;
  readonly currency: CurrencyCode;
  readonly category: DeclineCategory;
  readonly stepIndex: number;
  readonly locale: string;
  readonly cardUpdateUrl: string;
}

export interface RenderedEmail {
  readonly subject: string;
  readonly html: string;
  readonly text: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderDunningEmail(input: DunningEmailInput): RenderedEmail {
  const isFrench = input.locale.toLowerCase().startsWith("fr");
  const amount = formatMoney(
    input.amountDueCents,
    input.currency,
    isFrench ? "fr-FR" : "en-US"
  );
  const greeting = input.customerName
    ? isFrench
      ? `Bonjour ${input.customerName},`
      : `Hi ${input.customerName},`
    : isFrench
      ? "Bonjour,"
      : "Hi there,";

  let subject: string;
  let bodyLine: string;

  if (isFrench) {
    switch (input.category) {
      case "soft_funds":
        subject = `[${input.orgName}] Petit souci sur votre prélèvement de ${amount}`;
        bodyLine = `Votre dernier paiement de ${amount} n'a pas pu passer (solde temporairement insuffisant). Votre accès reste totalement actif. Nous réessaierons automatiquement dans quelques jours, ou vous pouvez mettre à jour votre carte en 1 clic ci-dessous.`;
        break;
      case "expired_card":
        subject = `[${input.orgName}] Votre carte semble expirée (${amount})`;
        bodyLine = `Votre carte enregistrée chez ${input.orgName} a expiré lors du renouvellement de ${amount}. Mettez-la à jour en 15 secondes sans mot de passe via le lien sécurisé ci-dessous pour éviter toute interruption.`;
        break;
      case "hard_decline":
        subject = `[${input.orgName}] Paiement de ${amount} refusé par votre banque`;
        bodyLine = `Votre banque a bloqué le prélèvement de ${amount} pour votre abonnement ${input.orgName}. Vous pouvez enregistrer une autre carte en 1 clic (aucune connexion requise) pour régulariser immédiatement.`;
        break;
      default: {
        const _exhaustive: never = input.category;
        return _exhaustive;
      }
    }
  } else {
    switch (input.category) {
      case "soft_funds":
        subject = `[${input.orgName}] Quick heads-up on your ${amount} payment`;
        bodyLine = `Your recent ${amount} payment did not go through due to temporary insufficient funds. Your access remains active. We will retry automatically soon, or you can update your card in 1 click below.`;
        break;
      case "expired_card":
        subject = `[${input.orgName}] Your card on file appears expired (${amount})`;
        bodyLine = `Your card on file with ${input.orgName} expired during your ${amount} renewal. Update it in 15 seconds with no login required using the secure link below.`;
        break;
      case "hard_decline":
        subject = `[${input.orgName}] Your bank declined the ${amount} renewal`;
        bodyLine = `Your bank declined the ${amount} charge for ${input.orgName}. You can add another payment method in 1 click (no password required) to keep your subscription active.`;
        break;
      default: {
        const _exhaustive: never = input.category;
        return _exhaustive;
      }
    }
  }

  const ctaLabel = isFrench
    ? "Mettre à jour ma carte (1 clic)"
    : "Update my card (1 click)";

  const safeGreeting = escapeHtml(greeting);
  const safeBodyLine = escapeHtml(bodyLine);
  const safeCtaLabel = escapeHtml(ctaLabel);
  const safeUrl = escapeHtml(input.cardUpdateUrl);
  const buttonColor =
    input.brandColor && /^#[0-9A-Fa-f]{6}$/.test(input.brandColor)
      ? input.brandColor
      : "#1d4ed8";

  const text = `${greeting}\n\n${bodyLine}\n\n${ctaLabel}: ${input.cardUpdateUrl}\n\n— ${input.orgName}`;
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #0f172a; max-width: 560px; margin: 0 auto; line-height: 1.6;">
      <p>${safeGreeting}</p>
      <p>${safeBodyLine}</p>
      <p style="margin: 24px 0;">
        <a href="${safeUrl}" style="display: inline-block; background: ${buttonColor}; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-weight: 600;">
          ${safeCtaLabel}
        </a>
      </p>
      <p style="font-size: 12px; color: #64748b;">
        ${isFrench ? "Lien sécurisé Stripe — aucun mot de passe requis." : "Secure Stripe link — no login required."}
      </p>
    </div>
  `.trim();

  return { subject, html, text };
}

export async function sendDunningEmail(params: {
  resendApiKey: string | undefined;
  from: string;
  input: DunningEmailInput;
}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  const rendered = renderDunningEmail(params.input);

  if (!params.resendApiKey) {
    return {
      ok: false,
      error: "RESEND_API_KEY not configured",
    };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: params.from,
      to: [params.input.to],
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    return { ok: false, error: `Resend HTTP ${response.status}: ${errText}` };
  }

  const data = (await response.json()) as { id?: string };
  return { ok: true, messageId: data.id };
}
