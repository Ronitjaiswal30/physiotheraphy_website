import "server-only";

import Razorpay from "razorpay";

import type { GatewayPayment, GatewayPaymentStatus, GatewayRefund, PaymentGateway } from "./gateway";

/**
 * Razorpay adapter (Node SDK). TEST MODE ONLY in this build — the env schema
 * rejects any key id that does not start with `rzp_test_`, and this constructor
 * re-checks it as a second guard.
 */
export function createRazorpayGateway(keyId: string, keySecret: string): PaymentGateway {
  if (!keyId.startsWith("rzp_test_")) throw new Error("Live Razorpay keys are not permitted in this build.");
  const client = new Razorpay({ key_id: keyId, key_secret: keySecret });

  const toPayment = (p: {
    id: string;
    order_id: string;
    amount: number | string;
    currency: string;
    status: GatewayPaymentStatus;
    method?: string;
    error_code?: string | null;
    error_description?: string | null;
  }): GatewayPayment => ({
    id: p.id,
    orderId: p.order_id,
    amountPaise: Number(p.amount),
    currency: p.currency,
    status: p.status,
    method: p.method ?? null,
    errorCode: p.error_code ?? null,
    errorDescription: p.error_description ?? null,
  });

  return {
    async createOrder({ amountPaise, currency, receipt, notes }) {
      const order = await client.orders.create({ amount: amountPaise, currency, receipt, notes });
      return {
        id: order.id,
        amountPaise: Number(order.amount),
        currency: order.currency,
        receipt: order.receipt ?? receipt,
        status: order.status,
      };
    },
    async fetchPayment(paymentId) {
      return toPayment(await client.payments.fetch(paymentId));
    },
    async fetchOrderPayments(orderId) {
      const result = await client.orders.fetchPayments(orderId);
      return result.items.map(toPayment);
    },
    async createRefund({ paymentId, amountPaise, receipt, notes }): Promise<GatewayRefund> {
      const refund = await client.payments.refund(paymentId, { amount: amountPaise, speed: "normal", receipt, notes });
      return { id: refund.id, paymentId: refund.payment_id, amountPaise: Number(refund.amount), status: refund.status };
    },
  };
}
