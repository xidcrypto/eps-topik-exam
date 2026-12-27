"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, registerAction } from "@/server/actions/auth";
import type { AuthFormState } from "@/lib/validation/auth";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const registering = mode === "register";
  const [state, action, pending] = useActionState<AuthFormState, FormData>(
    registering ? registerAction : loginAction,
    {},
  );
  const fields = registering ? (["name", "email", "password"] as const) : (["email", "password"] as const);
  const labels = { name: "Nama lengkap", email: "Email", password: "Kata sandi" };

  return (
    <form action={action} className="space-y-5" aria-label={registering ? "Pendaftaran" : "Masuk"}>
      {fields.map((field) => (
        <div key={field} className="space-y-2">
          <Label htmlFor={field}>{labels[field]}</Label>
          <Input
            id={field}
            name={field}
            required
            type={field === "password" ? "password" : field === "email" ? "email" : "text"}
            autoComplete={
              field === "password"
                ? registering
                  ? "new-password"
                  : "current-password"
                : field === "name"
                  ? "name"
                  : "email"
            }
            minLength={field === "password" ? (registering ? 12 : 1) : field === "name" ? 2 : undefined}
            maxLength={field === "password" ? 128 : field === "name" ? 150 : 254}
            aria-invalid={Boolean(state.errors?.[field]?.length)}
            aria-describedby={
              state.errors?.[field]?.length
                ? `${field}-errors`
                : field === "password" && registering
                  ? "password-hint"
                  : undefined
            }
          />
          {field === "password" && registering ? (
            <p id="password-hint" className="text-sm text-muted-foreground">
              Gunakan 12–128 karakter. Frasa sandi yang panjang lebih mudah diingat.
            </p>
          ) : null}
          {state.errors?.[field]?.length ? (
            <p id={`${field}-errors`} role="alert" className="text-sm text-destructive">
              {state.errors[field]?.join(" ")}
            </p>
          ) : null}
        </div>
      ))}
      {state.message ? (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {state.message}
        </p>
      ) : null}
      {registering ? (
        <p className="text-sm text-muted-foreground">
          Pelajari penggunaan data Anda di{" "}
          <Link href="/privacy" className="font-medium text-primary underline-offset-4 hover:underline">
            Kebijakan privasi
          </Link>
          .
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="w-full" size="lg">
        {pending ? "Memproses…" : registering ? "Buat akun" : "Masuk"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {registering ? "Sudah punya akun? " : "Belum punya akun? "}
        <Link
          href={registering ? "/login" : "/register"}
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          {registering ? "Masuk" : "Daftar"}
        </Link>
      </p>
    </form>
  );
}
