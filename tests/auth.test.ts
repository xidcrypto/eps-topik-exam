import { describe, expect, it } from "vitest";
import { registrationSchema } from "@/lib/validation/auth";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { hashToken, newSession, sessionCookieOptions, validSessionToken } from "@/server/auth/tokens";

describe("authentication primitives", () => {
  it("normalizes identity without trimming passwords or accepting an injected role", () => {
    const data = registrationSchema.parse({ name: "  Siswa  ", email: "  STUDENT@example.com ", password: "  a long passphrase  ", role: "admin" });
    expect(data).toEqual({ name: "Siswa", email: "student@example.com", password: "  a long passphrase  " });
    expect(registrationSchema.safeParse({ ...data, password: "short" }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...data, password: "x".repeat(129) }).success).toBe(false);
  });
  it("uses salted Argon2id and rejects mismatched or malformed hashes", async () => {
    const encoded = await hashPassword("a long test password");
    expect(encoded).toMatch(/^\$argon2id\$/);
    expect(await hashPassword("a long test password")).not.toBe(encoded);
    expect(await verifyPassword(encoded, "a long test password")).toBe(true);
    expect(await verifyPassword(encoded, "wrong password")).toBe(false);
    expect(await verifyPassword("invalid", "password")).toBe(false);
  });
  it("stores only hashes of unique random tokens", () => {
    const session = newSession("student-id");
    expect(validSessionToken(session.token)).toBe(true);
    expect(newSession("student-id").token).not.toBe(session.token);
    expect(session.row.tokenHash).toBe(hashToken(session.token));
    expect(session.row.tokenHash).not.toBe(session.token);
    expect(validSessionToken("forged-token")).toBe(false);
    expect(validSessionToken(undefined)).toBe(false);
  });
  it("sets host-only httpOnly cookies and requires HTTPS in production", () => {
    const options = sessionCookieOptions(true, new Date());
    expect(options).toMatchObject({ httpOnly: true, secure: true, sameSite: "lax", path: "/" });
    expect(options).not.toHaveProperty("domain");
    expect(sessionCookieOptions(false, new Date()).secure).toBe(false);
  });
});
