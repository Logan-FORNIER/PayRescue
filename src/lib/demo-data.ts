import type { CurrencyCode } from "@/lib/money";
import type { DeclineCategory } from "@/lib/dunning-engine";

export interface RecoveryCaseRecord {
  readonly id: string;
  readonly stripeInvoiceId: string;
  readonly customerName: string;
  readonly customerEmail: string;
  readonly amountDueCents: number;
  readonly recoveredAmountCents: number;
  readonly currency: CurrencyCode;
  readonly declineCode: string;
  readonly declineCategory: DeclineCategory;
  readonly status: "recovering" | "recovered" | "failed" | "canceled";
  readonly isVip: boolean;
  readonly emailsSent: number;
  readonly nextActionLabel: string;
  readonly createdAtIso: string;
}

export const DEMO_RECOVERY_CASES: readonly RecoveryCaseRecord[] = [
  {
    id: "case-demo-1",
    stripeInvoiceId: "in_1Qx92KLm8a201",
    customerName: "Atelier Lumière SAS",
    customerEmail: "compta@atelier-lumiere.fr",
    amountDueCents: 14900,
    recoveredAmountCents: 14900,
    currency: "EUR",
    declineCode: "expired_card",
    declineCategory: "expired_card",
    status: "recovered",
    isVip: true,
    emailsSent: 1,
    nextActionLabel: "Carte mise à jour en 1 clic (42 min)",
    createdAtIso: "2026-12-18T09:14:00Z",
  },
  {
    id: "case-demo-2",
    stripeInvoiceId: "in_1Qx88PLm8a198",
    customerName: "Kinetix Studio",
    customerEmail: "billing@kinetix-studio.eu",
    amountDueCents: 7900,
    recoveredAmountCents: 7900,
    currency: "EUR",
    declineCode: "insufficient_funds",
    declineCategory: "soft_funds",
    status: "recovered",
    isVip: false,
    emailsSent: 1,
    nextActionLabel: "Récupéré sur tentative date de paie",
    createdAtIso: "2026-12-16T14:22:00Z",
  },
  {
    id: "case-demo-3",
    stripeInvoiceId: "in_1Qx99TLm8a215",
    customerName: "Nordic Freight Tech",
    customerEmail: "finance@nordicfreight.io",
    amountDueCents: 24900,
    recoveredAmountCents: 0,
    currency: "EUR",
    declineCode: "do_not_honor",
    declineCategory: "hard_decline",
    status: "recovering",
    isVip: true,
    emailsSent: 1,
    nextActionLabel: "Alerte VIP envoyée + relance J+3 prévue",
    createdAtIso: "2026-12-19T16:05:00Z",
  },
  {
    id: "case-demo-4",
    stripeInvoiceId: "in_1Qx95ULm8a209",
    customerName: "Maison Béranger",
    customerEmail: "contact@maison-beranger.fr",
    amountDueCents: 5900,
    recoveredAmountCents: 0,
    currency: "EUR",
    declineCode: "insufficient_funds",
    declineCategory: "soft_funds",
    status: "recovering",
    isVip: false,
    emailsSent: 1,
    nextActionLabel: "Tentative Stripe programmée le 28/12",
    createdAtIso: "2026-12-19T11:40:00Z",
  },
  {
    id: "case-demo-5",
    stripeInvoiceId: "in_1Qx71QLm8a142",
    customerName: "PixelForge Agency",
    customerEmail: "ops@pixelforge.co",
    amountDueCents: 19900,
    recoveredAmountCents: 19900,
    currency: "EUR",
    declineCode: "expired_card",
    declineCategory: "expired_card",
    status: "recovered",
    isVip: true,
    emailsSent: 2,
    nextActionLabel: "Récupéré après relance J+2",
    createdAtIso: "2026-12-12T08:30:00Z",
  },
  {
    id: "case-demo-6",
    stripeInvoiceId: "in_1Qx62BLm8a119",
    customerName: "VeloCity Logistics",
    customerEmail: "ap@velocity-log.fr",
    amountDueCents: 4900,
    recoveredAmountCents: 4900,
    currency: "EUR",
    declineCode: "insufficient_funds",
    declineCategory: "soft_funds",
    status: "recovered",
    isVip: false,
    emailsSent: 1,
    nextActionLabel: "Récupéré automatiquement",
    createdAtIso: "2026-12-09T18:10:00Z",
  },
];
