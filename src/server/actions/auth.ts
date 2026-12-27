"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { AuthFormState } from "@/lib/validation/auth";
import { hasTrustedOrigin } from "@/server/auth/origin";
import { loginAccount, registerAccount } from "@/server/auth/service";
import { endCurrentSession, getCurrentUser, homePathForRole, setSessionCookie } from "@/server/auth/session";
import { SESSION_COOKIE } from "@/server/auth/tokens";
import { listActiveAttemptsForUser } from "@/server/services/exam";

async function authenticate(kind: "login" | "register", formData: FormData): Promise<AuthFormState> {
  if (!(await hasTrustedOrigin())) {
    return { message: "Permintaan tidak valid. Muat ulang halaman dan coba lagi." };
  }
  let destination: string;
  try {
    const previousToken = (await cookies()).get(SESSION_COOKIE)?.value;
    const input = {
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
    };
    const result = await (kind === "login"
      ? loginAccount(input, previousToken)
      : registerAccount(input, previousToken));
    if (!result.ok) return result.state;
    await setSessionCookie(result.token, result.expiresAt);
    destination = homePathForRole(result.role);
  } catch {
    console.error("Authentication request failed.");
    return { message: "Layanan sedang tidak tersedia. Silakan coba lagi." };
  }
  redirect(destination);
}

export async function loginAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  return authenticate("login", formData);
}

export async function registerAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  return authenticate("register", formData);
}

export async function logoutAction() {
  if (!(await hasTrustedOrigin())) throw new Error("Permintaan tidak valid.");
  const user = await getCurrentUser();
  if (user) {
    const active = await listActiveAttemptsForUser(user.id);
    if (active[0]) {
      redirect(`/exam/${active[0].id}`);
    }
  }
  await endCurrentSession();
  redirect("/login");
}
