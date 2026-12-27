import { parseArgs } from "node:util";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { parseEnvironment } from "../src/lib/validation/env";
import { createDatabasePool } from "../src/server/db/connection";
import { SETTINGS_DEFAULTS } from "../src/lib/settings/schema";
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
    await db
      .insert(settings)
      .values({ key: "registration_open", value: open })
      .onDuplicateKeyUpdate({ set: { value: open } });

    const [accountsRow] = await db.select().from(settings).where(eq(settings.key, "accounts"));
    const accounts = {
      ...SETTINGS_DEFAULTS.accounts,
      ...(accountsRow && typeof accountsRow.value === "object" && accountsRow.value
        ? (accountsRow.value as Record<string, unknown>)
        : {}),
      registrationOpen: open,
    };
    await db
      .insert(settings)
      .values({ key: "accounts", value: accounts })
      .onDuplicateKeyUpdate({ set: { value: accounts } });

    console.log(open ? "Member registration is open." : "Member registration is closed.");
  } finally {
    await pool.end();
  }
}

main().catch(() => {
  console.error("Could not update registration. Check database connectivity and migrations.");
  process.exitCode = 1;
});
