import { describe, it, expect } from "vitest";
import { calculateRoiEstimate, formatMoney, sumMoney } from "../money";
import {
  buildDunningSchedule,
  classifyDeclineCode,
  nextPaydayAnchor,
} from "../dunning-engine";
import {
  signCardUpdateToken,
  verifyCardUpdateToken,
  signOAuthState,
  verifyOAuthState,
  timingSafeStringEqual,
} from "../card-token";
import { encryptSecret, decryptSecret } from "../crypto-secrets";
import { renderDunningEmail } from "../mailer";
import { isAllowedVipWebhookUrl } from "../alerts";
import { checkRateLimit } from "../rate-limit";

describe("money utilities (integer minor units)", () => {
  it("sums amounts of identical currency accurately", () => {
    const result = sumMoney(
      [
        { amountCents: 2999, currency: "EUR" },
        { amountCents: 5900, currency: "EUR" },
        { amountCents: 101, currency: "EUR" },
      ],
      "EUR"
    );
    expect(result.amountCents).toBe(9000);
    expect(result.currency).toBe("EUR");
  });

  it("throws when mixing currencies without explicit FX", () => {
    expect(() =>
      sumMoney(
        [
          { amountCents: 1000, currency: "EUR" },
          { amountCents: 1000, currency: "USD" },
        ],
        "EUR"
      )
    ).toThrow(/Currency mismatch/);
  });

  it("calculates ROI conservatively in integer cents with live FX conversion", () => {
    const roiEur = calculateRoiEstimate(20_000, "EUR", 1);
    expect(roiEur.estimatedMonthlyFailedCents).toBe(80_000);
    expect(roiEur.estimatedMonthlyRecoveredCents).toBe(44_000);
    expect(roiEur.recommendedPlanName).toBe("Growth");
    expect(roiEur.recommendedPlanPriceCents).toBe(5900);
    expect(roiEur.netMonthlyGainCents).toBe(38_100);

    // USD conversion at 1 EUR = 1.10 USD -> Growth plan 59 EUR = 64.90 USD (6490 cents)
    const roiUsd = calculateRoiEstimate(20_000, "USD", 1.1);
    expect(roiUsd.currency).toBe("USD");
    expect(roiUsd.recommendedPlanPriceCents).toBe(6490);
    expect(roiUsd.netMonthlyGainCents).toBe(44_000 - 6490);
  });

  it("formats cents cleanly", () => {
    expect(formatMoney(5900, "EUR", "fr-FR")).toContain("59");
  });
});

describe("dunning engine", () => {
  it("classifies Stripe decline codes into exact strategies", () => {
    expect(classifyDeclineCode("insufficient_funds")).toBe("soft_funds");
    expect(classifyDeclineCode("expired_card")).toBe("expired_card");
    expect(classifyDeclineCode("do_not_honor")).toBe("hard_decline");
    expect(classifyDeclineCode(null)).toBe("hard_decline");
  });

  it("aligns payday anchor at least 48h in the future", () => {
    const base = new Date("2026-12-12T10:00:00Z");
    const payday = nextPaydayAnchor(base);
    expect(payday.toISOString()).toBe("2026-12-15T09:00:00.000Z");
  });

  it("adds VIP alert at step 0 for high-value invoices", () => {
    const schedule = buildDunningSchedule({
      category: "expired_card",
      occurredAt: new Date("2026-12-19T12:00:00Z"),
      isVip: true,
    });
    expect(schedule[0]?.actionType).toBe("vip_alert");
    expect(schedule[1]?.actionType).toBe("email");
  });
});

describe("1-click card update tokens", () => {
  it("signs and verifies a valid token", () => {
    const token = signCardUpdateToken({
      caseId: "case_1",
      orgId: "org_1",
      stripeCustomerId: "cus_123",
      stripeInvoiceId: "in_456",
    });
    const decoded = verifyCardUpdateToken(token);
    expect(decoded?.stripeInvoiceId).toBe("in_456");
  });

  it("rejects tampered tokens", () => {
    const token = signCardUpdateToken({
      caseId: "case_1",
      orgId: "org_1",
      stripeCustomerId: "cus_123",
      stripeInvoiceId: "in_456",
    });
    expect(verifyCardUpdateToken(`${token}tampered`)).toBeNull();
  });
});

describe("AES-256-GCM secret encryption", () => {
  it("encrypts and decrypts OAuth tokens losslessly", () => {
    const raw = "sk_live_fake_oauth_access_token_123456";
    const encrypted = encryptSecret(raw);
    expect(encrypted).not.toContain(raw);
    expect(decryptSecret(encrypted)).toBe(raw);
  });
});

describe("localized dunning email rendering", () => {
  it("renders French and English copy with 1-click URL", () => {
    const fr = renderDunningEmail({
      to: "client@acme.fr",
      customerName: "Claire",
      orgName: "Acme",
      amountDueCents: 5900,
      currency: "EUR",
      category: "expired_card",
      stepIndex: 1,
      locale: "fr",
      cardUpdateUrl: "https://payrescue.io/update-card/abc",
    });
    expect(fr.subject).toContain("expirée");
    expect(fr.html).toContain("https://payrescue.io/update-card/abc");

    const en = renderDunningEmail({
      to: "client@acme.com",
      customerName: "Alex",
      orgName: "Acme",
      amountDueCents: 9900,
      currency: "USD",
      category: "soft_funds",
      stepIndex: 1,
      locale: "en",
      cardUpdateUrl: "https://payrescue.io/update-card/xyz",
    });
    expect(en.subject).toContain("Quick heads-up");
    expect(en.text).toContain("https://payrescue.io/update-card/xyz");
  });

  it("escapes HTML injection payloads in customerName and orgName", () => {
    const rendered = renderDunningEmail({
      to: "victim@acme.fr",
      customerName: '<script>alert(1)</script>',
      orgName: '<a href="https://evil.test">Bank</a>',
      amountDueCents: 5900,
      currency: "EUR",
      category: "hard_decline",
      stepIndex: 1,
      locale: "fr",
      cardUpdateUrl: "https://payrescue.io/update-card/abc",
    });
    expect(rendered.html).not.toContain("<script>");
    expect(rendered.html).not.toContain('<a href="https://evil.test">');
    expect(rendered.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });
});

describe("security controls (OAuth state, SSRF allowlist, timing-safe eq)", () => {
  it("signs and verifies OAuth state and rejects tampering", () => {
    const state = signOAuthState({ orgId: "org_123", userId: "usr_456" });
    const parsed = verifyOAuthState(state);
    expect(parsed?.orgId).toBe("org_123");
    expect(parsed?.userId).toBe("usr_456");
    expect(verifyOAuthState(`${state}x`)).toBeNull();
  });

  it("blocks SSRF URLs and allows only Slack/Discord HTTPS webhooks", () => {
    expect(
      isAllowedVipWebhookUrl("https://hooks.slack.com/services/T00/B00/XXXX")
    ).toBe(true);
    expect(
      isAllowedVipWebhookUrl("https://discord.com/api/webhooks/123456/abcdef")
    ).toBe(true);
    expect(isAllowedVipWebhookUrl("https://169.254.169.254/latest/meta-data")).toBe(
      false
    );
    expect(isAllowedVipWebhookUrl("https://evil.com/api/webhooks/123")).toBe(false);
    expect(isAllowedVipWebhookUrl("http://hooks.slack.com/services/T00/B00/X")).toBe(
      false
    );
  });

  it("compares secrets in constant time", () => {
    expect(timingSafeStringEqual("Bearer abc123", "Bearer abc123")).toBe(true);
    expect(timingSafeStringEqual("Bearer abc123", "Bearer abc124")).toBe(false);
    expect(timingSafeStringEqual("short", "much-longer")).toBe(false);
  });

  it("enforces fixed-window rate limits accurately", () => {
    const t0 = 1_700_000_000_000;
    const key = "test:ip-1";
    expect(checkRateLimit({ key, limit: 2, windowMs: 60_000, nowMs: t0 }).allowed).toBe(true);
    expect(checkRateLimit({ key, limit: 2, windowMs: 60_000, nowMs: t0 + 100 }).allowed).toBe(
      true
    );
    expect(checkRateLimit({ key, limit: 2, windowMs: 60_000, nowMs: t0 + 200 }).allowed).toBe(
      false
    );
    expect(
      checkRateLimit({ key, limit: 2, windowMs: 60_000, nowMs: t0 + 61_000 }).allowed
    ).toBe(true);
  });
});
