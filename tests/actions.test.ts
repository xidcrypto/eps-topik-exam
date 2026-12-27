import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
  setCookie: vi.fn(),
  logout: vi.fn(),
  origin: vi.fn(),
  getCurrentUser: vi.fn(),
  listActiveAttempts: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/auth/origin", () => ({ hasTrustedOrigin: mocks.origin }));
vi.mock("@/server/auth/service", () => ({ loginAccount: mocks.login, registerAccount: mocks.register }));
vi.mock("@/server/auth/session", () => ({
  setSessionCookie: mocks.setCookie,
  endCurrentSession: mocks.logout,
  getCurrentUser: mocks.getCurrentUser,
  homePathForRole: (role: "admin" | "member") => (role === "admin" ? "/admin" : "/dashboard"),
}));
vi.mock("@/server/services/exam", () => ({
  listActiveAttemptsForUser: mocks.listActiveAttempts,
}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "old-token" }) }) }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => { throw new Error(`redirect:${url}`); } }));
import { loginAction, logoutAction, registerAction } from "@/server/actions/auth";

describe("authentication action boundaries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.origin.mockResolvedValue(true);
    mocks.getCurrentUser.mockResolvedValue(null);
    mocks.listActiveAttempts.mockResolvedValue([]);
  });
  it("rejects untrusted origins before any credential or session work", async () => {
    mocks.origin.mockResolvedValue(false);
    expect(await loginAction({}, new FormData())).toHaveProperty("message");
    expect(await registerAction({}, new FormData())).toHaveProperty("message");
    await expect(logoutAction()).rejects.toThrow("Permintaan tidak valid");
    expect(mocks.login).not.toHaveBeenCalled();
    expect(mocks.register).not.toHaveBeenCalled();
    expect(mocks.logout).not.toHaveBeenCalled();
  });
  it("never forwards injected roles and only redirects to a server-selected destination", async () => {
    const form = new FormData();
    form.set("email", "student@example.invalid");
    form.set("password", "long test passphrase");
    form.set("role", "admin");
    form.set("redirect", "https://untrusted.example");
    const expires = new Date();
    mocks.register.mockResolvedValue({ ok: true, token: "fresh", expiresAt: expires, role: "member" });
    await expect(registerAction({}, form)).rejects.toThrow("redirect:/dashboard");
    expect(mocks.register).toHaveBeenCalledWith({ name: null, email: "student@example.invalid", password: "long test passphrase" }, "old-token");
    expect(mocks.setCookie).toHaveBeenCalledWith("fresh", expires);
  });
  it("returns only safe validation errors on failed login", async () => {
    mocks.login.mockResolvedValue({ ok: false, state: { message: "Kredensial tidak valid." } });
    expect(await loginAction({}, new FormData())).toEqual({ message: "Kredensial tidak valid." });
    expect(mocks.setCookie).not.toHaveBeenCalled();
  });
  it("revokes the session and redirects on logout", async () => {
    await expect(logoutAction()).rejects.toThrow("redirect:/login");
    expect(mocks.logout).toHaveBeenCalledOnce();
  });
});
