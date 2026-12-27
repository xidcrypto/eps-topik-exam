import { csvImportRowSchema, type CsvImportState } from "@/lib/validation/content";

export function parseCsv(text: string) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (!lines.length) return { headers: [] as string[], rows: [] as string[][] };
  const headers = splitCsvLine(lines[0]).map((header) => header.trim().toLowerCase());
  const rows = lines.slice(1).map(splitCsvLine);
  return { headers, rows };
}

function splitCsvLine(line: string) {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (char === "," && !inQuotes) {
      cells.push(current);
      current = "";
      continue;
    }
    current += char;
  }
  cells.push(current);
  return cells;
}

const CSV_REQUIRED = [
  "section",
  "category",
  "prompt",
  "option1",
  "option2",
  "option3",
  "option4",
  "correct",
] as const;

export function previewCsvImport(text: string): CsvImportState {
  const { headers, rows } = parseCsv(text);
  const missing = CSV_REQUIRED.filter((header) => !headers.includes(header));
  if (missing.length) {
    return { message: `Kolom wajib hilang: ${missing.join(", ")}.` };
  }
  const index = Object.fromEntries(headers.map((header, i) => [header, i]));
  const preview = rows.map((cells, rowIndex) => {
    const raw = {
      section: cells[index.section] ?? "",
      category: cells[index.category] ?? "",
      prompt: cells[index.prompt] ?? "",
      passage: cells[index.passage ?? -1] ?? "",
      explanation: cells[index.explanation ?? -1] ?? "",
      option1: cells[index.option1] ?? "",
      option2: cells[index.option2] ?? "",
      option3: cells[index.option3] ?? "",
      option4: cells[index.option4] ?? "",
      correct: cells[index.correct] ?? "",
    };
    const parsed = csvImportRowSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        row: rowIndex + 2,
        ok: false,
        errors: parsed.error.issues.map((issue) => issue.message),
      };
    }
    return { row: rowIndex + 2, ok: true, errors: [], data: parsed.data };
  });
  return { preview, message: `${preview.filter((row) => row.ok).length} baris valid dari ${preview.length}.` };
}
