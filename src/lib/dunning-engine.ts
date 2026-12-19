export type DeclineCategory = "soft_funds" | "expired_card" | "hard_decline";

export type DunningActionType = "email" | "stripe_retry" | "vip_alert";

export interface PlannedDunningAction {
  readonly actionType: DunningActionType;
  readonly stepIndex: number;
  readonly scheduledFor: Date;
  readonly description: string;
}

const SOFT_FUNDS_CODES = new Set<string>([
  "insufficient_funds",
  "withdrawal_count_limit_exceeded",
  "card_velocity_exceeded",
  "try_again_later",
  "processing_error",
]);

const EXPIRED_CARD_CODES = new Set<string>([
  "expired_card",
  "invalid_expiry_month",
  "invalid_expiry_year",
  "card_not_supported",
]);

/**
 * Classifies a Stripe decline_code into one of three actionable recovery strategies.
 */
export function classifyDeclineCode(rawCode: string | null | undefined): DeclineCategory {
  const code = (rawCode ?? "").trim().toLowerCase();
  if (SOFT_FUNDS_CODES.has(code)) {
    return "soft_funds";
  }
  if (EXPIRED_CARD_CODES.has(code)) {
    return "expired_card";
  }
  return "hard_decline";
}

function addHours(base: Date, hours: number): Date {
  return new Date(base.getTime() + hours * 60 * 60 * 1000);
}

/**
 * Finds the next common EU/US payday anchor (1st, 5th, 15th, or 28th of month)
 * at least 48 hours after `from` so retries align with salary/cashflow inflows.
 */
export function nextPaydayAnchor(from: Date): Date {
  const minTime = addHours(from, 48).getTime();
  const anchors = [1, 5, 15, 28];

  for (let monthOffset = 0; monthOffset <= 2; monthOffset += 1) {
    const year = from.getUTCFullYear();
    const month = from.getUTCMonth() + monthOffset;
    for (const day of anchors) {
      const candidate = new Date(Date.UTC(year, month, day, 9, 0, 0));
      if (candidate.getTime() >= minTime) {
        return candidate;
      }
    }
  }

  return addHours(from, 72);
}

/**
 * Builds the exact sequence of automated actions for a failed Stripe invoice.
 */
export function buildDunningSchedule(params: {
  category: DeclineCategory;
  occurredAt: Date;
  isVip: boolean;
}): PlannedDunningAction[] {
  const { category, occurredAt, isVip } = params;
  const actions: PlannedDunningAction[] = [];

  if (isVip) {
    actions.push({
      actionType: "vip_alert",
      stepIndex: 0,
      scheduledFor: occurredAt,
      description: "Alerte instantanée Slack/Discord (compte VIP)",
    });
  }

  switch (category) {
    case "soft_funds": {
      const payday = nextPaydayAnchor(occurredAt);
      actions.push(
        {
          actionType: "email",
          stepIndex: 1,
          scheduledFor: addHours(occurredAt, 2),
          description: "Email doux J+0 (préavis sans couper l'accès)",
        },
        {
          actionType: "stripe_retry",
          stepIndex: 2,
          scheduledFor: payday,
          description: "Nouvelle tentative Stripe calée sur la prochaine date de paie",
        },
        {
          actionType: "email",
          stepIndex: 3,
          scheduledFor: addHours(payday, 24),
          description: "Relance avec lien 1-clic de changement de carte",
        },
        {
          actionType: "stripe_retry",
          stepIndex: 4,
          scheduledFor: addHours(payday, 96),
          description: "Tentative finale avant fin de période de grâce",
        }
      );
      return actions;
    }

    case "expired_card": {
      actions.push(
        {
          actionType: "email",
          stepIndex: 1,
          scheduledFor: addHours(occurredAt, 1),
          description: "Email immédiat H+1 avec lien 1-clic sans mot de passe",
        },
        {
          actionType: "email",
          stepIndex: 2,
          scheduledFor: addHours(occurredAt, 48),
          description: "Relance J+2 (rappel expiration carte)",
        },
        {
          actionType: "email",
          stepIndex: 3,
          scheduledFor: addHours(occurredAt, 120),
          description: "Relance J+5 avant suspension",
        },
        {
          actionType: "email",
          stepIndex: 4,
          scheduledFor: addHours(occurredAt, 216),
          description: "Dernier avis J+9",
        }
      );
      return actions;
    }

    case "hard_decline": {
      actions.push(
        {
          actionType: "email",
          stepIndex: 1,
          scheduledFor: addHours(occurredAt, 1),
          description: "Email H+1 expliquant le refus bancaire + lien 1-clic autre carte",
        },
        {
          actionType: "email",
          stepIndex: 2,
          scheduledFor: addHours(occurredAt, 72),
          description: "Relance J+3 (vérification banque ou changement de carte)",
        },
        {
          actionType: "email",
          stepIndex: 3,
          scheduledFor: addHours(occurredAt, 168),
          description: "Dernier rappel J+7",
        }
      );
      return actions;
    }

    default: {
      const _exhaustive: never = category;
      return _exhaustive;
    }
  }
}

export function getDeclineCategoryLabel(category: DeclineCategory): {
  label: string;
  strategySummary: string;
} {
  switch (category) {
    case "soft_funds":
      return {
        label: "Fonds insuffisants",
        strategySummary: "Relance douce + tentative calée sur date de paie",
      };
    case "expired_card":
      return {
        label: "Carte expirée",
        strategySummary: "Lien 1-clic sans login envoyé sous 1 heure",
      };
    case "hard_decline":
      return {
        label: "Refus bancaire",
        strategySummary: "Explication claire + ajout d'une nouvelle carte",
      };
    default: {
      const _exhaustive: never = category;
      return _exhaustive;
    }
  }
}
