import { beforeEach, describe, expect, it, vi } from "vitest";

const { findSessionUser, revokeSession, jar } = vi.hoisted(() => ({
  findSessionUser: vi.fn(), revokeSession: vi.fn(), jar: { get: vi.fn(), set: vi.fn(), delete: vi.fn() },
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/env", () => ({ env: { NODE_ENV: "production", APP_URL: "https://exam.example" } }));
vi.mock("@/server/auth/service", () => ({ findSessionUser, revokeSession }));
vi.mock("next/headers", () => ({ cookies: async () => jar }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => { throw new Error(`redirect:${url}`); } }));

import { endCurrentSession, requireAdmin, requireUser, setSessionCookie } from "@/server/auth/session";

describe("server-side access guards", () => {
  beforeEach(() => { vi.clearAllMocks(); jar.get.mockReturnValue({ value: "caller-token" }); });
  it("redirects anonymous requests to login", async () => {
    findSessionUser.mockResolvedValue(null);
    await expect(requireUser()).rejects.toThrow("redirect:/login");
    await expect(requireAdmin()).rejects.toThrow("redirect:/login");
  });
  it("rejects students from the admin boundary", async () => {
    findSessionUser.mockResolvedValue({ id: "student", role: "student" });
    await expect(requireAdmin()).rejects.toThrow("redirect:/dashboard");
  });
  it("reads the current role on every call instead of trusting a cached/cookie role", async () => {
    findSessionUser.mockResolvedValueOnce({ id: "admin", role: "admin" }).mockResolvedValueOnce({ id: "admin", role: "student" });
    expect(await requireAdmin()).toEqual({ id: "admin", role: "admin" });
    await expect(requireAdmin()).rejects.toThrow("redirect:/dashboard");
    expect(findSessionUser).toHaveBeenCalledTimes(2);
  });
  it("revokes the caller session before clearing the cookie", async () => {
    await endCurrentSession();
    expect(revokeSession).toHaveBeenCalledWith("caller-token");
    expect(jar.delete).toHaveBeenCalledWith("eps_session");
  });
  it("issues a secure httpOnly production cookie", async () => {
    const expires = new Date();
    await setSessionCookie("new-token", expires);
    expect(jar.set).toHaveBeenCalledWith("eps_session", "new-token", { httpOnly: true, secure: true, sameSite: "lax", path: "/", expires });
  });
});
