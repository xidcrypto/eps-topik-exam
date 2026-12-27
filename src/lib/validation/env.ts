import { z } from "zod";

const databaseUrl = z.string().url().refine((value) => {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === "mysql:" && Boolean(url.username && url.password && url.hostname && url.pathname.length > 1);
}, "Expected a MySQL URL with credentials and a database name");

export const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: databaseUrl,
  APP_URL: z.string().url().refine((value) => URL.canParse(value) && ["http:", "https:"].includes(new URL(value).protocol)),
  STORAGE_DIR: z.string().trim().min(1).default("./storage"),
  /** Used only to hash visitor identifiers; never logged. Min 16 chars in production. */
  VISITOR_HASH_SECRET: z.string().min(16).optional(),
});

export function parseEnvironment(input: Record<string, string | undefined>) {
  const result = environmentSchema.safeParse(input);
  if (!result.success) {
    // Report field names only: never echo credentials from invalid input.
    const fields = [...new Set(result.error.issues.map((issue) => issue.path.join(".")))];
    throw new Error(`Invalid environment variables: ${fields.join(", ")}`);
  }
  return result.data;
}
