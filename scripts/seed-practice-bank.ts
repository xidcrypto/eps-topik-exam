import { execFile } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { DEFAULT_PACKAGE_CONFIG } from "../src/lib/package-config";
import { examSettingsSchema } from "../src/lib/settings/schema";
import { resolveStorageDir } from "../src/lib/storage-path";
import { parseEnvironment } from "../src/lib/validation/env";
import { createDatabasePool } from "../src/server/db/connection";
import { categories, media, options, packageQuestions, packages, questions, settings } from "../src/server/db/schema";
import { buildPracticeBank, type AudioTurn, type ImageSpec } from "./practice-bank/content";

const execFileAsync = promisify(execFile);

function keyFor(value: string) {
  return createHash("sha256").update(value).digest("hex").slice(0, 16);
}

function imageKey(spec: ImageSpec) {
  if (spec.kind === "icon") return { kind: "icon" as const, key: spec.icon, spec };
  if (spec.kind === "sign") {
    return { kind: "sign" as const, key: keyFor(`${spec.title}\n${spec.lines.join("\n")}`), spec };
  }
  return { kind: "table" as const, key: keyFor(JSON.stringify(spec)), spec };
}

function audioKey(turns: AudioTurn[]) {
  return keyFor(turns.map((turn) => `${turn.voice}:${turn.text}`).join("\n"));
}

function pythonBin() {
  if (process.env.PRACTICE_BANK_PYTHON) return process.env.PRACTICE_BANK_PYTHON;
  const venv = "/tmp/opencode/tts-venv/bin/python";
  return existsSync(venv) ? venv : "python3";
}

async function main() {
  const bank = buildPracticeBank();
  const env = parseEnvironment(process.env);
  const pool = createDatabasePool(env.DATABASE_URL);
  const db = drizzle(pool);
  const storage = resolveStorageDir(env.STORAGE_DIR, process.cwd(), existsSync);
  const now = new Date();

  try {
    const [examRow] = await db.select().from(settings).where(eq(settings.key, "exam"));
    const exam = { ...examSettingsSchema.parse(examRow?.value ?? {}), shuffleQuestions: true, shuffleOptions: true };
    await db.insert(settings).values({ key: "exam", value: exam }).onDuplicateKeyUpdate({ set: { value: exam } });

    const existingPackages = await db.select({ id: packages.id, title: packages.title, config: packages.config }).from(packages);
    let shuffleUpdates = 0;
    for (const row of existingPackages) {
      if (row.config.shuffleQuestions === true && row.config.shuffleOptions === true) continue;
      await db.update(packages).set({
        config: { ...row.config, shuffleQuestions: true, shuffleOptions: true },
        updatedAt: now,
      }).where(eq(packages.id, row.id));
      shuffleUpdates += 1;
    }

    const present = new Set(existingPackages.map((row) => row.title));
    const missing = bank.filter((pack) => !present.has(pack.title));
    console.log(`Shuffle on for exam settings. Updated ${shuffleUpdates} package configs. Missing packages: ${missing.length}.`);
    if (!missing.length) return;

    const icons = new Set<string>();
    const signs: Array<{ key: string; title: string; lines: string[]; tone: string }> = [];
    const tables: Array<{ key: string; title: string; headers: string[]; rows: string[][] }> = [];
    const audios: Array<{ key: string; turns: AudioTurn[] }> = [];
    const seen = new Set<string>();
    for (const pack of missing) {
      for (const question of pack.questions) {
        if (question.image) {
          const image = imageKey(question.image);
          const id = `${image.kind}:${image.key}`;
          if (!seen.has(id)) {
            seen.add(id);
            if (image.kind === "icon") icons.add(image.key);
            if (image.kind === "sign" && image.spec.kind === "sign") {
              signs.push({ key: image.key, title: image.spec.title, lines: image.spec.lines, tone: image.spec.tone });
            }
            if (image.kind === "table" && image.spec.kind === "table") {
              tables.push({ key: image.key, title: image.spec.title, headers: image.spec.headers, rows: image.spec.rows });
            }
          }
        }
        if (question.audio?.length) {
          const key = audioKey(question.audio);
          const id = `audio:${key}`;
          if (!seen.has(id)) {
            seen.add(id);
            audios.push({ key, turns: question.audio });
          }
        }
      }
    }

    const manifestPath = "/tmp/opencode/practice-bank-manifest.json";
    const resultPath = "/tmp/opencode/practice-bank-result.json";
    const { writeFile, readFile } = await import("node:fs/promises");
    await writeFile(manifestPath, JSON.stringify({
      storage,
      temp: "/tmp/opencode/practice-bank-audio",
      icons: [...icons],
      signs,
      tables,
      audios,
    }));
    console.log(`Rendering ${icons.size} icons, ${signs.length} signs, ${tables.length} tables, ${audios.length} audio files.`);
    await execFileAsync(pythonBin(), [path.join("scripts/practice-bank/render_media.py"), manifestPath, resultPath], {
      cwd: process.cwd(),
      timeout: 15 * 60_000,
    });
    const rendered = JSON.parse(await readFile(resultPath, "utf8")) as { files: Record<string, string> };

    const mediaIds = new Map<string, string>();
    for (const [key, relative] of Object.entries(rendered.files)) {
      const [found] = await db.select({ id: media.id }).from(media).where(eq(media.path, relative)).limit(1);
      if (found) {
        mediaIds.set(key, found.id);
        continue;
      }
      const absolute = path.resolve(storage, relative);
      const id = randomUUID();
      const isAudio = relative.endsWith(".mp3");
      await db.insert(media).values({
        id,
        type: isAudio ? "audio" : "image",
        path: relative,
        mime: isAudio ? "audio/mpeg" : "image/png",
        size: statSync(absolute).size,
        originalName: path.basename(relative).slice(0, 255),
        createdBy: null,
        createdAt: now,
      });
      mediaIds.set(key, id);
    }

    const categoryIds = new Map<string, string>();
    for (const pack of missing) {
      await db.transaction(async (tx) => {
        const questionIds: string[] = [];
        for (const item of pack.questions) {
          const categoryKey = `${item.section}:${item.category}`;
          let categoryId = categoryIds.get(categoryKey);
          if (!categoryId) {
            const rows = await tx.select({ id: categories.id, name: categories.name, section: categories.section }).from(categories);
            categoryId = rows.find((row) => row.section === item.section && row.name === item.category)?.id;
          }
          if (!categoryId) {
            categoryId = randomUUID();
            await tx.insert(categories).values({
              id: categoryId,
              name: item.category,
              section: item.section,
              createdAt: now,
            });
          }
          categoryIds.set(categoryKey, categoryId);

          const imageId = item.image ? mediaIds.get(`${imageKey(item.image).kind}:${imageKey(item.image).key}`) ?? null : null;
          const audioId = item.audio?.length ? mediaIds.get(`audio:${audioKey(item.audio)}`) ?? null : null;
          if (item.image && !imageId) throw new Error(`Missing image for ${pack.title}.`);
          if (item.section === "listening" && !audioId) throw new Error(`Missing audio for ${pack.title}.`);
          const questionId = randomUUID();
          questionIds.push(questionId);
          await tx.insert(questions).values({
            id: questionId,
            categoryId,
            prompt: item.prompt,
            passage: item.passage ?? null,
            imageId,
            audioId,
            explanation: item.explanation,
            status: "published",
            createdAt: now,
            updatedAt: now,
          });
          await tx.insert(options).values(item.choices.map((text, index) => ({
            id: randomUUID(),
            questionId,
            position: index + 1,
            text,
            isCorrect: item.correct === index + 1,
          })));
        }

        const packageId = randomUUID();
        await tx.insert(packages).values({
          id: packageId,
          title: pack.title,
          description: pack.description,
          config: {
            ...DEFAULT_PACKAGE_CONFIG,
            sectionOrder: ["reading", "listening"],
            shuffleQuestions: true,
            shuffleOptions: true,
          },
          status: "published",
          createdAt: now,
          updatedAt: now,
        });
        await tx.insert(packageQuestions).values(questionIds.map((questionId, index) => ({
          packageId,
          questionId,
          position: index + 1,
        })));
      });
      console.log(`Published ${pack.title} (${pack.questions.length} questions).`);
    }
  } finally {
    await pool.end();
  }
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Practice bank seed failed.");
  process.exitCode = 1;
});
