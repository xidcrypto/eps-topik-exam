/**
 * Spreadsheet export helpers.
 * Protects against CSV/XLSX formula injection (cells starting with = + - @ TAB CR).
 */

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

export function sanitizeExportCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let text = typeof value === "string" ? value : String(value);
  // Normalize newlines for single-cell safety
  text = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  if (FORMULA_PREFIX.test(text)) {
    text = `'${text}`;
  }
  return text;
}

export function toCsv(rows: Array<Array<unknown>>, headers?: string[]): string {
  const lines: string[] = [];
  if (headers?.length) {
    lines.push(headers.map((h) => csvEscape(sanitizeExportCell(h))).join(","));
  }
  for (const row of rows) {
    lines.push(row.map((cell) => csvEscape(sanitizeExportCell(cell))).join(","));
  }
  // BOM helps Excel detect UTF-8 (Hangul / Indonesian)
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}

function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Minimal Excel-compatible SpreadsheetML workbook (XML).
 * Opens in Excel / LibreOffice without a binary XLSX dependency.
 */
export function toSpreadsheetMl(input: {
  sheetName?: string;
  headers: string[];
  rows: Array<Array<unknown>>;
}): string {
  const sheetName = xmlEscape(input.sheetName ?? "Data");
  const headerRow = `<Row>${input.headers
    .map((h) => `<Cell><Data ss:Type="String">${xmlEscape(sanitizeExportCell(h))}</Data></Cell>`)
    .join("")}</Row>`;
  const body = input.rows
    .map((row) => {
      const cells = row
        .map((cell) => {
          const text = sanitizeExportCell(cell);
          const isNumber = typeof cell === "number" && Number.isFinite(cell) && !FORMULA_PREFIX.test(String(cell));
          if (isNumber) {
            return `<Cell><Data ss:Type="Number">${cell}</Data></Cell>`;
          }
          return `<Cell><Data ss:Type="String">${xmlEscape(text)}</Data></Cell>`;
        })
        .join("");
      return `<Row>${cells}</Row>`;
    })
    .join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
 <Worksheet ss:Name="${sheetName}">
  <Table>
   ${headerRow}
   ${body}
  </Table>
 </Worksheet>
</Workbook>
`;
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export type ExportFormat = "csv" | "xlsx" | "pdf";

export function exportContentType(format: ExportFormat): string {
  if (format === "csv") return "text/csv; charset=utf-8";
  if (format === "pdf") return "application/pdf";
  return "application/vnd.ms-excel; charset=utf-8";
}

export function exportExtension(format: ExportFormat): string {
  if (format === "csv") return "csv";
  if (format === "pdf") return "pdf";
  return "xls";
}

export function buildExportBody(
  format: ExportFormat,
  headers: string[],
  rows: Array<Array<unknown>>,
  sheetName?: string,
): string {
  if (format === "csv") return toCsv(rows, headers);
  return toSpreadsheetMl({ headers, rows, sheetName });
}
