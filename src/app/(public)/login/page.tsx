import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";
import { pageMetadata } from "@/lib/seo";
import { getCurrentUser, homePathForRole } from "@/server/auth/session";
import { getAppSettings, getSettingsGroup } from "@/server/services/settings";

export const metadata = pageMetadata({
  title: "Masuk",
  description: "Masuk ke akun latihan EPS-TOPIK Anda.",
  path: "/login",
  index: false,
});

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(homePathForRole(user.role));
  const [accounts, settings] = await Promise.all([getSettingsGroup("accounts"), getAppSettings()]);

  return (
    <AuthShell
      title={accounts.loginTitle}
      subtitle={accounts.loginSubtitle}
      sideNote={settings.general.disclaimer}
      media={
        accounts.loginImageMediaId ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/media/${accounts.loginImageMediaId}`}
            alt=""
            className="max-h-44 w-full rounded-xl object-cover"
          />
        ) : null
      }
    >
      <AuthForm mode="login" />
    </AuthShell>
  );
}
