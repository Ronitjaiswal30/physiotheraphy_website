/**
 * Database factory (no `server-only` import so scripts and tests can use it).
 * Application code must import from `@/lib/db/client` instead.
 *
 *   pglite://<dir> | pglite://memory  → embedded PGlite (development and tests only)
 *   postgres://…                      → Supabase / managed Postgres (all deployed environments)
 */
import { mkdirSync } from "node:fs";
import path from "node:path";

import type { ExtractTablesWithRelations } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT, PgTransaction } from "drizzle-orm/pg-core";

import * as schema from "./schema";

export type Schema = typeof schema;
export type Db = PgDatabase<PgQueryResultHKT, Schema, ExtractTablesWithRelations<Schema>>;
export type Tx = PgTransaction<PgQueryResultHKT, Schema, ExtractTablesWithRelations<Schema>>;
/** Anything that can run queries: the database or an open transaction. */
export type Queryable = Db | Tx;

export const MIGRATIONS_FOLDER = path.join(/* turbopackIgnore: true */ process.cwd(), "src/lib/db/migrations");

export interface DbHandle {
  db: Db;
  kind: "pglite" | "postgres";
  close: () => Promise<void>;
}

export async function createDb(url: string): Promise<DbHandle> {
  if (url.startsWith("pglite://")) {
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const target = url.slice("pglite://".length);
    // PGlite is development/test only; deployed environments always use postgres://.
    let client;
    if (target === "memory") client = new PGlite();
    else {
      const dir = path.resolve(/* turbopackIgnore: true */ process.cwd(), target);
      mkdirSync(dir, { recursive: true });
      client = new PGlite(dir);
    }
    const db = drizzle(client, { schema }) as unknown as Db;
    return { db, kind: "pglite", close: () => client.close() };
  }
  if (/^postgres(ql)?:\/\//.test(url)) {
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    // prepare:false is required for Supabase's transaction-mode pooler.
    const client = postgres(url, { prepare: false, max: 5 });
    const db = drizzle(client, { schema }) as unknown as Db;
    return { db, kind: "postgres", close: () => client.end() };
  }
  throw new Error("Unsupported DATABASE_URL scheme (expected pglite:// or postgres://).");
}

export async function migrateDb(handle: DbHandle): Promise<void> {
  if (handle.kind === "pglite") {
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await migrate(handle.db as any, { migrationsFolder: MIGRATIONS_FOLDER });
  } else {
    const { migrate } = await import("drizzle-orm/postgres-js/migrator");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await migrate(handle.db as any, { migrationsFolder: MIGRATIONS_FOLDER });
  }
}
