/**
 * Payment gateway port. Domain code depends on this interface only; the Razorpay
 * adapter lives in ./razorpay.ts (server-only) and tests use a fake.
 */
export type GatewayPaymentStatus = "created" | "authorized" | "captured" | "refunded" | "failed";

export interface GatewayOrder {
  id: string;
  amountPaise: number;
  currency: string;
  receipt: string;
  status: string;
}

export interface GatewayPayment {
  id: string;
  orderId: string;
  amountPaise: number;
  currency: string;
  status: GatewayPaymentStatus;
  method: string | null;
  errorCode: string | null;
  errorDescription: string | null;
}

export interface PaymentGateway {
  createOrder(params: {
    amountPaise: number;
    currency: "INR";
    receipt: string;
    notes: Record<string, string>;
  }): Promise<GatewayOrder>;
  fetchPayment(paymentId: string): Promise<GatewayPayment>;
  fetchOrderPayments(orderId: string): Promise<GatewayPayment[]>;
  createRefund(params: { paymentId: string; amountPaise: number; receipt: string; notes: Record<string, string> }): Promise<GatewayRefund>;
}

export interface GatewayRefund {
  id: string;
  paymentId: string;
  amountPaise: number;
  status: "pending" | "processed" | "failed";
}
