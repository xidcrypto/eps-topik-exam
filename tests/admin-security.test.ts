import { describe, expect, it } from "vitest";
import {
  BULK_DELETE_PHRASE,
  deactivationDecision,
  redactAuditMeta,
  typedDeleteConfirmed,
} from "@/lib/admin-security";

describe("last admin protection", () => {
  it("blocks self deactivation even when other admins remain", () => {
    expect(deactivationDecision({
      isSelf: true,
      role: "admin",
      currentlyActive: true,
      nextActive: false,
      otherActiveAdmins: 2,
    })).toEqual({ ok: false, message: "Anda tidak dapat menonaktifkan akun sendiri." });
  });

  it("blocks deactivating the last active admin", () => {
    expect(deactivationDecision({
      isSelf: false,
      role: "admin",
      currentlyActive: true,
      nextActive: false,
      otherActiveAdmins: 0,
    })).toEqual({ ok: false, message: "Admin terakhir yang aktif tidak dapat dinonaktifkan." });
  });

  it("allows deactivating another admin when one active admin remains", () => {
    expect(deactivationDecision({
      isSelf: false,
      role: "admin",
      currentlyActive: true,
      nextActive: false,
      otherActiveAdmins: 1,
    })).toEqual({ ok: true });
  });

  it("allows member deactivation and reactivation", () => {
    expect(deactivationDecision({
      isSelf: false,
      role: "member",
      currentlyActive: true,
      nextActive: false,
      otherActiveAdmins: 0,
    })).toEqual({ ok: true });
    expect(deactivationDecision({
      isSelf: false,
      role: "admin",
      currentlyActive: false,
      nextActive: true,
      otherActiveAdmins: 0,
    })).toEqual({ ok: true });
  });
});

describe("typed bulk delete", () => {
  it("accepts only the exact phrase", () => {
    expect(BULK_DELETE_PHRASE).toBe("HAPUS");
    expect(typedDeleteConfirmed("HAPUS")).toBe(true);
    expect(typedDeleteConfirmed("hapus")).toBe(false);
    expect(typedDeleteConfirmed("HAPUS ")).toBe(false);
    expect(typedDeleteConfirmed("")).toBe(false);
  });
});

describe("audit redaction", () => {
  it("redacts secret keys and argon2 strings without mutating the input", () => {
    const input = {
      email: "a@b.c",
      password: "secret-value",
      passwordHash: "$argon2id$v=19$m=1",
      tokenHash: "abc",
      deviceToken: "tok",
      sessionToken: "sess",
      before: { active: true, note: "leftover $argon2id$v=19$x" },
      after: { active: false },
    };
    const snapshot = structuredClone(input);
    const redacted = redactAuditMeta(input);

    expect(input).toEqual(snapshot);
    expect(redacted.email).toBe("a@b.c");
    expect(redacted.password).toBe("[redacted]");
    expect(redacted.passwordHash).toBe("[redacted]");
    expect(redacted.tokenHash).toBe("[redacted]");
    expect(redacted.deviceToken).toBe("[redacted]");
    expect(redacted.sessionToken).toBe("[redacted]");
    expect(redacted.before).toEqual({ active: true, note: "[redacted]" });
    expect(redacted.after).toEqual({ active: false });
    expect(JSON.stringify(redacted)).not.toContain("$argon2");
    expect(JSON.stringify(redacted)).not.toContain("secret-value");
  });

  it("redacts nested arrays and leaves empty meta alone", () => {
    expect(redactAuditMeta(null)).toBeNull();
    expect(redactAuditMeta([{ title: "ok", cookie: "a=b" }])).toEqual([
      { title: "ok", cookie: "[redacted]" },
    ]);
  });
});
