"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { cn } from "@/lib/utils";
import { buttonClassName } from "@/components/ui/button";

const links = [
  { href: "/admin", label: "Ringkasan", exact: true },
  { href: "/admin/recap", label: "Rekap" },
  { href: "/admin/results", label: "Hasil ujian" },
  { href: "/admin/members", label: "Anggota" },
  { href: "/admin/analysis", label: "Analisis soal" },
  { href: "/admin/visitors", label: "Pengunjung" },
  { href: "/admin/announcements", label: "Pengumuman" },
  { href: "/admin/activity", label: "Log aktivitas" },
  { href: "/admin/questions", label: "Soal" },
  { href: "/admin/packages", label: "Paket" },
  { href: "/admin/categories", label: "Kategori" },
  { href: "/admin/media", label: "Media" },
  { href: "/admin/questions/import", label: "Impor CSV" },
  { href: "/admin/settings", label: "Pengaturan" },
] as const;

export function AdminShell({
  userName,
  children,
}: {
  userName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const titleId = useId();

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const nav = (
    <nav aria-label="Menu administrator" className="space-y-1">
      {links.map((link) => {
        const exact = "exact" in link && link.exact;
        const active = exact ? pathname === link.href : pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={() => setOpen(false)}
            className={cn(
              "flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition",
              active ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 sm:px-6 lg:flex-row lg:gap-8">
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <div>
          <p className="text-sm font-semibold text-primary">Administrator</p>
          <p className="text-sm text-muted-foreground">{userName}</p>
        </div>
        <button
          type="button"
          className={buttonClassName({ variant: "outline", size: "sm" })}
          aria-expanded={open}
          aria-controls="admin-drawer"
          onClick={() => setOpen(true)}
        >
          Menu
        </button>
      </div>

      <aside className="hidden w-56 shrink-0 lg:block">
        <div className="sticky top-24 space-y-4 rounded-2xl border border-border bg-card p-4 shadow-soft animate-slide-in">
          <div>
            <p className="text-sm font-semibold text-primary">Administrator</p>
            <p className="mt-1 text-sm text-muted-foreground">{userName}</p>
          </div>
          {nav}
        </div>
      </aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-labelledby={titleId}>
          <button type="button" className="absolute inset-0 bg-black/50" aria-label="Tutup menu" onClick={() => setOpen(false)} />
          <div id="admin-drawer" className="absolute inset-y-0 left-0 flex w-[min(20rem,88vw)] flex-col gap-4 bg-card p-5 shadow-soft animate-slide-in">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p id={titleId} className="font-semibold">Menu admin</p>
                <p className="text-sm text-muted-foreground">{userName}</p>
              </div>
              <button type="button" className={buttonClassName({ variant: "ghost", size: "sm" })} onClick={() => setOpen(false)}>
                Tutup
              </button>
            </div>
            {nav}
          </div>
        </div>
      ) : null}

      <div className="min-w-0 flex-1 animate-fade-up">{children}</div>
    </div>
  );
}
