/** `npm run db:seed` — reference data (services, conditions, pricing register). Safe in every environment. */
import { parseServerEnv } from "../src/lib/config/env-schema";
import { createDb, migrateDb } from "../src/lib/db/core";
import { seedReferenceData } from "../src/lib/db/seed";

const env = parseServerEnv(process.env);
const handle = await createDb(env.DATABASE_URL);
try {
  await migrateDb(handle);
  await seedReferenceData(handle.db);
  console.log(`Reference data seeded (${handle.kind}).`);
} finally {
  await handle.close();
}
