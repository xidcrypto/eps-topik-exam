import { argon2id, hash, verify } from "argon2";
import { randomBytes } from "node:crypto";

export function hashPassword(password: string) {
  return hash(password, { type: argon2id, memoryCost: 65536, timeCost: 3, parallelism: 1 });
}

export async function verifyPassword(encoded: string, password: string) {
  try { return await verify(encoded, password); } catch { return false; }
}

let dummyHash: Promise<string> | undefined;
export function getDummyPasswordHash() {
  // Unknown accounts still incur password verification; no hardcoded credential.
  return dummyHash ??= hashPassword(randomBytes(32).toString("hex"));
}
