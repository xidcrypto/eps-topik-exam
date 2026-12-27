import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getCurrentUser } from "@/server/auth/session";
import { isRegistrationOpen } from "@/server/auth/service";

export const metadata = { title: "Daftar" };

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "admin" ? "/admin" : "/dashboard");
  const open = await isRegistrationOpen();
  return <section className="mx-auto max-w-md space-y-6"><h1 className="text-3xl font-bold">Buat akun belajar</h1>{open ? <AuthForm mode="register" /> : <><p role="status">Pendaftaran sedang ditutup. Silakan kembali nanti.</p><Link className="inline-flex min-h-11 items-center text-primary underline" href="/login">Sudah punya akun? Masuk</Link></>}</section>;
}
