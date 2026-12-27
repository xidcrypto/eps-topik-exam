import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { pageMetadata } from "@/lib/seo";
import { getCurrentUser, homePathForRole } from "@/server/auth/session";
import { getSettingsGroup } from "@/server/services/settings";

export const metadata = pageMetadata({
  title: "Masuk",
  description: "Masuk ke akun latihan EPS-TOPIK Anda.",
  path: "/login",
  index: false,
});

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(homePathForRole(user.role));
  const accounts = await getSettingsGroup("accounts");

  return (
    <div className="mx-auto w-full max-w-md px-4 py-10 sm:px-6">
      <section className="surface-card animate-fade-up space-y-6 p-6 sm:p-8">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">{accounts.loginTitle}</h1>
          <p className="text-muted-foreground">{accounts.loginSubtitle}</p>
        </div>
        {accounts.loginImageMediaId ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/media/${accounts.loginImageMediaId}`}
            alt=""
            className="max-h-40 w-full rounded-xl object-cover"
          />
        ) : null}
        <AuthForm mode="login" />
      </section>
    </div>
  );
}
