import { createHash, randomBytes } from "node:crypto";

export const SESSION_COOKIE = "eps_session";
export const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
export const validSessionToken = (token: string | undefined): token is string => Boolean(token && /^[a-f0-9]{64}$/.test(token));
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function newSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const createdAt = new Date();
  const expiresAt = new Date(createdAt.getTime() + SESSION_LIFETIME_MS);
  return { token, row: { tokenHash: hashToken(token), userId, createdAt, expiresAt } };
}

export function sessionCookieOptions(production: boolean, expires: Date) {
  return { httpOnly: true, secure: production, sameSite: "lax" as const, path: "/", expires };
}
