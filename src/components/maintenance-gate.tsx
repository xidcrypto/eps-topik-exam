"use client";

import { usePathname } from "next/navigation";

/**
 * Blocks non-admin browsing while maintenance is on.
 * /login and /admin remain available so admins can sign in and manage the site.
 */
export function MaintenanceGate({
  enabled,
  message,
  isAdmin,
  children,
}: {
  enabled: boolean;
  message: string;
  isAdmin: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/";
  const allowed =
    !enabled ||
    isAdmin ||
    pathname === "/login" ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api/");

  if (allowed) return <>{children}</>;

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-4 px-4 py-20 sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-wide text-warning">Pemeliharaan</p>
      <h1 className="text-3xl font-bold tracking-tight">Situs sementara tidak tersedia</h1>
      <p className="whitespace-pre-wrap text-muted-foreground">{message}</p>
      <p className="text-sm text-muted-foreground">
        Administrator dapat masuk melalui halaman masuk untuk mengelola pengaturan.
      </p>
    </div>
  );
}
