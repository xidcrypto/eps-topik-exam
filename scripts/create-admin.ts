import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { parseArgs } from "node:util";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { z } from "zod";
import { emailSchema, passwordSchema } from "../src/lib/validation/auth";
import { parseEnvironment } from "../src/lib/validation/env";
import { hashPassword } from "../src/server/auth/password";
import { createDatabasePool } from "../src/server/db/connection";
import { users } from "../src/server/db/schema";

const nameSchema = z.string().trim().min(2, "Provide --name with 2–150 characters.").max(150, "Provide --name with 2–150 characters.");

function readPassword() {
  // Prefer a one-shot environment value so the secret never lands in shell history.
  if (process.env.ADMIN_PASSWORD !== undefined) return process.env.ADMIN_PASSWORD;
  if (!process.stdin.isTTY) return readFileSync(0, "utf8").replace(/\r?\n$/, "");
  throw new Error("Provide ADMIN_PASSWORD or pipe the password on stdin. No default password is created.");
}

function formatError(error: unknown) {
  if (error instanceof z.ZodError) return error.issues.map((issue) => issue.message).join(" ");
  if (error instanceof Error) {
    if (
      error.message.includes("ADMIN_PASSWORD")
      || error.message.includes("password")
      || error.message.includes("email")
      || error.message.includes("name")
      || error.message.includes("exists")
    ) {
      return error.message;
    }
  }
  return "Administrator creation failed. Check database connectivity, migrations, and input validation.";
}

async function main() {
  const { values } = parseArgs({
    options: {
      email: { type: "string" },
      name: { type: "string" },
    },
    strict: true,
  });

  const email = emailSchema.parse(values.email);
  const name = nameSchema.parse(values.name ?? "");
  const password = passwordSchema.parse(readPassword());

  parseEnvironment(process.env);
  const pool = createDatabasePool(process.env.DATABASE_URL!);
  try {
    const db = drizzle(pool);
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (existing) throw new Error("An account with that email already exists. Choose another email.");

    const now = new Date();
    await db.insert(users).values({
      id: randomUUID(),
      email,
      name,
      passwordHash: await hashPassword(password),
      role: "admin",
      active: true,
      createdAt: now,
      updatedAt: now,
    });
    console.log(`Administrator created for ${email}. Sign in at /login.`);
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  // Never echo credentials or stack traces that could include the password value.
  console.error(formatError(error));
  process.exitCode = 1;
});
