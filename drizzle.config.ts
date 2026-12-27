import { loadEnvFile } from "node:process";
import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";
import { parseEnvironment } from "./src/lib/validation/env";

if (existsSync(".env")) loadEnvFile(".env");
const env = parseEnvironment(process.env);

export default defineConfig({
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
  dialect: "mysql",
  dbCredentials: { url: env.DATABASE_URL },
  strict: true,
});
