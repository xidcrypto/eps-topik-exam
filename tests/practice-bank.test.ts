import { describe, expect, it } from "vitest";
import { buildPracticeBank } from "../scripts/practice-bank/content";

describe("practice bank", () => {
  const bank = buildPracticeBank();

  it("builds six original packages of 20 reading then 20 listening", () => {
    expect(bank).toHaveLength(6);
    for (const pack of bank) {
      expect(pack.questions).toHaveLength(40);
      expect(pack.questions.slice(0, 20).every((question) => question.section === "reading")).toBe(true);
      expect(pack.questions.slice(20).every((question) => question.section === "listening")).toBe(true);
      expect(pack.questions.slice(0, 20).filter((question) => question.image).length).toBeGreaterThan(0);
      expect(pack.questions.slice(20).every((question) => question.audio && question.audio.length > 0)).toBe(true);
      expect(pack.questions.slice(20).filter((question) => question.image).length).toBeGreaterThan(0);
      expect(pack.title).toContain("soal asli");
      expect(pack.description).toContain("bukan soal resmi");
    }
  });

  it("does not repeat a prompt plus passage inside one package", () => {
    for (const pack of bank) {
      const keys = pack.questions.map((question) => `${question.prompt}|${question.passage ?? ""}|${question.choices.join("|")}`);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });
});
