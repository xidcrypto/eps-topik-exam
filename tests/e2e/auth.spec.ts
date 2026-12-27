import { randomUUID } from "node:crypto";
import { test, expect } from "@playwright/test";
import { drizzle } from "drizzle-orm/mysql2";
import { eq, inArray } from "drizzle-orm";
import { createDatabasePool } from "../../src/server/db/connection";
import { authRateLimits, sessions, settings, users } from "../../src/server/db/schema";
import { hashPassword } from "../../src/server/auth/password";
import { hashToken } from "../../src/server/auth/tokens";

const pool = createDatabasePool(process.env.DATABASE_URL!);
const db = drizzle(pool);
const memberEmail = `e2e-member-${randomUUID()}@example.invalid`;
const adminEmail = `e2e-admin-${randomUUID()}@example.invalid`;
const password = `Test-only-${randomUUID()}`;
let previousSetting: unknown;

test.beforeAll(async () => {
  const [setting] = await db.select().from(settings).where(eq(settings.key, "registration_open"));
  previousSetting = setting?.value ?? false;
  await db.insert(settings).values({ key: "registration_open", value: true }).onDuplicateKeyUpdate({ set: { value: true } });
  const now = new Date();
  await db.insert(users).values({
    id: randomUUID(),
    email: adminEmail,
    name: "Admin Pengujian",
    passwordHash: await hashPassword(password),
    role: "admin",
    createdAt: now,
    updatedAt: now,
  });
});

test.afterAll(async () => {
  await db.delete(users).where(inArray(users.email, [memberEmail, adminEmail]));
  await db.update(settings).set({ value: previousSetting }).where(eq(settings.key, "registration_open"));
  const keys = ["auth:global", ...[memberEmail, adminEmail].flatMap((email) => [`login:${email}`, `register:${email}`])];
  await db.delete(authRateLimits).where(inArray(authRateLimits.key, keys.map(hashToken)));
  await pool.end();
});

test("mobile register, session persistence, member 403 on admin, logout/replay, and login", async ({ page, context }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/register");
  await page.getByLabel("Nama lengkap").fill("Siswa Pengujian");
  await page.getByLabel("Email", { exact: true }).fill(memberEmail);
  await page.getByLabel("Kata sandi", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Buat akun", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: /Halo, Siswa/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const cookie = (await context.cookies()).find((item) => item.name === "eps_session")!;
  expect(cookie.httpOnly).toBe(true);
  expect(cookie.sameSite).toBe("Lax");
  expect(await page.evaluate(() => document.cookie)).not.toContain("eps_session");
  await page.reload();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto("/admin");
  // Members receive HTTP 403, not a soft redirect.
  await expect(page.getByRole("heading", { name: "Akses ditolak" })).toBeVisible();
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("button", { name: "Keluar", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect((await context.cookies()).some((item) => item.name === "eps_session")).toBe(false);
  await context.addCookies([cookie]);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("Email", { exact: true }).fill(memberEmail);
  await page.getByLabel("Kata sandi", { exact: true }).fill("wrong passphrase");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page.getByRole("form", { name: "Masuk", exact: true }).getByRole("alert")).toContainText("Email atau kata sandi salah");
  await page.getByLabel("Email", { exact: true }).fill(memberEmail);
  await page.getByLabel("Kata sandi", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  const freshCookie = (await context.cookies()).find((item) => item.name === "eps_session")!;
  expect(freshCookie.value).not.toBe(cookie.value);
  await db.update(sessions).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(sessions.tokenHash, hashToken(freshCookie.value)));
  await page.reload();
  await expect(page).toHaveURL(/\/login$/);
});

test("admin access is rechecked after role changes and deactivation", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(adminEmail);
  await page.getByLabel("Kata sandi", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: /Dasbor administrator|Ringkasan|Kelola/i })).toBeVisible();
  await db.update(users).set({ role: "member" }).where(eq(users.email, adminEmail));
  await page.reload();
  // Demoted admin is forbidden from /admin (403 page).
  await expect(page.getByRole("heading", { name: "Akses ditolak" })).toBeVisible();
  await db.update(users).set({ active: false }).where(eq(users.email, adminEmail));
  await page.reload();
  await expect(page).toHaveURL(/\/login$/);
});

test("registration closure is visible and login rate limits are enforced", async ({ page }) => {
  await db.update(settings).set({ value: false }).where(eq(settings.key, "registration_open"));
  // Brief pause so process settings cache (1s TTL) cannot serve a stale open flag.
  await page.waitForTimeout(1100);
  await page.goto("/register");
  await expect(page.getByText("Pendaftaran sedang ditutup")).toBeVisible();
  await expect(page.getByRole("button", { name: "Buat akun", exact: true })).toHaveCount(0);
  await db.insert(authRateLimits).values({ key: hashToken(`login:${memberEmail}`), count: 10, expiresAt: new Date(Date.now() + 60_000) })
    .onDuplicateKeyUpdate({ set: { count: 10 } });
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(memberEmail);
  await page.getByLabel("Kata sandi", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page.getByRole("form", { name: "Masuk", exact: true }).getByRole("alert")).toContainText("Terlalu banyak percobaan");
});
