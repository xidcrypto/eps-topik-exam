import { inflateRawSync } from "node:zlib";

const EOCD_SIG = 0x06054b50;
const CENTRAL_SIG = 0x02014b50;
const LOCAL_SIG = 0x04034b50;

export type ZipLimits = {
  entries: number;
  uncompressedBytes: number;
};

const DEFAULT_LIMITS: ZipLimits = {
  entries: 64,
  uncompressedBytes: 8 * 1024 * 1024,
};

/** Read a non-ZIP64 archive. Used for admin spreadsheet import, with size caps. */
export function readZipEntries(buffer: Buffer, limits: ZipLimits = DEFAULT_LIMITS) {
  const eocd = findEocd(buffer);
  if (eocd < 0) throw new Error("ZIP_INVALID");
  const count = buffer.readUInt16LE(eocd + 10);
  const directoryOffset = buffer.readUInt32LE(eocd + 16);
  if (count > limits.entries || directoryOffset >= buffer.length) throw new Error("ZIP_TOO_MANY");

  const files = new Map<string, Buffer>();
  let offset = directoryOffset;
  let uncompressed = 0;
  for (let index = 0; index < count; index += 1) {
    if (offset + 46 > buffer.length || buffer.readUInt32LE(offset) !== CENTRAL_SIG) throw new Error("ZIP_INVALID");
    const method = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.subarray(offset + 46, offset + 46 + nameLength).toString("utf8").replaceAll("\\", "/");
    offset += 46 + nameLength + extraLength + commentLength;
    if (!name || name.endsWith("/")) continue;
    const data = readLocal(buffer, localOffset, method, compressedSize);
    uncompressed += data.length;
    if (uncompressed > limits.uncompressedBytes) throw new Error("ZIP_TOO_LARGE");
    files.set(name, data);
  }
  return files;
}

function findEocd(buffer: Buffer) {
  const min = Math.max(0, buffer.length - 22 - 65_535);
  for (let index = buffer.length - 22; index >= min; index -= 1) {
    if (buffer.readUInt32LE(index) === EOCD_SIG) return index;
  }
  return -1;
}

function readLocal(buffer: Buffer, localOffset: number, method: number, compressedSize: number) {
  if (localOffset + 30 > buffer.length || buffer.readUInt32LE(localOffset) !== LOCAL_SIG) throw new Error("ZIP_INVALID");
  const nameLength = buffer.readUInt16LE(localOffset + 26);
  const extraLength = buffer.readUInt16LE(localOffset + 28);
  const start = localOffset + 30 + nameLength + extraLength;
  const compressed = buffer.subarray(start, start + compressedSize);
  if (compressed.length !== compressedSize) throw new Error("ZIP_INVALID");
  if (method === 0) return Buffer.from(compressed);
  if (method === 8) return inflateRawSync(compressed);
  throw new Error("ZIP_UNSUPPORTED");
}
