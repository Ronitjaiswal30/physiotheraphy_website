/**
 * Payment client port for the browser (the payment step of /book).
 *
 *   razorpayPaymentClient    — real Razorpay Checkout, used when the server reports payments configured.
 *   unavailablePaymentClient — DEVELOPMENT/UNCONFIGURED adapter. It never opens a fake checkout and can
 *                              NEVER report success: it only explains that payment is unavailable.
 *
 * Either way, success is decided by the SERVER (/api/payments/verify + webhooks), not by this client.
 */
import { loadCheckout, openCheckout, tokenColor, type RazorpaySuccess } from "./razorpay-checkout";
import type { CheckoutOrderDto } from "./client-api";

export interface PaymentCallbacks {
  /** Gateway returned a payment response — still UNVERIFIED until the server checks it. */
  onGatewayResponse: (response: RazorpaySuccess) => void;
  onDismiss: () => void;
  onFailure: (message: string) => void;
}

export interface PaymentClient {
  readonly available: boolean;
  /** Preloads the gateway script (no-op when unavailable). */
  prepare(): Promise<void>;
  start(order: CheckoutOrderDto, ctx: { businessName: string; description: string; timeoutSeconds: number }, cb: PaymentCallbacks): Promise<void>;
}

export const razorpayPaymentClient: PaymentClient = {
  available: true,
  prepare: () => loadCheckout(),
  async start(order, ctx, cb) {
    await loadCheckout();
    openCheckout({
      keyId: order.keyId,
      orderId: order.razorpayOrderId,
      amountPaise: order.amountPaise,
      currency: order.currency,
      businessName: ctx.businessName,
      description: ctx.description,
      prefill: order.prefill,
      bookingRef: order.bookingRef,
      themeColor: tokenColor("--color-bg-inverse"),
      timeoutSeconds: ctx.timeoutSeconds,
      onSuccess: cb.onGatewayResponse,
      onDismiss: cb.onDismiss,
      onFailure: cb.onFailure,
    });
  },
};

export const unavailablePaymentClient: PaymentClient = {
  available: false,
  prepare: async () => {},
  async start(_order, _ctx, cb) {
    cb.onFailure("Online payment is not available in this environment.");
  },
};

export function getPaymentClient(paymentsConfigured: boolean): PaymentClient {
  return paymentsConfigured ? razorpayPaymentClient : unavailablePaymentClient;
}
