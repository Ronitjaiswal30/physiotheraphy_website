/** Typed browser → API calls for the booking flow. Errors carry the API's patient-safe message. */
export class ClientApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set("content-type", "application/json");
  if (init.token) headers.set("x-booking-token", init.token);
  let res: Response;
  try {
    res = await fetch(path, { ...init, headers, cache: "no-store" });
  } catch {
    throw new ClientApiError(0, "NETWORK", "We couldn't reach CORE. Check your connection and try again.");
  }
  const data = (await res.json().catch(() => ({}))) as { error?: { code: string; message: string } };
  if (!res.ok) {
    throw new ClientApiError(res.status, data.error?.code ?? "UNKNOWN", data.error?.message ?? "Something went wrong. Please try again.");
  }
  return data as T;
}

export interface SlotDto {
  id: string;
  startsAt: string;
  endsAt: string;
  remaining: number;
}

export interface ReservationDto {
  bookingRef: string;
  accessToken: string;
  holdExpiresAt: string;
  finalAmountPaise: number;
  currency: "INR";
  /** Client-side only: set once "Need more time?" has been used (the server enforces the single extension). */
  holdExtended?: boolean;
}

export interface CheckoutOrderDto {
  bookingRef: string;
  razorpayOrderId: string;
  keyId: string;
  amountPaise: number;
  currency: "INR";
  holdExpiresAt: string;
  prefill: { name: string; email: string | null; contact: string };
}
