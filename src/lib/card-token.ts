import crypto from "node:crypto";

export interface CardUpdateTokenPayload {
  readonly caseId: string;
  readonly orgId: string;
  readonly stripeCustomerId: string;
  readonly stripeInvoiceId: string;
  readonly exp: number; // Unix timestamp (seconds)
}

function getSecret(explicitSecret?: string): string {
  const secret = explicitSecret ?? process.env.CARD_UPDATE_TOKEN_SECRET;
  if (!secret || secret.length < 16) {
    return "payrescue-dev-fallback-secret-change-in-prod";
  }
  return secret;
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, "utf8").toString("base64url");
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

export function signCardUpdateToken(
  payload: Omit<CardUpdateTokenPayload, "exp">,
  ttlSeconds = 60 * 60 * 24 * 7,
  explicitSecret?: string
): string {
  const fullPayload: CardUpdateTokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = base64UrlEncode(JSON.stringify(fullPayload));
  const signature = crypto
    .createHmac("sha256", getSecret(explicitSecret))
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${signature}`;
}

export function verifyCardUpdateToken(
  token: string,
  explicitSecret?: string
): CardUpdateTokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSecret(explicitSecret))
    .update(encoded)
    .digest("base64url");

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(base64UrlDecode(encoded)) as Partial<CardUpdateTokenPayload>;
    if (
      typeof parsed.caseId !== "string" ||
      typeof parsed.orgId !== "string" ||
      typeof parsed.stripeCustomerId !== "string" ||
      typeof parsed.stripeInvoiceId !== "string" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed as CardUpdateTokenPayload;
  } catch {
    return null;
  }
}
