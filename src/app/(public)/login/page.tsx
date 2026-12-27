import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getCurrentUser } from "@/server/auth/session";

export const metadata = { title: "Masuk" };

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "admin" ? "/admin" : "/dashboard");
  return <section className="mx-auto max-w-md space-y-6"><h1 className="text-3xl font-bold">Masuk ke akun</h1><p className="text-muted-foreground">Lanjutkan persiapan bahasa Korea Anda.</p><AuthForm mode="login" /></section>;
}
