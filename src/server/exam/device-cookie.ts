import "server-only";
import { cookies } from "next/headers";
import { randomBytes } from "node:crypto";
import { env } from "@/lib/env";
import { DEVICE_TOKEN_COOKIE } from "@/lib/exam-lock";
import { hashToken } from "@/server/auth/tokens";

const TOKEN_RE = /^[a-f0-9]{64}$/;

/** Cookie value: attemptId.rawToken (raw never stored server-side). */
export function parseDeviceCookie(value: string | undefined): { attemptId: string; token: string } | null {
  if (!value) return null;
  const dot = value.indexOf(".");
  if (dot <= 0) return null;
  const attemptId = value.slice(0, dot);
  const token = value.slice(dot + 1);
  if (!/^[0-9a-f-]{36}$/i.test(attemptId) || !TOKEN_RE.test(token)) return null;
  return { attemptId, token };
}

export function deviceCookieName() {
  return DEVICE_TOKEN_COOKIE;
}

export async function readDeviceCookie() {
  const jar = await cookies();
  return parseDeviceCookie(jar.get(DEVICE_TOKEN_COOKIE)?.value);
}

export async function setDeviceCookie(attemptId: string, token: string, maxAgeSeconds = 60 * 60 * 12) {
  const jar = await cookies();
  const secure = env.NODE_ENV === "production" || env.APP_URL.startsWith("https:");
  jar.set(DEVICE_TOKEN_COOKIE, `${attemptId}.${token}`, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeSeconds,
  });
}

export async function clearDeviceCookie() {
  const jar = await cookies();
  jar.delete(DEVICE_TOKEN_COOKIE);
}

export function newDeviceToken() {
  const token = randomBytes(32).toString("hex");
  return { token, hash: hashToken(token) };
}

export function hashDeviceToken(token: string) {
  return hashToken(token);
}
