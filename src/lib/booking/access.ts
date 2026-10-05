import { eq } from "drizzle-orm";

import type { Queryable } from "@/lib/db/core";
import { bookings } from "@/lib/db/schema";
import { ApiError } from "@/lib/http";
import { BOOKING_REF_PATTERN, verifyAccessToken } from "@/lib/security/crypto";

export type BookingRow = typeof bookings.$inferSelect;

/**
 * Resolves a booking for a patient-facing request. Unknown ref and wrong token
 * produce the same 404 so references cannot be enumerated.
 */
export async function authorizeBookingAccess(
  db: Queryable,
  pepper: string,
  ref: string,
  token: string | null | undefined,
): Promise<BookingRow> {
  const notFound = new ApiError(404, "BOOKING_NOT_FOUND", "We couldn't find that booking.");
  if (!token || !BOOKING_REF_PATTERN.test(ref)) throw notFound;
  const [booking] = await db.select().from(bookings).where(eq(bookings.bookingRef, ref)).limit(1);
  if (!booking || !verifyAccessToken(token, booking.accessTokenHash, pepper)) throw notFound;
  return booking;
}
