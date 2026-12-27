import { sanitizeExportCell } from "@/lib/export";

const PAGE_WIDTH = 842;
const PAGE_HEIGHT = 595;
const MARGIN = 36;
const ROW_HEIGHT = 14;

function pdfText(value: unknown, max = 42) {
  const safe = sanitizeExportCell(value).replace(/[^\x20-\x7E]/g, "?");
  const clipped = safe.length > max ? `${safe.slice(0, Math.max(0, max - 3))}...` : safe;
  return clipped.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function pageContent(title: string, headers: string[], rows: Array<Array<unknown>>) {
  const colCount = Math.max(1, headers.length);
  const colWidth = (PAGE_WIDTH - MARGIN * 2) / colCount;
  const lines = [
    "BT",
    "/F1 11 Tf",
    `${MARGIN} ${PAGE_HEIGHT - MARGIN} Td`,
    `(${pdfText(title, 90)}) Tj`,
    "ET",
  ];
  const headerY = PAGE_HEIGHT - MARGIN - 22;
  headers.forEach((header, index) => {
    lines.push("BT", "/F1 8 Tf", `${(MARGIN + index * colWidth).toFixed(1)} ${headerY} Td`, `(${pdfText(header, 22)}) Tj`, "ET");
  });
  rows.forEach((row, rowIndex) => {
    const y = headerY - (rowIndex + 1) * ROW_HEIGHT;
    row.forEach((cell, index) => {
      if (index >= colCount) return;
      lines.push(
        "BT",
        "/F1 8 Tf",
        `${(MARGIN + index * colWidth).toFixed(1)} ${y.toFixed(1)} Td`,
        `(${pdfText(cell)}) Tj`,
        "ET",
      );
    });
  });
  return lines.join("\n");
}

/** Landscape table PDF. Non-Latin glyphs become "?". Formula-like cells are prefixed. */
export function toPdf(input: { title: string; headers: string[]; rows: Array<Array<unknown>> }): Uint8Array {
  const rowsPerPage = 32;
  const slices = input.rows.length
    ? Array.from({ length: Math.ceil(input.rows.length / rowsPerPage) }, (_, index) =>
        input.rows.slice(index * rowsPerPage, (index + 1) * rowsPerPage),
      )
    : [[]];
  const contents = slices.map((rows) => pageContent(input.title, input.headers, rows));
  const fontId = 3;
  let nextId = 4;
  const objects = new Map<number, string>();
  objects.set(1, "<< /Type /Catalog /Pages 2 0 R >>");
  objects.set(fontId, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  const pageIds: number[] = [];
  for (const content of contents) {
    const contentId = nextId;
    const pageId = nextId + 1;
    nextId += 2;
    pageIds.push(pageId);
    objects.set(contentId, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
    objects.set(
      pageId,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Contents ${contentId} 0 R /Resources << /Font << /F1 ${fontId} 0 R >> >> >>`,
    );
  }
  objects.set(2, `<< /Type /Pages /Count ${pageIds.length} /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] >>`);

  const maxId = Math.max(...objects.keys());
  let output = "%PDF-1.4\n";
  const offsets = new Array<number>(maxId + 1).fill(0);
  for (let id = 1; id <= maxId; id += 1) {
    const body = objects.get(id);
    if (!body) continue;
    offsets[id] = Buffer.byteLength(output);
    output += `${id} 0 obj\n${body}\nendobj\n`;
  }
  const xrefStart = Buffer.byteLength(output);
  output += `xref\n0 ${maxId + 1}\n`;
  output += "0000000000 65535 f \n";
  for (let id = 1; id <= maxId; id += 1) {
    output += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  }
  output += `trailer\n<< /Size ${maxId + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return new Uint8Array(Buffer.from(output));
}
