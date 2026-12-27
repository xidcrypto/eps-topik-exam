import { csvImportRowSchema, type CsvImportState } from "@/lib/validation/content";
import { parseCsv } from "@/lib/csv";
import { readZipEntries } from "@/lib/zip";

export const IMPORT_FIELDS = [
  { key: "section", label: "Bagian", required: true },
  { key: "category", label: "Kategori", required: true },
  { key: "prompt", label: "Pertanyaan", required: true },
  { key: "option1", label: "Pilihan 1", required: true },
  { key: "option2", label: "Pilihan 2", required: true },
  { key: "option3", label: "Pilihan 3", required: true },
  { key: "option4", label: "Pilihan 4", required: true },
  { key: "correct", label: "Jawaban benar (1–4)", required: true },
  { key: "passage", label: "Wacana", required: false },
  { key: "explanation", label: "Penjelasan", required: false },
] as const;

export type ImportField = (typeof IMPORT_FIELDS)[number]["key"];
export type ImportMapping = Record<ImportField, number | null>;

const ALIASES: Record<ImportField, string[]> = {
  section: ["section", "bagian", "jenis"],
  category: ["category", "kategori"],
  prompt: ["prompt", "soal", "pertanyaan", "question"],
  option1: ["option1", "pilihan1", "a"],
  option2: ["option2", "pilihan2", "b"],
  option3: ["option3", "pilihan3", "c"],
  option4: ["option4", "pilihan4", "d"],
  correct: ["correct", "jawaban", "kunci", "answer"],
  passage: ["passage", "wacana", "bacaan"],
  explanation: ["explanation", "penjelasan", "pembahasan"],
};

export const IMPORT_ROW_LIMIT = 500;

export function columnLetter(index: number) {
  let n = index + 1;
  let letters = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    letters = String.fromCharCode(65 + rem) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

export function tableFromMatrix(matrix: string[][]) {
  const headerRow = matrix[0] ?? [];
  const width = Math.max(headerRow.length, 0, ...matrix.slice(1).map((row) => row.length));
  const seen = new Map<string, number>();
  const headers = Array.from({ length: width }, (_, index) => {
    const raw = headerRow[index]?.trim() || `Kolom ${columnLetter(index)}`;
    const count = (seen.get(raw) ?? 0) + 1;
    seen.set(raw, count);
    return count === 1 ? raw : `${raw} (${count})`;
  });
  const data = matrix
    .slice(1)
    .filter((row) => row.some((cell) => cell.trim().length > 0))
    .slice(0, IMPORT_ROW_LIMIT)
    .map((row) => Array.from({ length: width }, (_, index) => row[index] ?? ""));
  const truncated = matrix.slice(1).filter((row) => row.some((cell) => cell.trim().length > 0)).length > IMPORT_ROW_LIMIT;
  return { headers, rows: data, truncated };
}

export function suggestMapping(headers: string[]): ImportMapping {
  const normalized = headers.map((header) => header.trim().toLowerCase().replace(/\s+/g, ""));
  const mapping = {} as ImportMapping;
  for (const field of IMPORT_FIELDS) {
    const index = normalized.findIndex((header) => ALIASES[field.key].includes(header));
    mapping[field.key] = index >= 0 ? index : null;
  }
  return mapping;
}

export function applyMapping(rows: string[][], mapping: ImportMapping) {
  return rows.map((row) => {
    const record: Record<ImportField, string> = {
      section: "",
      category: "",
      prompt: "",
      passage: "",
      explanation: "",
      option1: "",
      option2: "",
      option3: "",
      option4: "",
      correct: "",
    };
    for (const field of IMPORT_FIELDS) {
      const index = mapping[field.key];
      record[field.key] = index == null ? "" : (row[index] ?? "").trim();
    }
    return record;
  });
}

export function previewMappedRecords(records: Array<Record<string, string>>): CsvImportState {
  const preview = records.map((raw, index) => {
    const parsed = csvImportRowSchema.safeParse(raw);
    if (!parsed.success) {
      return {
        row: index + 2,
        ok: false as const,
        errors: parsed.error.issues.map((issue) => issue.message),
      };
    }
    return { row: index + 2, ok: true as const, errors: [], data: parsed.data };
  });
  return {
    preview,
    message: `${preview.filter((row) => row.ok).length} baris valid dari ${preview.length}.`,
  };
}

function decodeXml(value: string) {
  return value
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", "\"")
    .replaceAll("&apos;", "'")
    .replaceAll("&amp;", "&");
}

function localXml(xml: string) {
  return xml
    .replace(/<(\/?)[\w.-]+:/g, "<$1")
    .replace(/\sxmlns(?::\w+)?="[^"]*"/g, "")
    .replace(/\s[\w.-]+:([\w.-]+)=/g, " $1=");
}

export function sharedStringsFromXml(xml: string) {
  const doc = localXml(xml);
  return [...doc.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map((item) =>
    [...item[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((text) => decodeXml(text[1])).join(""),
  );
}

export function columnIndex(letters: string) {
  let index = 0;
  for (const char of letters) index = index * 26 + (char.charCodeAt(0) - 64);
  return index - 1;
}

export function sheetMatrixFromXml(xml: string, strings: string[] = []) {
  const doc = localXml(xml);
  const matrix: string[][] = [];
  for (const row of doc.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const cells = new Map<number, string>();
    let max = -1;
    let fallback = 0;
    for (const cell of row[1].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)) {
      const ref = /\sr="([A-Z]+)\d+"/.exec(` ${cell[1]}`);
      const col = ref ? columnIndex(ref[1]) : fallback;
      fallback = col + 1;
      const type = /\st="([^"]+)"/.exec(` ${cell[1]}`)?.[1] ?? "";
      const cached = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(cell[2]);
      const inline = /<is\b[^>]*>([\s\S]*?)<\/is>/.exec(cell[2]);
      let text = "";
      if (type === "s" && cached) text = strings[Number(cached[1])] ?? "";
      else if ((type === "inlineStr" || inline) && inline) {
        text = [...inline[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((part) => decodeXml(part[1])).join("");
      } else if (cached) text = decodeXml(cached[1]);
      cells.set(col, text);
      max = Math.max(max, col);
    }
    if (max < 0) continue;
    matrix.push(Array.from({ length: max + 1 }, (_, index) => cells.get(index) ?? ""));
  }
  return matrix;
}

function attr(tag: string, name: string) {
  return new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(tag)?.[1];
}

function zipPath(baseDir: string, target: string) {
  const raw = target.startsWith("/") ? target.slice(1) : `${baseDir}/${target}`;
  const parts: string[] = [];
  for (const part of raw.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return parts.join("/");
}

function firstSheetXml(entries: Map<string, Buffer>) {
  const workbook = entries.get("xl/workbook.xml")?.toString("utf8");
  const rels = entries.get("xl/_rels/workbook.xml.rels")?.toString("utf8");
  if (!workbook || !rels) throw new Error("XLSX_INVALID");
  const sheetTag = /<sheet\b([^>]*)\/?>/.exec(localXml(workbook));
  const relationId = sheetTag ? attr(sheetTag[1], "id") : undefined;
  if (!relationId) throw new Error("XLSX_INVALID");
  const relationship = [...localXml(rels).matchAll(/<Relationship\b([^>]*)\/?>/g)]
    .find((item) => attr(item[1], "Id") === relationId);
  const target = relationship ? attr(relationship[1], "Target") : undefined;
  if (!target) throw new Error("XLSX_INVALID");
  const path = zipPath("xl", target);
  const sheet = entries.get(path);
  if (!sheet) throw new Error("XLSX_INVALID");
  return sheet.toString("utf8");
}

export function parseXlsxMatrix(buffer: Buffer) {
  const entries = readZipEntries(buffer);
  const strings = entries.has("xl/sharedStrings.xml")
    ? sharedStringsFromXml(entries.get("xl/sharedStrings.xml")!.toString("utf8"))
    : [];
  return sheetMatrixFromXml(firstSheetXml(entries), strings);
}

export function parseImportMapping(value: unknown): ImportMapping | null {
  if (!value || typeof value !== "object") return null;
  const mapping = {} as ImportMapping;
  for (const field of IMPORT_FIELDS) {
    const raw = (value as Record<string, unknown>)[field.key];
    if (raw == null || raw === "") {
      mapping[field.key] = null;
      continue;
    }
    const index = typeof raw === "number" ? raw : Number(raw);
    if (!Number.isInteger(index) || index < 0 || index > 80) return null;
    mapping[field.key] = index;
  }
  return mapping;
}

export function missingRequiredFields(mapping: ImportMapping) {
  return IMPORT_FIELDS.filter((field) => field.required && mapping[field.key] == null).map((field) => field.label);
}

export function parseImportFile(buffer: Buffer, filename: string) {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".xlsx") || (buffer.length >= 2 && buffer[0] === 0x50 && buffer[1] === 0x4b)) {
    return tableFromMatrix(parseXlsxMatrix(buffer));
  }
  const text = buffer.toString("utf8").replace(/^\uFEFF/, "");
  const parsed = parseCsv(text);
  return tableFromMatrix([parsed.headers, ...parsed.rows]);
}
