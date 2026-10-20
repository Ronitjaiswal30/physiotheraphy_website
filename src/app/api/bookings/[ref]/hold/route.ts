import { extendHold } from "@/lib/booking/holds";
import { handle, jsonOk } from "@/lib/http";
import { getDomainContext } from "@/lib/server/context";

/** POST /api/bookings/[ref]/hold — "Need more time?": extends the slot hold once. Header: x-booking-token. */
export const POST = handle(async (request: Request, { params }: { params: Promise<{ ref: string }> }) => {
  const { ref } = await params;
  const ctx = await getDomainContext();
  const { holdExpiresAt } = await extendHold(ctx, ref, request.headers.get("x-booking-token"));
  return jsonOk({ holdExpiresAt: holdExpiresAt.toISOString() });
});
