import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  applyMapping,
  parseXlsxMatrix,
  previewMappedRecords,
  sheetMatrixFromXml,
  suggestMapping,
  tableFromMatrix,
} from "@/lib/import-sheet";

function crc32(buffer: Buffer) {
  let crc = ~0;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return ~crc >>> 0;
}

function zipStored(files: Array<{ name: string; data: Buffer; method?: 0 | 8 }>) {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const file of files) {
    const method = file.method ?? 0;
    const data = method === 8 ? deflateRawSync(file.data) : file.data;
    const name = Buffer.from(file.name);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(method, 8);
    local.writeUInt32LE(crc32(file.data), 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(file.data.length, 22);
    local.writeUInt16LE(name.length, 26);
    const localHeader = Buffer.concat([local, name, data]);
    locals.push(localHeader);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(method, 10);
    central.writeUInt32LE(crc32(file.data), 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(file.data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(Buffer.concat([central, name]));
    offset += localHeader.length;
  }
  const directory = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(directory.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, eocd]);
}

describe("spreadsheet import", () => {
  it("reads shared strings and cached formula values from xlsx xml", () => {
    const strings = sharedFixture();
    const matrix = sheetMatrixFromXml(`
      <sheetData>
        <row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="inlineStr"><is><t>kunci</t></is></c></row>
        <row r="2"><c r="A2"><f>1+1</f><v>2</v></c><c r="B2" t="s"><v>1</v></c></row>
      </sheetData>
    `, strings);
    expect(matrix[0]).toEqual(["section", "", "kunci"]);
    expect(matrix[1]?.[0]).toBe("2");
    expect(matrix[1]?.[1]).toBe("질문");
  });

  it("reads a zipped worksheet and suggests column mapping", () => {
    const sheet = `<?xml version="1.0"?>
      <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
        <sheetData>
          <row r="1">
            <c r="A1" t="inlineStr"><is><t>Bagian</t></is></c>
            <c r="B1" t="inlineStr"><is><t>Pertanyaan</t></is></c>
          </row>
          <row r="2">
            <c r="A2" t="inlineStr"><is><t>reading</t></is></c>
            <c r="B2" t="inlineStr"><is><t>질문</t></is></c>
          </row>
        </sheetData>
      </worksheet>`;
    const workbook = `<?xml version="1.0"?>
      <workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
        <sheets><sheet name="Soal" sheetId="1" r:id="rId1"/></sheets>
      </workbook>`;
    const rels = `<?xml version="1.0"?>
      <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
        <Relationship Id="rId1" Type="worksheet" Target="worksheets/sheet1.xml"/>
      </Relationships>`;
    const buffer = zipStored([
      { name: "xl/workbook.xml", data: Buffer.from(workbook), method: 8 },
      { name: "xl/_rels/workbook.xml.rels", data: Buffer.from(rels) },
      { name: "xl/worksheets/sheet1.xml", data: Buffer.from(sheet), method: 8 },
    ]);
    const matrix = parseXlsxMatrix(buffer);
    const table = tableFromMatrix(matrix);
    expect(table.headers).toEqual(["Bagian", "Pertanyaan"]);
    expect(table.rows[0]?.[1]).toBe("질문");
    const mapping = suggestMapping(table.headers);
    expect(mapping.section).toBe(0);
    expect(mapping.prompt).toBe(1);
    const preview = previewMappedRecords(applyMapping(table.rows, { ...mapping, category: 0 }));
    expect(preview.preview?.[0]?.ok).toBe(false);
  });
});

function sharedFixture() {
  return ["section", "질문"];
}
