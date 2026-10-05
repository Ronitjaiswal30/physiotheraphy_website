/**
 * Payment status rules — docs/BOOKING_PAYMENT_ARCHITECTURE.md §3.
 * Status is monotonic for a given payment: it never moves backwards, even when
 * webhooks arrive out of order.
 */
import type { PaymentStatus } from "@/lib/domain/states";

const RANK: Record<PaymentStatus, number> = {
  CREATED: 0,
  PENDING: 1,
  FAILED: 2,
  SUCCESS: 2,
  PARTIALLY_REFUNDED: 3,
  REFUNDED: 4,
};

/** For a single Razorpay payment id: may `from` move to `to`? */
export function canAdvancePayment(from: PaymentStatus, to: PaymentStatus): boolean {
  if (from === to) return false;
  // FAILED and SUCCESS are terminal siblings for one payment id.
  if ((from === "FAILED" && to === "SUCCESS") || (from === "SUCCESS" && to === "FAILED")) return false;
  // Refund states only follow SUCCESS / PARTIALLY_REFUNDED.
  if ((to === "REFUNDED" || to === "PARTIALLY_REFUNDED") && from !== "SUCCESS" && from !== "PARTIALLY_REFUNDED") {
    return false;
  }
  return RANK[to] > RANK[from];
}

/**
 * Effective booking payment status: the successful payment's status if one exists,
 * otherwise the latest attempt's status, otherwise CREATED when an order exists.
 */
export function effectivePaymentStatus(
  attempts: { status: PaymentStatus; updatedAt: Date }[],
  hasOrder: boolean,
): PaymentStatus | null {
  const settled = attempts.find((a) => a.status === "SUCCESS" || a.status === "REFUNDED" || a.status === "PARTIALLY_REFUNDED");
  if (settled) return settled.status;
  if (attempts.length > 0) {
    return [...attempts].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())[0].status;
  }
  return hasOrder ? "CREATED" : null;
}

/** Map Razorpay payment.status → canonical status (captured is the only SUCCESS candidate). */
export function mapGatewayPaymentStatus(status: string): PaymentStatus {
  switch (status) {
    case "captured":
      return "SUCCESS";
    case "failed":
      return "FAILED";
    case "refunded":
      return "REFUNDED";
    default: // created, authorized
      return "PENDING";
  }
}
