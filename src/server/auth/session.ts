import "server-only";
import { cookies } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { env } from "@/lib/env";
import { findSessionUser, revokeSession } from "./service";
import { SESSION_COOKIE, sessionCookieOptions } from "./tokens";

export async function getCurrentUser() {
  return findSessionUser((await cookies()).get(SESSION_COOKIE)?.value);
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Require an administrator. Members receive HTTP 403. */
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "admin") forbidden();
  return user;
}

export async function setSessionCookie(token: string, expiresAt: Date) {
  (await cookies()).set(
    SESSION_COOKIE,
    token,
    sessionCookieOptions(env.NODE_ENV === "production" || env.APP_URL.startsWith("https:"), expiresAt),
  );
}

export async function endCurrentSession() {
  const jar = await cookies();
  await revokeSession(jar.get(SESSION_COOKIE)?.value);
  jar.delete(SESSION_COOKIE);
}

export function homePathForRole(role: "admin" | "member") {
  return role === "admin" ? "/admin" : "/dashboard";
}
