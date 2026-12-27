"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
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
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AdminCommandPalette } from "@/components/admin/command-palette";
import { buttonClassName } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Tooltip } from "@/components/ui/tooltip";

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
                  <Tooltip label={item.label} className={opts.compact ? undefined : "contents"}>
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
                  </Tooltip>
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
        <div className="flex gap-2">
          <button
            type="button"
            className={buttonClassName({ variant: "outline", size: "sm" })}
            onClick={() => window.dispatchEvent(new Event("eps-command-palette"))}
          >
            Cari
          </button>
          <button
            type="button"
            className={buttonClassName({ variant: "outline", size: "sm" })}
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <Menu className="h-4 w-4" aria-hidden />
            Menu
          </button>
        </div>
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
              onClick={() => window.dispatchEvent(new Event("eps-command-palette"))}
              aria-label="Buka palet perintah"
              title="Ctrl+K"
            >
              <span className="text-xs font-semibold">⌘K</span>
            </button>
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

      <Drawer open={drawerOpen} onOpenChange={setDrawerOpen} title="Menu admin" className="lg:hidden">
        <p className="text-sm text-muted-foreground">{userName}</p>
        {nav({ onNavigate: () => setDrawerOpen(false) })}
      </Drawer>
      <AdminCommandPalette
        items={groups.flatMap((group) => group.items.map((item) => ({ href: item.href, label: item.label, group: group.title })))}
      />

      <div className="min-w-0 flex-1 animate-fade-up">{children}</div>
    </div>
  );
}
