import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { CourseStore } from "./store";

type Db = PgDatabase<PgQueryResultHKT>;

/** Postgres when DATABASE_URL is set, otherwise embedded PGlite (on disk, or in memory for tests). */
export async function openDatabase(opts: { url?: string; dataDir?: string } = {}): Promise<Db> {
  const url = opts.url ?? process.env.DATABASE_URL;
  if (url) {
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    return drizzle(new Pool({ connectionString: url, max: 5 })) as unknown as Db;
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  if (opts.dataDir === "memory") return drizzle(new PGlite()) as unknown as Db;
  const dir = opts.dataDir ?? ".data/pg";
  const { mkdirSync } = await import("node:fs");
  mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir);
  return drizzle(client) as unknown as Db;
}

const g = globalThis as unknown as { __snStore?: Promise<CourseStore> };

/** Process-wide store, reused across hot reloads in development. */
export function getStore(): Promise<CourseStore> {
  g.__snStore ??= openDatabase()
    .then(CourseStore.open)
    .catch((e) => {
      g.__snStore = undefined; // allow a retry on the next request instead of caching the failure
      throw e;
    });
  return g.__snStore;
}
