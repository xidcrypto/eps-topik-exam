import { randomUUID } from "node:crypto";
import { test, expect } from "@playwright/test";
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
const categoryId = randomUUID();
const questionIds = [randomUUID(), randomUUID()];
const optionIds = [
  [randomUUID(), randomUUID(), randomUUID(), randomUUID()],
  [randomUUID(), randomUUID(), randomUUID(), randomUUID()],
];
const packageTitle = `E2E Simulasi ${packageId.slice(0, 8)}`;
let previousRegistration: unknown;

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

  await db.insert(packages).values({
    id: packageId,
    title: packageTitle,
    description: "Fixture E2E only",
    config: {
      ...DEFAULT_PACKAGE_CONFIG,
      sectionOrder: ["reading"],
      sectionDurationsMinutes: { reading: 25, listening: 25 },
      passingScore: 0,
      pointsPerQuestion: 2.5,
    },
    status: "published",
    createdAt: now,
    updatedAt: now,
  });
  await db.insert(packageQuestions).values(
    questionIds.map((questionId, index) => ({
      packageId,
      questionId,
      position: index + 1,
    })),
  );
});

test.afterAll(async () => {
  const attemptRows = await db.select({ id: attempts.id }).from(attempts).where(eq(attempts.packageId, packageId));
  const attemptIds = attemptRows.map((row) => row.id);
  if (attemptIds.length) {
    await db.delete(attemptAnswers).where(inArray(attemptAnswers.attemptId, attemptIds));
    await db.delete(attempts).where(inArray(attempts.id, attemptIds));
  }
  await db.delete(packageQuestions).where(eq(packageQuestions.packageId, packageId));
  await db.delete(packages).where(eq(packages.id, packageId));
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

  await page.goto("/register");
  await page.getByLabel("Nama lengkap").fill("Peserta E2E Ujian");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Kata sandi", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Buat akun", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await expect(page.getByText(packageTitle)).toBeVisible();
  const packCard = page.locator("li").filter({ hasText: packageTitle });
  await packCard.getByRole("button", { name: "Mulai simulasi", exact: true }).click();
  await expect(page).toHaveURL(/\/exam\/[0-9a-f-]{36}$/i, { timeout: 15_000 });

  // In-progress payload must not leak answer keys in HTML/JSON.
  const examHtml = await page.content();
  expect(examHtml).not.toMatch(/"isCorrect"\s*:\s*true/);
  expect(examHtml.toLowerCase()).not.toContain("e2e 해설");

  // Answer both questions (first option is correct).
  for (let i = 0; i < questionIds.length; i += 1) {
    await page.getByRole("button", { name: new RegExp(`Soal ${i + 1}`) }).click();
    await page.locator('input[type="radio"]').first().check();
    await page.waitForTimeout(400);
  }

  await page.getByRole("button", { name: /Kirim/ }).click();
  await expect(page).toHaveURL(/\/results\/[0-9a-f-]{36}$/i, { timeout: 20_000 });
  await expect(page.getByRole("heading", { name: "Hasil simulasi" })).toBeVisible();
  await expect(page.getByText(packageTitle)).toBeVisible();
  await expect(page.getByText(/Lulus \(latihan\)|Belum lulus \(latihan\)|Waktu habis/)).toBeVisible();

  // Another member must not open this result (403 → dashboard redirect).
  const resultUrl = page.url();
  await page.locator("header").getByRole("button", { name: "Keluar", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/, { timeout: 15_000 });

  const otherEmail = `e2e-other-${randomUUID()}@example.invalid`;
  await page.goto("/register");
  await page.getByLabel("Nama lengkap").fill("Peserta Lain");
  await page.getByLabel("Email", { exact: true }).fill(otherEmail);
  await page.getByLabel("Kata sandi", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Buat akun", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto(resultUrl);
  await expect(page).toHaveURL(/\/dashboard$/);

  await db.delete(users).where(eq(users.email, otherEmail));
  await db.delete(authRateLimits).where(
    inArray(authRateLimits.key, [hashToken(`login:${otherEmail}`), hashToken(`register:${otherEmail}`)]),
  );
});
