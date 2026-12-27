import "server-only";
import { drizzle } from "drizzle-orm/mysql2";
import { env } from "@/lib/env";
import { createDatabasePool } from "./connection";
import * as schema from "./schema";

const globalDatabase = globalThis as unknown as { databasePool?: ReturnType<typeof createDatabasePool> };
export const pool = globalDatabase.databasePool ?? createDatabasePool(env.DATABASE_URL);
if (env.NODE_ENV !== "production") globalDatabase.databasePool = pool;
export const db = drizzle(pool, { schema, mode: "default" });
