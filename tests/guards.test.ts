import { beforeEach, describe, expect, it, vi } from "vitest";

const findSessionUser = vi.fn();
const cookiesGet = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: cookiesGet, delete: vi.fn(), set: vi.fn() }),
}));

vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
  forbidden: () => {
    throw new Error("forbidden:403");
  },
}));

vi.mock("@/server/auth/service", () => ({
  findSessionUser: (...args: unknown[]) => findSessionUser(...args),
  revokeSession: vi.fn(),
}));

vi.mock("@/lib/env", () => ({
  env: { NODE_ENV: "test", APP_URL: "http://127.0.0.1:3000" },
}));

import { endCurrentSession, requireAdmin, requireUser } from "@/server/auth/session";

describe("session guards", () => {
  beforeEach(() => {
    findSessionUser.mockReset();
    cookiesGet.mockReset();
    cookiesGet.mockReturnValue({ value: "a".repeat(64) });
  });

  it("redirects anonymous requests to login", async () => {
    findSessionUser.mockResolvedValue(null);
    await expect(requireUser()).rejects.toThrow("redirect:/login");
    await expect(requireAdmin()).rejects.toThrow("redirect:/login");
  });

  it("rejects members from the admin boundary with 403", async () => {
    findSessionUser.mockResolvedValue({ id: "member", role: "member" });
    await expect(requireAdmin()).rejects.toThrow("forbidden:403");
  });

  it("reads the current role on every call instead of trusting a cached/cookie role", async () => {
    findSessionUser
      .mockResolvedValueOnce({ id: "admin", role: "admin" })
      .mockResolvedValueOnce({ id: "admin", role: "member" });
    expect(await requireAdmin()).toEqual({ id: "admin", role: "admin" });
    await expect(requireAdmin()).rejects.toThrow("forbidden:403");
  });

  it("can end the current session", async () => {
    cookiesGet.mockReturnValue({ value: "b".repeat(64) });
    await endCurrentSession();
  });
});
