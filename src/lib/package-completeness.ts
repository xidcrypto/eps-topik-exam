export type PackageSection = "reading" | "listening";

export type CompletenessQuestion = {
  id: string;
  section: PackageSection;
  status: "draft" | "published";
  hasAudio: boolean;
  trashed?: boolean;
};

export type CompletenessIssue = {
  /** block: cannot save. publish: cannot publish. warn: allowed. */
  level: "block" | "publish" | "warn";
  text: string;
};

const sectionLabel: Record<PackageSection, string> = {
  reading: "membaca",
  listening: "mendengar",
};

export function packageCompleteness(input: {
  questions: CompletenessQuestion[];
  sectionOrder: PackageSection[];
  expected: { reading: number; listening: number };
}) {
  const issues: CompletenessIssue[] = [];
  const ids = input.questions.map((question) => question.id);
  if (new Set(ids).size !== ids.length) {
    issues.push({ level: "block", text: "Ada soal yang dipilih dua kali." });
  }
  if (input.questions.some((question) => question.trashed)) {
    issues.push({ level: "block", text: "Paket tidak boleh berisi soal yang ada di sampah." });
  }

  const counts = { reading: 0, listening: 0, drafts: 0, missingAudio: 0 };
  for (const question of input.questions) {
    counts[question.section] += 1;
    if (question.status !== "published") counts.drafts += 1;
    if (question.section === "listening" && !question.hasAudio) counts.missingAudio += 1;
  }

  const order = input.sectionOrder.filter((section, index, all) => all.indexOf(section) === index);
  for (const section of ["reading", "listening"] as const) {
    const needed = order.includes(section) ? input.expected[section] : 0;
    if (counts[section] !== needed) {
      issues.push({
        level: "publish",
        text: `Bagian ${sectionLabel[section]} perlu ${needed} soal, sekarang ${counts[section]}.`,
      });
    }
  }
  if (counts.drafts > 0) {
    issues.push({
      level: "publish",
      text: `${counts.drafts} soal masih draf. Paket terbit hanya boleh berisi soal terbit.`,
    });
  }
  if (counts.missingAudio > 0) {
    issues.push({
      level: "warn",
      text: `${counts.missingAudio} soal mendengar belum punya audio. Peserta akan melihat penanda audio.`,
    });
  }

  return {
    counts,
    issues,
    publishable: issues.every((issue) => issue.level === "warn"),
  };
}
