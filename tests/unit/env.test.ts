import { describe, expect, it } from "vitest";

import { parseServerEnv } from "@/lib/config/env-schema";

const strongSecrets = {
  CRON_SECRET: "cron-secret-0123456789",
  BOOKING_TOKEN_PEPPER: "p".repeat(40),
  NOTES_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString("base64"),
  TURNSTILE_SECRET_KEY: "turnstile-secret",
  NEXT_PUBLIC_SITE_URL: "https://staging.example.invalid",
  DATABASE_URL: "postgres://u:p@db.example.invalid:6543/postgres",
};

describe("environment schema", () => {
  it("accepts an empty development environment with safe defaults", () => {
    const env = parseServerEnv({});
    expect(env.APP_ENV).toBe("development");
    expect(env.DATABASE_URL).toBe("pglite://.data/pglite");
    expect(env.paymentsConfigured).toBe(false);
    expect(env.paymentMode).toBe("test");
    expect(env.ONLINE_CONSULTATION_DELIVERY_METHOD).toBe("UNCONFIGURED");
  });

  it("rejects live Razorpay keys — no production payment is possible", () => {
    expect(() =>
      parseServerEnv({ RAZORPAY_KEY_ID: "rzp_live_abc", RAZORPAY_KEY_SECRET: "s", NEXT_PUBLIC_RAZORPAY_KEY_ID: "rzp_live_abc" }),
    ).toThrow(/TEST keys/);
  });

  it("accepts Razorpay test keys when the public key id matches", () => {
    const env = parseServerEnv({ RAZORPAY_KEY_ID: "rzp_test_abc", RAZORPAY_KEY_SECRET: "secret", NEXT_PUBLIC_RAZORPAY_KEY_ID: "rzp_test_abc" });
    expect(env.paymentsConfigured).toBe(true);
  });

  it("rejects a mismatched public key id", () => {
    expect(() => parseServerEnv({ RAZORPAY_KEY_ID: "rzp_test_abc", RAZORPAY_KEY_SECRET: "s", NEXT_PUBLIC_RAZORPAY_KEY_ID: "rzp_test_xyz" })).toThrow();
  });

  it("requires explicit secrets and a postgres URL outside development", () => {
    expect(() => parseServerEnv({ APP_ENV: "staging" })).toThrow(/CRON_SECRET|DATABASE_URL/);
    expect(() => parseServerEnv({ APP_ENV: "staging", ...strongSecrets, DATABASE_URL: "pglite://memory" })).toThrow(/postgres/);
    expect(parseServerEnv({ APP_ENV: "staging", ...strongSecrets }).APP_ENV).toBe("staging");
  });

  it("forbids the development admin login outside development", () => {
    expect(() =>
      parseServerEnv({ APP_ENV: "production", ...strongSecrets, ADMIN_DEV_PASSWORD: "a-long-password", ADMIN_SESSION_SECRET: "x".repeat(40) }),
    ).toThrow(/Development-only admin login/);
  });

  it("only accepts UNCONFIGURED as the online consultation delivery method", () => {
    expect(() => parseServerEnv({ ONLINE_CONSULTATION_DELIVERY_METHOD: "ZOOM" })).toThrow();
  });
});
