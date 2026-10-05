/**
 * Razorpay Checkout loader — loaded ONLY on the review/pay step
 * (TECHNICAL_ARCHITECTURE §2). Receives a server-created order; never an amount
 * computed in the browser.
 */
const CHECKOUT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

export interface RazorpaySuccess {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: "payment.failed", handler: (response: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let loading: Promise<void> | null = null;

export function loadCheckout(): Promise<void> {
  if (typeof window !== "undefined" && window.Razorpay) return Promise.resolve();
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = CHECKOUT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loading = null;
      reject(new Error("Could not load the payment window."));
    };
    document.body.appendChild(script);
  });
  return loading;
}

export function openCheckout(params: {
  keyId: string;
  orderId: string;
  amountPaise: number;
  currency: "INR";
  businessName: string;
  description: string;
  prefill: { name: string; email: string | null; contact: string };
  bookingRef: string;
  themeColor: string;
  timeoutSeconds: number;
  onSuccess: (response: RazorpaySuccess) => void;
  onDismiss: () => void;
  onFailure: (message: string) => void;
}): void {
  if (!window.Razorpay) throw new Error("Payment window not loaded.");
  const instance = new window.Razorpay({
    key: params.keyId,
    order_id: params.orderId,
    amount: params.amountPaise,
    currency: params.currency,
    name: params.businessName,
    description: params.description,
    prefill: { name: params.prefill.name, email: params.prefill.email ?? undefined, contact: params.prefill.contact },
    notes: { booking_ref: params.bookingRef },
    theme: { color: params.themeColor },
    timeout: params.timeoutSeconds,
    retry: { enabled: true },
    handler: params.onSuccess,
    modal: { ondismiss: params.onDismiss, escape: true, confirm_close: true },
  });
  instance.on("payment.failed", (response) => params.onFailure(response.error?.description ?? "The payment did not go through."));
  instance.open();
}

/** Reads a semantic token so the checkout theme follows the design system. */
export function tokenColor(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
