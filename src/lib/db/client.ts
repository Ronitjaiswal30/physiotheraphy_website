import "server-only";

import { env } from "@/lib/env";

import { createDb, migrateDb, type Db, type DbHandle } from "./core";

export type { Db, Queryable, Tx } from "./core";

const globalForDb = globalThis as unknown as { __coreDb?: Promise<DbHandle> };

/**
 * Server-only database accessor. The browser never talks to the database.
 * In development with PGlite, migrations run automatically on first use; deployed
 * environments run `npm run db:migrate` in the release pipeline instead.
 */
export async function getDb(): Promise<Db> {
  globalForDb.__coreDb ??= (async () => {
    const handle = await createDb(env().DATABASE_URL);
    if (handle.kind === "pglite") await migrateDb(handle);
    return handle;
  })();
  return (await globalForDb.__coreDb).db;
}
