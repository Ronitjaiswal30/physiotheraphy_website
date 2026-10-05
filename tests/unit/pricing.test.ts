import { describe, expect, it } from "vitest";

import { isServiceChargeable, publicPrices, quote } from "@/lib/pricing/engine";
import { formatPaise } from "@/lib/pricing/format";
import { OFFER_SEED, PRICING_RULE_SEED } from "@/lib/pricing/seed-data";
import type { OfferRecord, PricingRuleRecord } from "@/lib/pricing/types";

const at = new Date("2030-01-07T05:00:00Z");

describe("pricing seed (BUSINESS_RULES.md)", () => {
  it("encodes exactly the confirmed prices", () => {
    const p1 = PRICING_RULE_SEED.find((r) => r.id === "P-1");
    const p2 = PRICING_RULE_SEED.find((r) => r.id === "P-2");
    expect(p1).toMatchObject({ serviceType: "ONLINE", kind: "BASE", amountPaise: 25_000, status: "CONFIRMED", testModeChargeable: true });
    expect(p2).toMatchObject({ serviceType: "HOME", kind: "DISPLAY_FROM", amountPaise: 74_900, status: "CONFIRMED" });
  });

  it("does not invent a home price matrix", () => {
    const p2a = PRICING_RULE_SEED.find((r) => r.id === "P-2a");
    expect(p2a).toMatchObject({ status: "DRAFT", amountPaise: null });
  });

  it("keeps every offer DRAFT", () => {
    expect(OFFER_SEED.map((o) => [o.id, o.status])).toEqual([
      ["O-1", "DRAFT"],
      ["O-2", "DRAFT"],
      ["O-3", "DRAFT"],
    ]);
    expect(OFFER_SEED.find((o) => o.id === "O-3")?.eligibility).toBeNull(); // no invented age threshold
  });
});

describe("quote()", () => {
  it("charges ₹250 for an online consultation in TEST mode", () => {
    const q = quote(PRICING_RULE_SEED, OFFER_SEED, { serviceType: "ONLINE", facts: {}, at, mode: "test" });
    expect(q).toMatchObject({ chargeable: true, finalAmountPaise: 25_000, discountPaise: 0, ruleVersion: "P-1@v1" });
  });

  it("does not charge the CONFIRMED online price in LIVE mode until it is ACTIVE", () => {
    const q = quote(PRICING_RULE_SEED, OFFER_SEED, { serviceType: "ONLINE", facts: {}, at, mode: "live" });
    expect(q.chargeable).toBe(false);
  });

  it("never charges home physiotherapy: ₹749 is a display-only starting price", () => {
    for (const mode of ["test", "live"] as const) {
      expect(quote(PRICING_RULE_SEED, OFFER_SEED, { serviceType: "HOME", facts: { domain: "orthopedic" }, at, mode }).chargeable).toBe(false);
      expect(isServiceChargeable(PRICING_RULE_SEED, "HOME", mode)).toBe(false);
    }
  });

  it("ignores DRAFT offers even when eligibility facts are provided", () => {
    const q = quote(PRICING_RULE_SEED, OFFER_SEED, { serviceType: "ONLINE", facts: {}, at, mode: "test", eligibilityFacts: { age: 80 } });
    expect(q).toMatchObject({ chargeable: true, discountPaise: 0 });
  });

  it("applies an ACTIVE, eligible offer and at most one offer per stacking group", () => {
    const active = (o: Partial<OfferRecord>): OfferRecord => ({
      ...OFFER_SEED[2],
      status: "ACTIVE",
      appliesToServices: ["ONLINE"],
      eligibility: { minAge: 60 },
      stackingGroup: "senior",
      validFrom: new Date("2029-01-01"),
      ...o,
    });
    const offers = [active({ id: "X-1", percent: 30 }), active({ id: "X-2", percent: 10 })];
    const q = quote(PRICING_RULE_SEED, offers, { serviceType: "ONLINE", facts: {}, at, mode: "test", eligibilityFacts: { age: 70 } });
    expect(q).toMatchObject({ chargeable: true, pricePaise: 25_000, discountPaise: 7_500, finalAmountPaise: 17_500 });
    if (q.chargeable) expect(q.ruleVersion).toBe("P-1@v1+X-1@v1");

    const ineligible = quote(PRICING_RULE_SEED, offers, { serviceType: "ONLINE", facts: {}, at, mode: "test", eligibilityFacts: { age: 40 } });
    expect(ineligible).toMatchObject({ discountPaise: 0 });
  });

  it("prefers the most specific matching base rule (future home matrix)", () => {
    const matrix: PricingRuleRecord[] = [
      { ...PRICING_RULE_SEED[2], id: "H-generic", status: "ACTIVE", amountPaise: 100_000, dimensions: {} },
      { ...PRICING_RULE_SEED[2], id: "H-neuro", status: "ACTIVE", amountPaise: 120_000, dimensions: { domain: "neurological" } },
    ];
    expect(quote(matrix, [], { serviceType: "HOME", facts: { domain: "neurological" }, at, mode: "live" })).toMatchObject({ finalAmountPaise: 120_000 });
    expect(quote(matrix, [], { serviceType: "HOME", facts: { domain: "orthopedic" }, at, mode: "live" })).toMatchObject({ finalAmountPaise: 100_000 });
  });
});

describe("publicPrices()", () => {
  it("shows ₹250 exactly and home as 'from ₹749'", () => {
    const prices = publicPrices(PRICING_RULE_SEED);
    expect(prices).toEqual([
      { serviceType: "HOME", display: "from", amountPaise: 74_900 },
      { serviceType: "ONLINE", display: "exact", amountPaise: 25_000 },
    ]);
  });

  it("formats integer paise in rupees", () => {
    expect(formatPaise(25_000)).toBe("₹250");
    expect(formatPaise(74_900)).toBe("₹749");
    expect(() => formatPaise(1.5)).toThrow();
  });
});
