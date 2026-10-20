/**
 * Frontend booking adapter — one typed function per EXISTING backend contract
 * (TECHNICAL_ARCHITECTURE §4.2). The UI depends on these, never on raw URLs, so
 * the backend can evolve behind a stable interface. No contract is changed here.
 */
import { api, type CheckoutOrderDto, type ReservationDto, type SlotDto } from "./client-api";

export type ServiceParam = "home" | "online";

/** GET /api/serviceability */
export function checkServiceability(pincode: string) {
  return api<{ serviceable: boolean; zoneName?: string; devFixture?: boolean }>(`/api/serviceability?pincode=${encodeURIComponent(pincode)}`);
}

/** GET /api/availability */
export function listSlots(params: { service: ServiceParam; date: string; pincode?: string }) {
  const q = new URLSearchParams({ service: params.service, date: params.date });
  if (params.pincode) q.set("pincode", params.pincode);
  return api<{ slots: SlotDto[] }>(`/api/availability?${q.toString()}`);
}

/** POST /api/quote — the server's authoritative price for display. */
export function getQuote(body: { service: ServiceParam; conditionSlug?: string; pincode?: string }) {
  return api<{ chargeable: true; finalAmountPaise: number; currency: "INR" } | { chargeable: false; reason: string }>("/api/quote", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export interface ReservationRequest {
  idempotencyKey: string;
  service: ServiceParam;
  slotId: string;
  conditionSlug?: string;
  name: string;
  phone: string;
  email?: string;
  relation: "SELF" | "FAMILY";
  address?: string;
  pincode?: string;
  notes?: string;
  consent: boolean;
  familyConsent?: boolean;
  turnstileToken?: string;
  source?: string;
}

/** POST /api/bookings — creates the slot hold. The server prices it; no amount is ever sent. */
export function createReservation(body: ReservationRequest) {
  return api<ReservationDto>("/api/bookings", { method: "POST", body: JSON.stringify(body) });
}

export interface LeadRequest {
  service: ServiceParam;
  name: string;
  phone: string;
  email?: string;
  pincode?: string;
  conditionSlug?: string;
  relation?: "SELF" | "FAMILY";
  preferredDate?: string;
  preferredWindow?: "MORNING" | "AFTERNOON" | "EVENING";
  notes?: string;
  consent: boolean;
  turnstileToken?: string;
  source?: string;
}

/** POST /api/leads — call-back request (no payment, no capacity). */
export function createLead(body: LeadRequest) {
  return api<{ received: true; kind: string }>("/api/leads", { method: "POST", body: JSON.stringify(body) });
}

/** POST /api/bookings/[ref]/order — server creates or reuses the payment order. */
export function createOrder(ref: string, token: string) {
  return api<CheckoutOrderDto>(`/api/bookings/${encodeURIComponent(ref)}/order`, { method: "POST", token });
}

/** POST /api/bookings/[ref]/hold — "Need more time?" (once, in the hold's last minutes). */
export function extendHold(ref: string, token: string) {
  return api<{ holdExpiresAt: string }>(`/api/bookings/${encodeURIComponent(ref)}/hold`, { method: "POST", token });
}

/** POST /api/payments/verify — server verifies; the browser never confirms a booking itself. */
export function verifyPayment(body: { ref: string; token: string; razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) {
  return api<{ bookingStatus: string | null; paymentStatus: string | null; processing: boolean }>("/api/payments/verify", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** GET /api/bookings/[ref]/status */
export function getBookingStatus(ref: string, token: string) {
  return api<{ bookingRef: string; bookingStatus: string; paymentStatus: string | null; holdExpiresAt: string }>(
    `/api/bookings/${encodeURIComponent(ref)}/status`,
    { token },
  );
}
