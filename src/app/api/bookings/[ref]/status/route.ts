import { authorizeBookingAccess } from "@/lib/booking/access";
import { handle, jsonOk } from "@/lib/http";
import { getDomainContext } from "@/lib/server/context";

/** GET /api/bookings/[ref]/status — polled by the confirmation page. Header: x-booking-token. */
export const GET = handle(async (request: Request, { params }: { params: Promise<{ ref: string }> }) => {
  const { ref } = await params;
  const ctx = await getDomainContext();
  const booking = await authorizeBookingAccess(ctx.db, ctx.bookingTokenPepper, ref, request.headers.get("x-booking-token"));
  return jsonOk({
    bookingRef: booking.bookingRef,
    bookingStatus: booking.bookingStatus,
    paymentStatus: booking.paymentStatus,
    holdExpiresAt: booking.holdExpiresAt.toISOString(),
  });
});
