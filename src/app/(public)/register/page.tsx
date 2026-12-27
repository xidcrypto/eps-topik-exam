import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { pageMetadata } from "@/lib/seo";
import { getCurrentUser, homePathForRole } from "@/server/auth/session";
import { isRegistrationOpen } from "@/server/auth/service";
import { getAppSettings } from "@/server/services/settings";

export const metadata = pageMetadata({
  title: "Daftar",
  description: "Buat akun latihan EPS-TOPIK untuk calon pekerja Indonesia.",
  path: "/register",
  index: false,
});

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect(homePathForRole(user.role));
  const [open, settings] = await Promise.all([isRegistrationOpen(), getAppSettings()]);

  return (
    <AuthShell
      title="Buat akun belajar"
      subtitle={
        open
          ? "Daftar dengan email dan kata sandi yang kuat. Akun baru adalah anggota (bukan admin)."
          : "Pendaftaran sedang ditutup. Silakan kembali nanti atau hubungi administrator."
      }
      sideNote={settings.general.disclaimer}
    >
      {open ? (
        <AuthForm mode="register" />
      ) : (
        <p role="status" className="rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
          Formulir pendaftaran tidak tersedia saat ini. Jika Anda sudah punya akun, silakan masuk.
        </p>
      )}
    </AuthShell>
  );
}
