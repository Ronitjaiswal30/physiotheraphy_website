import { createHmac } from "node:crypto";

import { describe, expect, it } from "vitest";

import { deriveAccessToken } from "@/lib/booking/holds";
import { normalizeIndianPhone } from "@/lib/booking/validation";
import { verifyCheckoutSignature, verifyWebhookSignature } from "@/lib/payments/signature";
import {
  BOOKING_REF_PATTERN,
  decryptNotes,
  encryptNotes,
  generateBookingRef,
  hashAccessToken,
  verifyAccessToken,
} from "@/lib/security/crypto";

describe("Razorpay signatures", () => {
  const secret = "test_secret";
  it("verifies the checkout signature HMAC(order_id|payment_id)", () => {
    const signature = createHmac("sha256", secret).update("order_1|pay_1").digest("hex");
    expect(verifyCheckoutSignature({ orderId: "order_1", paymentId: "pay_1", signature, keySecret: secret })).toBe(true);
    expect(verifyCheckoutSignature({ orderId: "order_1", paymentId: "pay_2", signature, keySecret: secret })).toBe(false);
    expect(verifyCheckoutSignature({ orderId: "order_1", paymentId: "pay_1", signature, keySecret: "other" })).toBe(false);
  });

  it("verifies webhook signatures over the raw body", () => {
    const body = '{"event":"payment.captured"}';
    const signature = createHmac("sha256", secret).update(body).digest("hex");
    expect(verifyWebhookSignature({ rawBody: body, signature, webhookSecret: secret })).toBe(true);
    expect(verifyWebhookSignature({ rawBody: `${body} `, signature, webhookSecret: secret })).toBe(false);
  });
});

describe("booking access tokens and references", () => {
  it("stores only a peppered hash and verifies in constant time", () => {
    const token = deriveAccessToken("6f1c1d2e-0000-4000-8000-000000000000", "pepper".repeat(6));
    const hash = hashAccessToken(token, "pepper".repeat(6));
    expect(hash).not.toContain(token);
    expect(verifyAccessToken(token, hash, "pepper".repeat(6))).toBe(true);
    expect(verifyAccessToken(`${token}x`, hash, "pepper".repeat(6))).toBe(false);
    expect(verifyAccessToken(token, hash, "other-pepper")).toBe(false);
  });

  it("derives the same token for the same idempotency key", () => {
    expect(deriveAccessToken("k", "p".repeat(32))).toBe(deriveAccessToken("k", "p".repeat(32)));
    expect(deriveAccessToken("k", "p".repeat(32))).not.toBe(deriveAccessToken("k2", "p".repeat(32)));
  });

  it("generates unambiguous booking references", () => {
    for (let i = 0; i < 200; i++) expect(generateBookingRef()).toMatch(BOOKING_REF_PATTERN);
  });
});

describe("notes encryption", () => {
  const key = Buffer.alloc(32, 9).toString("base64");
  it("round-trips and detects tampering", () => {
    const sealed = encryptNotes("Knee pain after surgery", key);
    expect(sealed.toString("utf8")).not.toContain("Knee");
    expect(decryptNotes(sealed, key)).toBe("Knee pain after surgery");
    sealed[sealed.length - 1] ^= 1;
    expect(() => decryptNotes(sealed, key)).toThrow();
  });
});

describe("phone normalisation", () => {
  it("normalises Indian mobiles to E.164", () => {
    expect(normalizeIndianPhone("98765 43210")).toBe("+919876543210");
    expect(normalizeIndianPhone("+91-98765-43210")).toBe("+919876543210");
    expect(normalizeIndianPhone("098765 43210")).toBe("+919876543210");
    expect(normalizeIndianPhone("12345")).toBeNull();
    expect(normalizeIndianPhone("5876543210")).toBeNull();
  });
});
