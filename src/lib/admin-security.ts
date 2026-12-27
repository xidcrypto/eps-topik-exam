/** Pure admin-security checks. Server actions call these; tests cover them without a database. */

export const BULK_DELETE_PHRASE = "HAPUS";

const REDACTED = "[redacted]";
const SECRET_KEY = /(password|passwd|secret|token|hash|authorization|cookie|api[-_]?key|credential)/i;

export function typedDeleteConfirmed(phrase: string) {
  return phrase === BULK_DELETE_PHRASE;
}

export function deactivationDecision(input: {
  isSelf: boolean;
  role: "member" | "admin";
  currentlyActive: boolean;
  nextActive: boolean;
  /** Active admins other than the target. */
  otherActiveAdmins: number;
}): { ok: true } | { ok: false; message: string } {
  if (input.isSelf && !input.nextActive) {
    return { ok: false, message: "Anda tidak dapat menonaktifkan akun sendiri." };
  }
  if (input.role === "admin" && input.currentlyActive && !input.nextActive && input.otherActiveAdmins < 1) {
    return { ok: false, message: "Admin terakhir yang aktif tidak dapat dinonaktifkan." };
  }
  return { ok: true };
}

/** Replace secret fields and Argon2 strings. Does not mutate the input. */
export function redactAuditMeta<T>(value: T): T {
  return walk(value) as T;
}

function walk(value: unknown, key?: string): unknown {
  if (key && SECRET_KEY.test(key)) return REDACTED;
  if (typeof value === "string") {
    return value.includes("$argon2") ? REDACTED : value;
  }
  if (Array.isArray(value)) return value.map((item) => walk(item));
  if (value instanceof Date) return value;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [childKey, child] of Object.entries(value as Record<string, unknown>)) {
      out[childKey] = walk(child, childKey);
    }
    return out;
  }
  return value;
}
