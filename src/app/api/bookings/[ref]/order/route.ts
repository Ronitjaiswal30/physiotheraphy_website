import { handle, jsonOk } from "@/lib/http";
import { ensureOrder } from "@/lib/payments/orders";
import { getDomainContext } from "@/lib/server/context";

/** POST /api/bookings/[ref]/order — creates or reuses the Razorpay TEST order. Header: x-booking-token. */
export const POST = handle(async (request: Request, { params }: { params: Promise<{ ref: string }> }) => {
  const { ref } = await params;
  const ctx = await getDomainContext();
  const order = await ensureOrder(ctx, ref, request.headers.get("x-booking-token") ?? "");
  return jsonOk(order);
});
