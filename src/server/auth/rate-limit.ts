import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "@/server/db";
import { authRateLimits } from "@/server/db/schema";
import { hashToken } from "./tokens";
import { getSettingsGroup } from "@/server/services/settings";

export async function consumeRateLimit(key: string, limit: number, windowMs: number) {
  const digest = hashToken(key);
  return db.transaction(async (tx) => {
    await tx.execute(sql`DELETE FROM auth_rate_limits WHERE expires_at <= UTC_TIMESTAMP(3) LIMIT 100`);
    await tx
      .insert(authRateLimits)
      .values({ key: digest, count: 0, expiresAt: new Date(Date.now() + windowMs) })
      .onDuplicateKeyUpdate({ set: { key: sql`${authRateLimits.key}` } });
    const [bucket] = await tx.select().from(authRateLimits).where(eq(authRateLimits.key, digest)).for("update");
    if (bucket.count >= limit) return false;
    await tx.update(authRateLimits).set({ count: bucket.count + 1 }).where(eq(authRateLimits.key, digest));
    return true;
  });
}

export async function allowAuthAttempt(kind: "login" | "register", email: string) {
  const accounts = await getSettingsGroup("accounts");
  const globalLimit = accounts.globalAuthRateLimitPerMinute;
  const perEmail =
    kind === "login" ? accounts.loginRateLimitPerEmail : accounts.registerRateLimitPerEmail;
  const windowMs = accounts.loginRateLimitWindowMinutes * 60_000;

  if (!(await consumeRateLimit("auth:global", globalLimit, 60_000))) return false;
  return consumeRateLimit(`${kind}:${email}`, perEmail, windowMs);
}
