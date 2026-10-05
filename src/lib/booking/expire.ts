import { and, eq, lt } from "drizzle-orm";

import { bookings } from "@/lib/db/schema";
import { logger } from "@/lib/logger";

import type { DomainContext } from "./context";
import { ConcurrentTransitionError, transitionBooking } from "./state-machine";

/**
 * Marks lapsed holds EXPIRED (cron, every 5 min). Capacity is already free the
 * moment a hold lapses — queries ignore expired holds — so this only tidies state.
 */
export async function expireLapsedHolds(ctx: DomainContext, limit = 200): Promise<{ expired: number }> {
  const lapsed = await ctx.db
    .select({ id: bookings.id })
    .from(bookings)
    .where(and(eq(bookings.bookingStatus, "RESERVED"), lt(bookings.holdExpiresAt, ctx.now())))
    .limit(limit);

  let expired = 0;
  for (const { id } of lapsed) {
    try {
      await ctx.db.transaction((tx) =>
        transitionBooking(tx, { bookingId: id, from: "RESERVED", to: "EXPIRED", actor: "system", reason: "hold lapsed" }),
      );
      expired++;
    } catch (error) {
      // A payment confirmed it in the meantime — that is the correct outcome.
      if (!(error instanceof ConcurrentTransitionError)) throw error;
    }
  }
  if (expired > 0) logger.info("holds.expired", { count: expired });
  return { expired };
}
