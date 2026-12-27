import { createHash, randomBytes } from "node:crypto";

export const SESSION_COOKIE = "eps_session";
/** Fallback when settings cannot be read (e.g. unit tests without DB). */
export const DEFAULT_SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
export const SESSION_LIFETIME_MS = DEFAULT_SESSION_LIFETIME_MS;

export const validSessionToken = (token: string | undefined): token is string =>
  Boolean(token && /^[a-f0-9]{64}$/.test(token));
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function newSession(userId: string, lifetimeMs = DEFAULT_SESSION_LIFETIME_MS) {
  const token = randomBytes(32).toString("hex");
  const createdAt = new Date();
  const expiresAt = new Date(createdAt.getTime() + lifetimeMs);
  return { token, row: { tokenHash: hashToken(token), userId, createdAt, expiresAt } };
}

export function sessionCookieOptions(production: boolean, expires: Date) {
  return { httpOnly: true, secure: production, sameSite: "lax" as const, path: "/", expires };
}
