/** `npm run db:migrate` — applies migrations to DATABASE_URL (PGlite in dev, Postgres when deployed). */
import { parseServerEnv } from "../src/lib/config/env-schema";
import { createDb, migrateDb } from "../src/lib/db/core";

const env = parseServerEnv(process.env);
const handle = await createDb(env.DATABASE_URL);
try {
  await migrateDb(handle);
  console.log(`Migrations applied (${handle.kind}).`);
} finally {
  await handle.close();
}
