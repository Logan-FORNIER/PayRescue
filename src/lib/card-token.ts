import crypto from "node:crypto";

export interface CardUpdateTokenPayload {
  readonly caseId: string;
  readonly orgId: string;
  readonly stripeCustomerId: string;
  readonly stripeInvoiceId: string;
  readonly exp: number; // Unix timestamp (seconds)
}

export interface OAuthStatePayload {
  readonly orgId: string;
  readonly userId: string;
  readonly exp: number;
}

function getSecret(explicitSecret?: string): string {
  const secret = explicitSecret ?? process.env.CARD_UPDATE_TOKEN_SECRET;
  if (secret && secret.length >= 32) {
    return secret;
  }
  if (process.env.VITEST === "true" || process.env.NODE_ENV === "test") {
    return "payrescue-vitest-only-secret-key-32chars-minimum";
  }
  throw new Error(
    "CARD_UPDATE_TOKEN_SECRET must be configured with at least 32 characters."
  );
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, "utf8").toString("base64url");
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

function signEncoded(encoded: string, explicitSecret?: string): string {
  return crypto
    .createHmac("sha256", getSecret(explicitSecret))
    .update(encoded)
    .digest("base64url");
}

function verifySignedToken(token: string, explicitSecret?: string): string | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = signEncoded(encoded, explicitSecret);
  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  return base64UrlDecode(encoded);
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
  const signature = signEncoded(encoded, explicitSecret);
  return `${encoded}.${signature}`;
}

export function verifyCardUpdateToken(
  token: string,
  explicitSecret?: string
): CardUpdateTokenPayload | null {
  try {
    const raw = verifySignedToken(token, explicitSecret);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CardUpdateTokenPayload>;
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

export function signOAuthState(
  payload: Omit<OAuthStatePayload, "exp">,
  ttlSeconds = 60 * 10,
  explicitSecret?: string
): string {
  const fullPayload: OAuthStatePayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = base64UrlEncode(JSON.stringify(fullPayload));
  const signature = signEncoded(encoded, explicitSecret);
  return `${encoded}.${signature}`;
}

export function verifyOAuthState(
  state: string,
  explicitSecret?: string
): OAuthStatePayload | null {
  try {
    const raw = verifySignedToken(state, explicitSecret);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OAuthStatePayload>;
    if (
      typeof parsed.orgId !== "string" ||
      typeof parsed.userId !== "string" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed as OAuthStatePayload;
  } catch {
    return null;
  }
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
