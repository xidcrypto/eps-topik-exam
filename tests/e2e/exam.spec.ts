import { randomUUID } from "node:crypto";
import { test, expect, type Page } from "@playwright/test";
import { drizzle } from "drizzle-orm/mysql2";
import { eq, inArray } from "drizzle-orm";
import { DEFAULT_PACKAGE_CONFIG } from "../../src/lib/package-config";
import { createDatabasePool } from "../../src/server/db/connection";
import {
  attemptAnswers,
  attempts,
  authRateLimits,
  categories,
  options,
  packageQuestions,
  packages,
  questions,
  settings,
  users,
} from "../../src/server/db/schema";
import { hashToken } from "../../src/server/auth/tokens";

const pool = createDatabasePool(process.env.DATABASE_URL!);
const db = drizzle(pool);

const email = `e2e-exam-${randomUUID()}@example.invalid`;
const password = `Test-only-${randomUUID()}`;
const packageId = randomUUID();
const lockPackageId = randomUUID();
const categoryId = randomUUID();
const questionIds = [randomUUID(), randomUUID()];
const optionIds = [
  [randomUUID(), randomUUID(), randomUUID(), randomUUID()],
  [randomUUID(), randomUUID(), randomUUID(), randomUUID()],
];
const packageTitle = `E2E Simulasi ${packageId.slice(0, 8)}`;
const lockPackageTitle = `E2E Lock ${lockPackageId.slice(0, 8)}`;
let previousRegistration: unknown;

async function registerMember(page: Page, name: string, memberEmail: string) {
  await page.goto("/register");
  await page.getByLabel("Nama lengkap").fill(name);
  await page.getByLabel("Email", { exact: true }).fill(memberEmail);
  await page.getByLabel("Kata sandi", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Buat akun", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function startPackageSimulation(page: Page, title: string) {
  await expect(page.getByText(title)).toBeVisible();
  const packCard = page.locator("li").filter({ hasText: title });
  await packCard.getByRole("button", { name: "Mulai simulasi", exact: true }).click();
  await expect(page).toHaveURL(/\/exam\/[0-9a-f-]{36}$/i, { timeout: 20_000 });
}

/** Confirm lock rules screen when present, then wait for CBT shell. */
async function confirmRulesIfPresent(page: Page) {
  const rulesHeading = page.getByRole("heading", { name: /terkunci/i });
  if (await rulesHeading.isVisible().catch(() => false)) {
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: /Mulai simulasi|Mulai latihan/ }).click();
  }
  await expect(page.getByRole("button", { name: "Daftar soal" })).toBeVisible({ timeout: 20_000 });
}

/** Answer current question (first option card) then go next when available. */
async function answerCurrentAndMaybeNext(page: Page, goNext: boolean) {
  // Radios are sr-only; click the first option label card.
  await page.locator("fieldset label").first().click();
  await page.waitForTimeout(350);
  if (goNext) {
    const next = page.getByRole("button", { name: "Berikutnya" });
    if (await next.isEnabled()) await next.click();
  }
}

test.beforeAll(async () => {
  const [setting] = await db.select().from(settings).where(eq(settings.key, "registration_open"));
  previousRegistration = setting?.value ?? false;
  await db
    .insert(settings)
    .values({ key: "registration_open", value: true })
    .onDuplicateKeyUpdate({ set: { value: true } });

  const now = new Date();
  await db.insert(categories).values({
    id: categoryId,
    name: `e2e-cat-${categoryId.slice(0, 8)}`,
    section: "reading",
    createdAt: now,
  });

  for (const [index, questionId] of questionIds.entries()) {
    await db.insert(questions).values({
      id: questionId,
      categoryId,
      prompt: `E2E 문제 ${index + 1}`,
      passage: null,
      explanation: `E2E 해설 ${index + 1}`,
      imageId: null,
      audioId: null,
      status: "published",
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(options).values(
      optionIds[index]!.map((id, position) => ({
        id,
        questionId,
        position: position + 1,
        text: `선택 ${position + 1}`,
        imageId: null,
        isCorrect: position === 0,
      })),
    );
  }

  const baseConfig = {
    ...DEFAULT_PACKAGE_CONFIG,
    sectionOrder: ["reading"] as Array<"reading" | "listening">,
    sectionDurationsMinutes: { reading: 25, listening: 25 },
    passingScore: 0,
    pointsPerQuestion: 2.5,
    lockEnabled: true,
  };

  // High violation limit so lock/resume E2E is not tripped by nav/fullscreen noise.
  const mainConfig = { ...baseConfig, violationLimit: 10 };
  // Low limit for the dedicated auto-submit test.
  const lockConfig = { ...baseConfig, violationLimit: 2 };

  for (const [id, title, config] of [
    [packageId, packageTitle, mainConfig],
    [lockPackageId, lockPackageTitle, lockConfig],
  ] as const) {
    await db.insert(packages).values({
      id,
      title,
      description: "Fixture E2E only",
      config,
      status: "published",
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(packageQuestions).values(
      questionIds.map((questionId, index) => ({
        packageId: id,
        questionId,
        position: index + 1,
      })),
    );
  }
});

test.afterAll(async () => {
  const attemptRows = await db
    .select({ id: attempts.id })
    .from(attempts)
    .where(inArray(attempts.packageId, [packageId, lockPackageId]));
  const attemptIds = attemptRows.map((row) => row.id);
  if (attemptIds.length) {
    await db.delete(attemptAnswers).where(inArray(attemptAnswers.attemptId, attemptIds));
    await db.delete(attempts).where(inArray(attempts.id, attemptIds));
  }
  await db.delete(packageQuestions).where(inArray(packageQuestions.packageId, [packageId, lockPackageId]));
  await db.delete(packages).where(inArray(packages.id, [packageId, lockPackageId]));
  await db.delete(options).where(inArray(options.questionId, questionIds));
  await db.delete(questions).where(inArray(questions.id, questionIds));
  await db.delete(categories).where(eq(categories.id, categoryId));
  await db.delete(users).where(eq(users.email, email));
  await db.update(settings).set({ value: previousRegistration }).where(eq(settings.key, "registration_open"));
  await db.delete(authRateLimits).where(
    inArray(authRateLimits.key, [hashToken("auth:global"), hashToken(`login:${email}`), hashToken(`register:${email}`)]),
  );
  await pool.end();
});

test("mobile register → simulation → answer → submit → result", async ({ page }) => {
  page.on("dialog", (dialog) => dialog.accept());
  test.setTimeout(90_000);

  await registerMember(page, "Peserta E2E Ujian", email);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await startPackageSimulation(page, packageTitle);
  await confirmRulesIfPresent(page);

  // In-progress payload must not leak answer keys in HTML/JSON.
  const examHtml = await page.content();
  expect(examHtml).not.toMatch(/"isCorrect"\s*:\s*true/);
  expect(examHtml.toLowerCase()).not.toContain("e2e 해설");

  // Answer both questions via radio + next (works without opening navigator).
  for (let i = 0; i < questionIds.length; i += 1) {
    await answerCurrentAndMaybeNext(page, i < questionIds.length - 1);
  }

  await page.getByRole("button", { name: "Kumpulkan" }).click();
  await page.getByRole("button", { name: "Lanjutkan" }).click();
  await expect(page).toHaveURL(/\/results\/[0-9a-f-]{36}$/i, { timeout: 20_000 });
  await expect(page.getByRole("heading", { name: "Hasil simulasi" })).toBeVisible();
  await expect(page.getByText(packageTitle)).toBeVisible();
  await expect(page.getByText(/Lulus \(latihan\)|Belum lulus \(latihan\)|Waktu habis/).first()).toBeVisible();

  // Another member must not open this result (403 → dashboard redirect).
  const resultUrl = page.url();
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("button", { name: "Keluar", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/, { timeout: 15_000 });

  const otherEmail = `e2e-other-${randomUUID()}@example.invalid`;
  await registerMember(page, "Peserta Lain", otherEmail);
  await page.goto(resultUrl);
  await expect(page).toHaveURL(/\/dashboard$/);

  await db.delete(users).where(eq(users.email, otherEmail));
  await db.delete(authRateLimits).where(
    inArray(authRateLimits.key, [hashToken(`login:${otherEmail}`), hashToken(`register:${otherEmail}`)]),
  );
});

test("exam lock: rules, resume after reload, redirect from dashboard", async ({ page }) => {
  page.on("dialog", (dialog) => dialog.accept());
  test.setTimeout(90_000);

  const lockEmail = `e2e-lock-${randomUUID()}@example.invalid`;
  await registerMember(page, "Peserta Lock", lockEmail);
  // Main package uses a high violation limit so nav/fullscreen noise does not auto-submit.
  await startPackageSimulation(page, packageTitle);
  const examUrl = page.url();

  await expect(page.getByRole("heading", { name: /Simulasi terkunci/i })).toBeVisible();
  await expect(page.getByRole("button", { name: "Mulai simulasi" })).toBeDisabled();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Mulai simulasi" }).click();
  await expect(page.getByRole("button", { name: "Daftar soal" })).toBeVisible({ timeout: 20_000 });

  // Answer first question then reload (resume).
  await page.locator("fieldset label").first().click();
  await page.waitForTimeout(500);
  await page.reload();
  await expect(page).toHaveURL(examUrl);
  // Rules should not show again (device bound).
  await expect(page.getByRole("heading", { name: /Simulasi terkunci/i })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Daftar soal" })).toBeVisible();

  // Visiting dashboard while attempt active must bounce back to the exam.
  await page.goto("/dashboard");
  await expect(page).toHaveURL(examUrl, { timeout: 15_000 });
  await expect(page.getByRole("button", { name: "Daftar soal" })).toBeVisible();

  // Submit to free the lock. Early submit lives in the exam menu.
  await page.getByRole("button", { name: "Menu ujian" }).click();
  await page.getByRole("button", { name: "Kumpulkan" }).click();
  await page.getByRole("button", { name: "Lanjutkan" }).click();
  await expect(page).toHaveURL(/\/results\//, { timeout: 20_000 });

  await db.delete(users).where(eq(users.email, lockEmail));
  await db.delete(authRateLimits).where(
    inArray(authRateLimits.key, [hashToken(`login:${lockEmail}`), hashToken(`register:${lockEmail}`)]),
  );
});

test("exam lock: violation auto-submit at limit", async ({ page }) => {
  page.on("dialog", (dialog) => dialog.accept());
  test.setTimeout(90_000);

  const violEmail = `e2e-viol-${randomUUID()}@example.invalid`;
  await registerMember(page, "Peserta Viol", violEmail);

  // Dedicated low-limit package for auto-submit.
  await startPackageSimulation(page, lockPackageTitle);
  await confirmRulesIfPresent(page);
  await expect(page.getByRole("button", { name: "Daftar soal" })).toBeVisible();

  // Simulate tab hide twice (package violationLimit = 2) → auto-submit.
  for (let i = 0; i < 2; i += 1) {
    await page.evaluate(() => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await page.waitForTimeout(1200);
    await page.evaluate(() => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "visible" });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await page.waitForTimeout(500);
  }

  await expect(page).toHaveURL(/\/results\/[0-9a-f-]{36}$/i, { timeout: 25_000 });

  await db.delete(users).where(eq(users.email, violEmail));
  await db.delete(authRateLimits).where(
    inArray(authRateLimits.key, [hashToken(`login:${violEmail}`), hashToken(`register:${violEmail}`)]),
  );
});
