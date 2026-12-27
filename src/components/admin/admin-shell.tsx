"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import {
  Activity,
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FolderOpen,
  ImageIcon,
  LayoutDashboard,
  Megaphone,
  Settings,
  Shield,
  Users,
} from "lucide-react";
import { adminNav, type AdminNavItem, type AdminNotice } from "@/lib/admin-nav";
import { cn } from "@/lib/utils";
import { AdminCommandPalette } from "@/components/admin/command-palette";
import { AdminHeader } from "@/components/admin/admin-header";
import { buttonClassName } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { Tooltip } from "@/components/ui/tooltip";

const SIDEBAR_KEY = "admin-sidebar-collapsed";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readCollapsed() {
  try {
    return window.localStorage.getItem(SIDEBAR_KEY) === "1";
  } catch {
    return false;
  }
}

function setCollapsed(next: boolean) {
  try {
    window.localStorage.setItem(SIDEBAR_KEY, next ? "1" : "0");
  } catch {
    /* private mode */
  }
  listeners.forEach((listener) => listener());
}

const icons: Record<string, React.ComponentType<{ className?: string }>> = {
  "/admin": LayoutDashboard,
  "/admin/questions": BookOpen,
  "/admin/packages": FolderOpen,
  "/admin/announcements": Megaphone,
  "/admin/media": ImageIcon,
  "/admin/categories": ClipboardList,
  "/admin/members": Users,
  "/admin/results": ClipboardList,
  "/admin/recap": BarChart3,
  "/admin/visitors": Shield,
  "/admin/analysis": Activity,
  "/admin/settings": Settings,
  "/admin/admins": Shield,
  "/admin/activity": Activity,
};

function isActive(pathname: string, item: AdminNavItem) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function AdminShell({
  userName,
  userEmail,
  notices,
  children,
}: {
  userName: string;
  userEmail: string;
  notices: AdminNotice[];
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/admin";
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const nav = (opts: { compact?: boolean; onNavigate?: () => void }) => (
    <nav aria-label="Menu administrator" className="space-y-5">
      {adminNav.map((group) => (
        <div key={group.title}>
          {opts.compact ? (
            <div className="mb-1.5 border-t border-border/80" aria-hidden />
          ) : (
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {group.title}
            </p>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = icons[item.href] ?? LayoutDashboard;
              const active = isActive(pathname, item);
              const link = (
                <Link
                  href={item.href}
                  prefetch
                  transitionTypes={[active ? "nav-back" : "nav-forward"]}
                  onClick={opts.onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-[var(--radius-sm)] px-3 text-sm font-medium transition",
                    opts.compact && "justify-center px-2",
                    active ? "bg-primary text-primary-foreground shadow-[var(--shadow-xs)]" : "text-foreground hover:bg-muted",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden />
                  {opts.compact ? <span className="sr-only">{item.label}</span> : <span className="truncate">{item.label}</span>}
                </Link>
              );
              return (
                <li key={item.href}>
                  {opts.compact ? <Tooltip label={item.label}>{link}</Tooltip> : link}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-dvh bg-background">
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 border-r border-border bg-card lg:flex lg:flex-col",
          collapsed ? "w-[4.5rem]" : "w-64",
        )}
        style={{ viewTransitionName: "admin-sidebar" }}
      >
        <div className={cn("flex h-16 items-center gap-2 border-b border-border px-3", collapsed && "justify-center")}>
          {collapsed ? null : (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-primary">EPS-TOPIK</p>
              <p className="truncate text-xs text-muted-foreground">Administrator</p>
            </div>
          )}
          <button
            type="button"
            className={buttonClassName({ variant: "ghost", size: "icon", className: "h-9 w-9" })}
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            aria-pressed={collapsed}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3">{nav({ compact: collapsed })}</div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminHeader
          pathname={pathname}
          userName={userName}
          userEmail={userEmail}
          notices={notices}
          onOpenMenu={() => setDrawerOpen(true)}
        />
        <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">{children}</div>
      </div>

      <Drawer open={drawerOpen} onOpenChange={setDrawerOpen} title="Menu admin" className="lg:hidden">
        <p className="text-sm text-muted-foreground">{userName}</p>
        {nav({ onNavigate: () => setDrawerOpen(false) })}
      </Drawer>
      <AdminCommandPalette
        items={adminNav.flatMap((group) => group.items.map((item) => ({ href: item.href, label: item.label, group: group.title })))}
      />
    </div>
  );
}
