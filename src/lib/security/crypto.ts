import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** Constant-time comparison of two strings (false on length mismatch). */
export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function hmacSha256Hex(secret: string, message: string): string {
  return createHmac("sha256", secret).update(message).digest("hex");
}

// ── Patient booking access tokens ────────────────────────────────────────────
/** 32 random bytes, base64url. Given to the patient once; only its hash is stored. */
export function generateAccessToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashAccessToken(token: string, pepper: string): string {
  return createHash("sha256").update(`${pepper}:${token}`).digest("hex");
}

export function verifyAccessToken(token: string, storedHash: string, pepper: string): boolean {
  return safeEqual(hashAccessToken(token, pepper), storedHash);
}

// ── Booking references ───────────────────────────────────────────────────────
/** No 0/O/1/I/L to avoid misreading over the phone. */
const REF_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** e.g. CORE-7KQ2-9M */
export function generateBookingRef(): string {
  const bytes = randomBytes(6);
  const chars = [...bytes].map((b) => REF_ALPHABET[b % REF_ALPHABET.length]);
  return `CORE-${chars.slice(0, 4).join("")}-${chars.slice(4).join("")}`;
}

export const BOOKING_REF_PATTERN = /^CORE-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{2}$/;

// ── Notes encryption (AES-256-GCM) ───────────────────────────────────────────
const IV_BYTES = 12;
const TAG_BYTES = 16;

/** Output layout: iv (12) | auth tag (16) | ciphertext. */
export function encryptNotes(plaintext: string, base64Key: string): Buffer {
  const key = Buffer.from(base64Key, "base64");
  if (key.length !== 32) throw new Error("Notes key must be 32 bytes.");
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]);
}

export function decryptNotes(payload: Buffer, base64Key: string): string {
  const key = Buffer.from(base64Key, "base64");
  const iv = payload.subarray(0, IV_BYTES);
  const tag = payload.subarray(IV_BYTES, IV_BYTES + TAG_BYTES);
  const ciphertext = payload.subarray(IV_BYTES + TAG_BYTES);
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}
