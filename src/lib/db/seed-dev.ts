/**
 * DEVELOPMENT-ONLY fixtures. Every row is flagged `is_dev_fixture = true` and is
 * filtered out of every query when APP_ENV=production. The seed script refuses to
 * run outside development. None of this is CORE data:
 *   - PIN codes 999991/999992 → zone "DEV ONLY — test zone"
 *   - online and home availability templates with invented hours, for testing only
 *   - one dev physiotherapist record (for assignment tests later)
 */
import type { Queryable } from "./core";
import { availabilityTemplates, physiotherapists, serviceAreas, staffUsers } from "./schema";

export const DEV_STAFF_USER_ID = "00000000-0000-4000-8000-000000000001";

export async function seedDevFixtures(db: Queryable): Promise<void> {
  await db
    .insert(serviceAreas)
    .values([
      { pincode: "999991", zoneCode: "DEV-Z1", zoneName: "DEV ONLY — test zone", isDevFixture: true },
      { pincode: "999992", zoneCode: "DEV-Z1", zoneName: "DEV ONLY — test zone", isDevFixture: true },
    ])
    .onConflictDoNothing();

  const existing = await db.select({ id: availabilityTemplates.id }).from(availabilityTemplates).limit(1);
  if (existing.length === 0) {
    const weekdays = [1, 2, 3, 4, 5, 6];
    await db.insert(availabilityTemplates).values([
      ...weekdays.map((weekday) => ({
        serviceType: "ONLINE" as const,
        zoneCode: null,
        weekday,
        startTime: "10:00",
        endTime: "13:00",
        slotMinutes: 30,
        capacity: 2,
        isDevFixture: true,
      })),
      ...weekdays.map((weekday) => ({
        serviceType: "HOME" as const,
        zoneCode: "DEV-Z1",
        weekday,
        startTime: "09:00",
        endTime: "13:00",
        slotMinutes: 60,
        capacity: 1,
        isDevFixture: true,
      })),
    ]);
  }

  const physios = await db.select({ id: physiotherapists.id }).from(physiotherapists).limit(1);
  if (physios.length === 0) {
    await db
      .insert(physiotherapists)
      .values({ name: "DEV ONLY — Test Physiotherapist", specialties: ["orthopedic"], zoneCodes: ["DEV-Z1"], doesOnline: true });
  }

  // Staff row used by the development-only admin login.
  await db
    .insert(staffUsers)
    .values({ id: DEV_STAFF_USER_ID, name: "DEV ONLY — Local Admin", email: "dev-admin@localhost.invalid", role: "owner" })
    .onConflictDoNothing();
}
