import crypto from "node:crypto";

function deriveAesKey(explicitSecret?: string): Buffer {
  const secret = explicitSecret ?? process.env.CARD_UPDATE_TOKEN_SECRET;
  if (secret && secret.length >= 32) {
    return crypto.createHash("sha256").update(secret, "utf8").digest();
  }
  if (process.env.VITEST === "true" || process.env.NODE_ENV === "test") {
    return crypto
      .createHash("sha256")
      .update("payrescue-vitest-only-secret-key-32chars-minimum", "utf8")
      .digest();
  }
  throw new Error(
    "CARD_UPDATE_TOKEN_SECRET must be configured with at least 32 characters."
  );
}

/**
 * Encrypts a sensitive string (e.g. Stripe OAuth token) using AES-256-GCM.
 * Output format: base64url(iv).base64url(authTag).base64url(ciphertext)
 */
export function encryptSecret(plaintext: string, explicitSecret?: string): string {
  const key = deriveAesKey(explicitSecret);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${authTag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

/**
 * Decrypts a payload produced by `encryptSecret`.
 */
export function decryptSecret(payload: string, explicitSecret?: string): string {
  const parts = payload.split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid encrypted secret format.");
  }
  const [ivB64, tagB64, dataB64] = parts;
  if (!ivB64 || !tagB64 || !dataB64) {
    throw new Error("Malformed encrypted secret components.");
  }

  const key = deriveAesKey(explicitSecret);
  const iv = Buffer.from(ivB64, "base64url");
  const authTag = Buffer.from(tagB64, "base64url");
  const ciphertext = Buffer.from(dataB64, "base64url");

  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}
