import { parseArgs } from "node:util";
import { drizzle } from "drizzle-orm/mysql2";
import { parseEnvironment } from "../src/lib/validation/env";
import { createDatabasePool } from "../src/server/db/connection";
import { settings } from "../src/server/db/schema";

async function main() {
  const { values } = parseArgs({
    options: {
      open: { type: "boolean", default: false },
      close: { type: "boolean", default: false },
    },
    strict: true,
  });

  if (values.open === values.close) throw new Error("Pass exactly one of --open or --close.");
  const open = values.open === true;
  parseEnvironment(process.env);
  const pool = createDatabasePool(process.env.DATABASE_URL!);
  try {
    const db = drizzle(pool);
    await db.insert(settings).values({ key: "registration_open", value: open })
      .onDuplicateKeyUpdate({ set: { value: open } });
    console.log(open ? "Student registration is open." : "Student registration is closed.");
  } finally {
    await pool.end();
  }
}

main().catch(() => {
  console.error("Could not update registration. Check database connectivity and migrations.");
  process.exitCode = 1;
});
