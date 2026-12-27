import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { authRateLimits } from "@/server/db/schema";
import { hashToken } from "./tokens";

export async function consumeRateLimit(key: string, limit: number, windowMs: number) {
  const digest = hashToken(key);
  return db.transaction(async (tx) => {
    // Lazy bounded cleanup prevents stale account buckets accumulating forever.
    await tx.execute(sql`DELETE FROM auth_rate_limits WHERE expires_at <= UTC_TIMESTAMP(3) LIMIT 100`);
    await tx.insert(authRateLimits).values({ key: digest, count: 0, expiresAt: new Date(Date.now() + windowMs) })
      .onDuplicateKeyUpdate({ set: { key: sql`${authRateLimits.key}` } });
    const [bucket] = await tx.select().from(authRateLimits).where(eq(authRateLimits.key, digest)).for("update");
    if (bucket.count >= limit) return false;
    await tx.update(authRateLimits).set({ count: bucket.count + 1 }).where(eq(authRateLimits.key, digest));
    return true;
  });
}

export async function allowAuthAttempt(kind: "login" | "register", email: string) {
  // Global budget bounds password-hashing work even when callers rotate emails.
  // No client-provided IP headers are trusted and no raw IPs are stored.
  if (!await consumeRateLimit("auth:global", 100, 60_000)) return false;
  return consumeRateLimit(`${kind}:${email}`, kind === "login" ? 10 : 3, 15 * 60_000);
}
