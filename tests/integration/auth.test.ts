import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, inArray } from "drizzle-orm";
import { db, pool } from "@/server/db";
import { authRateLimits, sessions, settings, users } from "@/server/db/schema";
import { findSessionUser, loginAccount, registerAccount, revokeSession } from "@/server/auth/service";
import { consumeRateLimit } from "@/server/auth/rate-limit";
import { hashToken } from "@/server/auth/tokens";

const email = `auth-${randomUUID()}@example.invalid`;
const closedEmail = `closed-${randomUUID()}@example.invalid`;
const unknownEmail = `unknown-${randomUUID()}@example.invalid`;
const bucket = `concurrency-${randomUUID()}`;
const password = "A unique integration passphrase";
let previousSetting: unknown;

beforeAll(async () => {
  const [setting] = await db.select().from(settings).where(eq(settings.key, "registration_open"));
  previousSetting = setting?.value ?? false;
  await db.insert(settings).values({ key: "registration_open", value: true }).onDuplicateKeyUpdate({ set: { value: true } });
});

afterAll(async () => {
  await db.delete(users).where(inArray(users.email, [email, closedEmail]));
  await db.update(settings).set({ value: previousSetting }).where(eq(settings.key, "registration_open"));
  const keys = ["auth:global", bucket, ...[email, closedEmail, unknownEmail].flatMap((address) => [`register:${address}`, `login:${address}`])];
  await db.delete(authRateLimits).where(inArray(authRateLimits.key, keys.map(hashToken)));
  await pool.end();
});

describe("authentication with MySQL", () => {
  it("registers only students, stores Argon2id and a hashed session, and handles duplicate email", async () => {
    const result = await registerAccount({ name: "Siswa 테스트", email: email.toUpperCase(), password, role: "admin" });
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("Registration failed");
    const user = await findSessionUser(result.token);
    expect(user).toMatchObject({ email, role: "student", name: "Siswa 테스트" });
    expect(user).not.toHaveProperty("passwordHash");
    const [stored] = await db.select().from(users).where(eq(users.email, email));
    expect(stored.passwordHash).toMatch(/^\$argon2id\$/);
    const [session] = await db.select().from(sessions).where(eq(sessions.userId, stored.id));
    expect(session.tokenHash).toBe(hashToken(result.token));
    const duplicate = await registerAccount({ name: "Duplicate", email, password });
    expect(duplicate.ok).toBe(false);
    const rotated = await loginAccount({ email, password }, result.token);
    expect(rotated.ok).toBe(true);
    expect(await findSessionUser(result.token)).toBeNull();
    if (!rotated.ok) throw new Error("Login failed");
    await revokeSession(rotated.token);
    expect(await findSessionUser(rotated.token)).toBeNull();
  });

  it("uses identical failures for wrong passwords, unknown accounts, and inactive users", async () => {
    const wrong = await loginAccount({ email, password: "wrong password" });
    expect(wrong.ok).toBe(false);
    expect(await loginAccount({ email: unknownEmail, password })).toEqual(wrong);
    await db.update(users).set({ active: false }).where(eq(users.email, email));
    expect(await loginAccount({ email, password })).toEqual(wrong);
    await db.update(users).set({ active: true }).where(eq(users.email, email));
  });

  it("rechecks expiry, activation, and current database roles on every session lookup", async () => {
    const result = await loginAccount({ email, password });
    if (!result.ok) throw new Error("Login failed");
    await db.update(users).set({ role: "admin" }).where(eq(users.email, email));
    expect(await findSessionUser(result.token)).toMatchObject({ role: "admin" });
    await db.update(users).set({ active: false }).where(eq(users.email, email));
    expect(await findSessionUser(result.token)).toBeNull();
    await db.update(users).set({ active: true, role: "student" }).where(eq(users.email, email));
    await db.update(sessions).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(sessions.tokenHash, hashToken(result.token)));
    expect(await findSessionUser(result.token)).toBeNull();
    expect(await findSessionUser("f".repeat(64))).toBeNull();
    expect(await findSessionUser("bad-cookie")).toBeNull();
  });

  it("enforces closed registration in the service, not just the UI", async () => {
    await db.update(settings).set({ value: false }).where(eq(settings.key, "registration_open"));
    const result = await registerAccount({ email: closedEmail, name: "Closed", password });
    expect(result).toEqual({ ok: false, state: { message: "Pendaftaran sedang ditutup." } });
    expect(await db.select().from(users).where(eq(users.email, closedEmail))).toHaveLength(0);
  });

  it("atomically limits concurrent requests and resets expired buckets", async () => {
    const results = await Promise.all(Array.from({ length: 8 }, () => consumeRateLimit(bucket, 3, 60_000)));
    expect(results.filter(Boolean)).toHaveLength(3);
    await db.update(authRateLimits).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(authRateLimits.key, hashToken(bucket)));
    expect(await consumeRateLimit(bucket, 3, 60_000)).toBe(true);
  });

  it("blocks account attempts before password verification once the budget is spent", async () => {
    await db.insert(authRateLimits).values({ key: hashToken(`login:${email}`), count: 10, expiresAt: new Date(Date.now() + 60_000) })
      .onDuplicateKeyUpdate({ set: { count: 10 } });
    const result = await loginAccount({ email, password });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.state.message).toContain("Terlalu banyak");
  });
});
