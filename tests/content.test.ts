import { describe, expect, it } from "vitest";
import { parseCsv, previewCsvImport } from "@/lib/csv";
import { csvImportRowSchema, packageConfigSchema, questionSchema } from "@/lib/validation/content";
import { DEFAULT_PACKAGE_CONFIG } from "@/lib/package-config";

describe("content validation", () => {
  it("accepts a complete question with one correct option", () => {
    const parsed = questionSchema.safeParse({
      categoryId: "11111111-1111-4111-8111-111111111111",
      prompt: "다음 중 알맞은 것은?",
      options: [
        { position: 1, text: "A", isCorrect: false },
        { position: 2, text: "B", isCorrect: true },
        { position: 3, text: "C", isCorrect: false },
        { position: 4, text: "D", isCorrect: false },
      ],
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects questions without exactly one correct option", () => {
    const parsed = questionSchema.safeParse({
      categoryId: "11111111-1111-4111-8111-111111111111",
      prompt: "질문",
      options: [
        { position: 1, text: "A", isCorrect: true },
        { position: 2, text: "B", isCorrect: true },
        { position: 3, text: "C", isCorrect: false },
        { position: 4, text: "D", isCorrect: false },
      ],
    });
    expect(parsed.success).toBe(false);
  });

  it("keeps default package config shape", () => {
    expect(packageConfigSchema.parse(undefined)).toEqual(DEFAULT_PACKAGE_CONFIG);
  });

  it("parses csv rows and surfaces per-row errors", () => {
    const csv = [
      "section,category,prompt,option1,option2,option3,option4,correct",
      "reading,어휘,질문입니다,a,b,c,d,2",
      "listening,듣기,,a,b,c,d,9",
    ].join("\n");
    const preview = previewCsvImport(csv);
    expect(preview.preview).toHaveLength(2);
    expect(preview.preview?.[0]?.ok).toBe(true);
    expect(preview.preview?.[1]?.ok).toBe(false);
  });

  it("supports quoted csv cells", () => {
    const { rows } = parseCsv('a,b\n"hello, world",ok');
    expect(rows[0]).toEqual(["hello, world", "ok"]);
  });

  it("validates csv import row schema", () => {
    const row = csvImportRowSchema.parse({
      section: "reading",
      category: "기초",
      prompt: "문제",
      option1: "1",
      option2: "2",
      option3: "3",
      option4: "4",
      correct: "1",
    });
    expect(row.correct).toBe(1);
  });
});
