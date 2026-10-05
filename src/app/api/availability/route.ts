import { z } from "zod";

import { listAvailableSlots } from "@/lib/booking/availability";
import { checkServiceability } from "@/lib/booking/serviceability";
import { isoDateSchema, pincodeSchema } from "@/lib/booking/validation";
import { ApiError, handle, jsonOk } from "@/lib/http";
import { getDomainContext } from "@/lib/server/context";

const querySchema = z.object({
  service: z.enum(["home", "online"]),
  date: isoDateSchema,
  pincode: pincodeSchema.optional(),
});

/** GET /api/availability?service=online&date=YYYY-MM-DD[&pincode=] → open slots with remaining capacity. */
export const GET = handle(async (request: Request) => {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = querySchema.safeParse(params);
  if (!parsed.success) throw new ApiError(422, "INVALID_QUERY", "Choose a service and a date.");
  const ctx = await getDomainContext();

  let zoneCode: string | null = null;
  if (parsed.data.service === "home") {
    if (!parsed.data.pincode) throw new ApiError(422, "PINCODE_REQUIRED", "Enter your PIN code.");
    const area = await checkServiceability(ctx, ctx.db, parsed.data.pincode);
    if (!area.serviceable) return jsonOk({ slots: [] });
    zoneCode = area.zoneCode;
  }

  const slots = await listAvailableSlots(ctx, ctx.db, {
    serviceType: parsed.data.service === "home" ? "HOME" : "ONLINE",
    zoneCode,
    date: parsed.data.date,
  });
  return jsonOk({
    slots: slots.map((s) => ({ id: s.id, startsAt: s.startsAt.toISOString(), endsAt: s.endsAt.toISOString(), remaining: s.remaining })),
  });
});
