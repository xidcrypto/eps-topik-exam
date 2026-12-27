import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { pageMetadata } from "@/lib/seo";
import { getCurrentUser } from "@/server/auth/session";

export const metadata = pageMetadata({
  title: "Masuk",
  description: "Masuk ke akun latihan EPS-TOPIK Anda.",
  path: "/login",
  index: false,
});

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "admin" ? "/admin" : "/dashboard");
  return (
    <div className="mx-auto w-full max-w-md px-4 py-10 sm:px-6">
      <section className="surface-card animate-fade-up space-y-6 p-6 sm:p-8">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">Masuk ke akun</h1>
          <p className="text-muted-foreground">Lanjutkan persiapan bahasa Korea Anda.</p>
        </div>
        <AuthForm mode="login" />
      </section>
    </div>
  );
}
