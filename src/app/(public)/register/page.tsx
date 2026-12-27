import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { pageMetadata } from "@/lib/seo";
import { getCurrentUser, homePathForRole } from "@/server/auth/session";
import { isRegistrationOpen } from "@/server/auth/service";

export const metadata = pageMetadata({
  title: "Daftar",
  description: "Buat akun latihan EPS-TOPIK untuk calon pekerja Indonesia.",
  path: "/register",
  index: false,
});

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect(homePathForRole(user.role));
  const open = await isRegistrationOpen();
  return (
    <div className="mx-auto w-full max-w-md px-4 py-10 sm:px-6">
      <section className="surface-card animate-fade-up space-y-6 p-6 sm:p-8">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">Buat akun belajar</h1>
          <p className="text-muted-foreground" role={open ? undefined : "status"}>
            {open
              ? "Daftar dengan email dan kata sandi yang kuat. Akun baru adalah anggota (bukan admin)."
              : "Pendaftaran sedang ditutup. Silakan kembali nanti atau hubungi administrator."}
          </p>
        </div>
        {open ? <AuthForm mode="register" /> : null}
      </section>
    </div>
  );
}
