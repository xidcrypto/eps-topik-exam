"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import {
  Activity,
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileUp,
  FolderOpen,
  ImageIcon,
  LayoutDashboard,
  Megaphone,
  Menu,
  Settings,
  Shield,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonClassName } from "@/components/ui/button";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
};

const groups: Array<{ title: string; items: NavItem[] }> = [
  {
    title: "Ikhtisar",
    items: [
      { href: "/admin", label: "Ringkasan", icon: LayoutDashboard, exact: true },
      { href: "/admin/recap", label: "Rekap", icon: BarChart3 },
      { href: "/admin/results", label: "Hasil ujian", icon: ClipboardList },
      { href: "/admin/analysis", label: "Analisis soal", icon: Activity },
    ],
  },
  {
    title: "Pengguna",
    items: [
      { href: "/admin/members", label: "Anggota", icon: Users },
      { href: "/admin/visitors", label: "Pengunjung", icon: Shield },
      { href: "/admin/activity", label: "Log aktivitas", icon: Activity },
    ],
  },
  {
    title: "Konten",
    items: [
      { href: "/admin/questions", label: "Soal", icon: BookOpen },
      { href: "/admin/packages", label: "Paket", icon: FolderOpen },
      { href: "/admin/categories", label: "Kategori", icon: ClipboardList },
      { href: "/admin/media", label: "Media", icon: ImageIcon },
      { href: "/admin/questions/import", label: "Impor CSV", icon: FileUp },
      { href: "/admin/announcements", label: "Pengumuman", icon: Megaphone },
    ],
  },
  {
    title: "Sistem",
    items: [{ href: "/admin/settings", label: "Pengaturan", icon: Settings }],
  },
];

function isActive(pathname: string, item: NavItem) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function AdminShell({
  userName,
  children,
}: {
  userName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const titleId = useId();

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("admin-sidebar-collapsed");
      if (saved === "1") setCollapsed(true);
    } catch {
      /* ignore */
    }
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("admin-sidebar-collapsed", next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const nav = (opts: { compact?: boolean; onNavigate?: () => void }) => (
    <nav aria-label="Menu administrator" className="space-y-5">
      {groups.map((group) => (
        <div key={group.title}>
          {!opts.compact ? (
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {group.title}
            </p>
          ) : (
            <div className="mb-1.5 border-t border-border/80" aria-hidden />
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(pathname, item);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    prefetch
                    transitionTypes={[active ? "nav-back" : "nav-forward"]}
                    title={opts.compact ? item.label : undefined}
                    onClick={opts.onNavigate}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-[var(--radius-sm)] px-3 text-sm font-medium transition",
                      opts.compact && "justify-center px-2",
                      active
                        ? "bg-primary text-primary-foreground shadow-[var(--shadow-xs)]"
                        : "text-foreground hover:bg-muted",
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden />
                    {!opts.compact ? <span className="truncate">{item.label}</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6 sm:px-6 lg:flex-row lg:gap-6">
      {/* Mobile top bar */}
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <div>
          <p className="text-sm font-semibold text-primary">Administrator</p>
          <p className="text-sm text-muted-foreground">{userName}</p>
        </div>
        <button
          type="button"
          className={buttonClassName({ variant: "outline", size: "sm" })}
          aria-expanded={drawerOpen}
          aria-controls="admin-drawer"
          onClick={() => setDrawerOpen(true)}
        >
          <Menu className="h-4 w-4" aria-hidden />
          Menu
        </button>
      </div>

      {/* Desktop sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 transition-[width] duration-200 lg:block",
          collapsed ? "w-[4.5rem]" : "w-60",
        )}
        style={{ viewTransitionName: "admin-sidebar" }}
      >
        <div className="sticky top-24 space-y-4 rounded-[var(--radius-lg)] border border-border bg-card p-3 shadow-[var(--shadow-soft)]">
          <div className={cn("flex items-start gap-2 px-1", collapsed && "justify-center")}>
            {!collapsed ? (
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-primary">Administrator</p>
                <p className="mt-0.5 truncate text-sm text-muted-foreground">{userName}</p>
              </div>
            ) : null}
            <button
              type="button"
              className={buttonClassName({ variant: "ghost", size: "icon", className: "h-9 w-9 shrink-0" })}
              onClick={toggleCollapsed}
              aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
              aria-pressed={collapsed}
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          </div>
          {nav({ compact: collapsed })}
        </div>
      </aside>

      {/* Mobile drawer */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-labelledby={titleId}>
          <button
            type="button"
            className="absolute inset-0 bg-[var(--overlay)]"
            aria-label="Tutup menu"
            onClick={() => setDrawerOpen(false)}
          />
          <div
            id="admin-drawer"
            className="absolute inset-y-0 left-0 flex w-[min(20rem,90vw)] flex-col gap-4 overflow-y-auto bg-card p-5 shadow-[var(--shadow-lift)] animate-slide-in"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p id={titleId} className="font-semibold">
                  Menu admin
                </p>
                <p className="text-sm text-muted-foreground">{userName}</p>
              </div>
              <button
                type="button"
                className={buttonClassName({ variant: "ghost", size: "icon", className: "h-10 w-10" })}
                onClick={() => setDrawerOpen(false)}
                aria-label="Tutup"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {nav({ onNavigate: () => setDrawerOpen(false) })}
          </div>
        </div>
      ) : null}

      <div className="min-w-0 flex-1 animate-fade-up">{children}</div>
    </div>
  );
}
