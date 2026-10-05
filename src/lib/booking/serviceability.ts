import { and, eq } from "drizzle-orm";

import type { Queryable } from "@/lib/db/core";
import { serviceAreas } from "@/lib/db/schema";

import { includeDevFixtures, type DomainContext } from "./context";

export type Serviceability =
  | { serviceable: true; pincode: string; zoneCode: string; zoneName: string; isDevFixture: boolean }
  | { serviceable: false; pincode: string };

/**
 * pincode → zone → serviceable / not serviceable.
 * Production rows come only from CORE (C-SA-1); development fixtures are hidden in production.
 */
export async function checkServiceability(
  ctx: Pick<DomainContext, "appEnv">,
  db: Queryable,
  pincode: string,
): Promise<Serviceability> {
  const conditions = [eq(serviceAreas.pincode, pincode), eq(serviceAreas.active, true)];
  if (!includeDevFixtures(ctx)) conditions.push(eq(serviceAreas.isDevFixture, false));
  const [area] = await db.select().from(serviceAreas).where(and(...conditions)).limit(1);
  if (!area) return { serviceable: false, pincode };
  return { serviceable: true, pincode, zoneCode: area.zoneCode, zoneName: area.zoneName, isDevFixture: area.isDevFixture };
}
