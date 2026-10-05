/**
 * `npm run db:seed:dev` — DEVELOPMENT-ONLY fixtures (fake PIN codes, invented hours).
 * Refuses to run unless APP_ENV=development.
 */
import { generateSlots } from "../src/lib/booking/availability";
import { parseServerEnv } from "../src/lib/config/env-schema";
import { createDb, migrateDb } from "../src/lib/db/core";
import { seedReferenceData } from "../src/lib/db/seed";
import { seedDevFixtures } from "../src/lib/db/seed-dev";

const env = parseServerEnv(process.env);
if (env.APP_ENV !== "development") {
  console.error(`Refusing to seed development fixtures with APP_ENV=${env.APP_ENV}.`);
  process.exit(1);
}

const handle = await createDb(env.DATABASE_URL);
try {
  await migrateDb(handle);
  await seedReferenceData(handle.db);
  await seedDevFixtures(handle.db);
  const { created } = await generateSlots({ appEnv: env.APP_ENV, now: () => new Date() }, handle.db, 21);
  console.log(`Development fixtures seeded; ${created} slots generated (all flagged is_dev_fixture).`);
} finally {
  await handle.close();
}
