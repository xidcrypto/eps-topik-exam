"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, History, LayoutDashboard, LogIn, Menu, UserPlus } from "lucide-react";
import { logoutAction } from "@/server/actions/auth";
import { ThemeToggle } from "@/components/theme-toggle";
import { Sheet } from "@/components/ui/sheet";
import { buttonClassName } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/server/auth/service";

const linkClass =
  "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-foreground hover:bg-muted";

export function SiteMenu({ user }: { user: SessionUser | null }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const dashboardHref = user?.role === "admin" ? "/admin" : "/dashboard";

  return (
    <>
      <button
        type="button"
        className={buttonClassName({
          variant: "outline",
          size: "icon",
          className: "h-11 w-11 shrink-0 rounded-xl",
        })}
        aria-label="Menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Menu className="h-5 w-5" aria-hidden />
      </button>
      <Sheet open={open} onOpenChange={setOpen} title="Menu">
        <nav aria-label="Menu situs" className="flex flex-col gap-1">
          {!user ? (
            <>
              <Link href="/login" prefetch className={linkClass} onClick={close}>
                <LogIn className="h-4 w-4 text-primary" aria-hidden />
                Masuk
              </Link>
              <Link href="/register" prefetch className={linkClass} onClick={close}>
                <UserPlus className="h-4 w-4 text-primary" aria-hidden />
                Daftar
              </Link>
            </>
          ) : (
            <>
              <Link href={dashboardHref} prefetch className={linkClass} onClick={close}>
                <LayoutDashboard className="h-4 w-4 text-primary" aria-hidden />
                Dasbor
              </Link>
              <Link href="/practice" prefetch className={linkClass} onClick={close}>
                <BookOpen className="h-4 w-4 text-primary" aria-hidden />
                Latihan
              </Link>
              <Link href="/history" prefetch className={linkClass} onClick={close}>
                <History className="h-4 w-4 text-primary" aria-hidden />
                Riwayat
              </Link>
            </>
          )}
          <div className="mt-2 flex min-h-11 items-center justify-between gap-3 rounded-xl border border-border px-3">
            <span className="text-sm font-semibold">Tema</span>
            <ThemeToggle />
          </div>
          {user ? (
            <form action={logoutAction} className="mt-2">
              <button type="submit" className={cn(linkClass, "w-full text-destructive")}>
                Keluar
              </button>
            </form>
          ) : null}
        </nav>
      </Sheet>
    </>
  );
}
