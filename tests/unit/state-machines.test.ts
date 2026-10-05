import { describe, expect, it } from "vitest";

import { BOOKING_TRANSITIONS, assertTransition, canTransition } from "@/lib/booking/state-machine";
import { BOOKING_STATUSES, PAYMENT_STATUSES } from "@/lib/domain/states";
import { canAdvancePayment, effectivePaymentStatus, mapGatewayPaymentStatus } from "@/lib/payments/status";

describe("canonical vocabularies", () => {
  it("match docs/BOOKING_PAYMENT_ARCHITECTURE.md exactly", () => {
    expect([...BOOKING_STATUSES]).toEqual(["RESERVED", "CONFIRMED", "ASSIGNED", "COMPLETED", "EXPIRED", "CANCELLED", "NO_SHOW", "NEEDS_REVIEW"]);
    expect([...PAYMENT_STATUSES]).toEqual(["CREATED", "PENDING", "SUCCESS", "FAILED", "REFUNDED", "PARTIALLY_REFUNDED"]);
  });
});

describe("booking state machine (§2.2)", () => {
  const legal: [string, string, "system" | "staff"][] = [
    ["RESERVED", "CONFIRMED", "system"],
    ["RESERVED", "EXPIRED", "system"],
    ["RESERVED", "NEEDS_REVIEW", "system"],
    ["EXPIRED", "CONFIRMED", "system"],
    ["EXPIRED", "NEEDS_REVIEW", "system"],
    ["CONFIRMED", "ASSIGNED", "staff"],
    ["ASSIGNED", "CONFIRMED", "staff"],
    ["ASSIGNED", "COMPLETED", "staff"],
    ["ASSIGNED", "NO_SHOW", "staff"],
    ["CONFIRMED", "CANCELLED", "staff"],
    ["ASSIGNED", "CANCELLED", "staff"],
    ["NEEDS_REVIEW", "CONFIRMED", "staff"],
    ["NEEDS_REVIEW", "CANCELLED", "staff"],
  ];

  it("has exactly the documented transitions", () => {
    expect(BOOKING_TRANSITIONS.map((t) => [t.from, t.to, t.actors[0]])).toEqual(legal);
  });

  it("rejects every other transition (T-27)", () => {
    for (const from of BOOKING_STATUSES) {
      for (const to of BOOKING_STATUSES) {
        for (const actor of ["system", "staff", "patient"] as const) {
          const expected = legal.some(([f, t, a]) => f === from && t === to && a === actor);
          expect(canTransition(from, to, actor), `${from}→${to} by ${actor}`).toBe(expected);
        }
      }
    }
  });

  it("patients can never change booking state directly", () => {
    expect(() => assertTransition("RESERVED", "CONFIRMED", "patient")).toThrow(/Illegal/);
  });

  it("terminal states have no exits", () => {
    for (const terminal of ["COMPLETED", "CANCELLED", "NO_SHOW"] as const) {
      expect(BOOKING_TRANSITIONS.some((t) => t.from === terminal)).toBe(false);
    }
  });
});

describe("payment status (§3)", () => {
  it("is monotonic and never moves backwards", () => {
    expect(canAdvancePayment("CREATED", "PENDING")).toBe(true);
    expect(canAdvancePayment("PENDING", "SUCCESS")).toBe(true);
    expect(canAdvancePayment("SUCCESS", "PENDING")).toBe(false);
    expect(canAdvancePayment("SUCCESS", "FAILED")).toBe(false); // out-of-order failed after captured (T-9)
    expect(canAdvancePayment("FAILED", "SUCCESS")).toBe(false); // same payment id cannot flip
    expect(canAdvancePayment("SUCCESS", "REFUNDED")).toBe(true);
    expect(canAdvancePayment("PENDING", "REFUNDED")).toBe(false);
  });

  it("maps only 'captured' to SUCCESS", () => {
    expect(mapGatewayPaymentStatus("captured")).toBe("SUCCESS");
    expect(mapGatewayPaymentStatus("authorized")).toBe("PENDING");
    expect(mapGatewayPaymentStatus("failed")).toBe("FAILED");
  });

  it("derives the effective booking payment status", () => {
    const t = (s: string) => new Date(s);
    expect(effectivePaymentStatus([], false)).toBeNull();
    expect(effectivePaymentStatus([], true)).toBe("CREATED");
    expect(
      effectivePaymentStatus(
        [
          { status: "FAILED", updatedAt: t("2030-01-01T10:00Z") },
          { status: "SUCCESS", updatedAt: t("2030-01-01T09:00Z") },
        ],
        true,
      ),
    ).toBe("SUCCESS");
  });
});
