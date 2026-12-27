"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, History, LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", label: "Dasbor", icon: LayoutDashboard, exact: true },
  { href: "/practice", label: "Latihan", icon: BookOpen },
  { href: "/history", label: "Riwayat", icon: History },
];

export function MemberNav() {
  const pathname = usePathname() || "/";
  if (pathname.startsWith("/exam/")) return null;

  return (
    <nav
      aria-label="Navigasi peserta"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 shadow-[var(--shadow-sm)] backdrop-blur-xl lg:hidden"
      style={{ viewTransitionName: "member-nav", paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto grid w-full max-w-lg grid-cols-3">
        {items.map((item) => {
          const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                prefetch
                transitionTypes={[active ? "nav-back" : "nav-forward"]}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-semibold",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                <Icon className="h-5 w-5" aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
