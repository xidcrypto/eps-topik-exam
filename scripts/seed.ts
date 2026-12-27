import { drizzle } from "drizzle-orm/mysql2";
import { sql } from "drizzle-orm";
import { parseEnvironment } from "../src/lib/validation/env";
import { createDatabasePool } from "../src/server/db/connection";
import { settings } from "../src/server/db/schema";

async function main() {
  const env = parseEnvironment(process.env);
  const pool = createDatabasePool(env.DATABASE_URL);
  try {
    const db = drizzle(pool);
    // Insert missing settings only; never overwrite administrator changes.
    await db.insert(settings).values([
      { key: "site_name", value: "Latihan EPS-TOPIK" },
      { key: "registration_open", value: false },
    ]).onDuplicateKeyUpdate({ set: { key: sql`${settings.key}` } });
    console.log("Initial settings seeded. Sample exam content is added in Phase 3.");
  } finally {
    await pool.end();
  }
}

main().catch(() => {
  console.error("Database seed failed. Check database connectivity and migrations.");
  process.exitCode = 1;
});
