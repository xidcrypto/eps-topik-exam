"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const SLOW_MS = 8_000;

function isModifiedClick(event: MouseEvent) {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
}

function locationKey(pathname: string, search: string) {
  return search ? `${pathname}?${search}` : pathname;
}

function pathOf(value: string) {
  return value.split("?")[0] || "/";
}

/**
 * Settled when the URL matches and the route skeleton is gone.
 * Do not look for the progress bar's own label, and do not wait on
 * `document.__reactViewTransition`: that flag can linger after the snapshot
 * has already been skipped, which would keep this bar up forever.
 */
export function navigationSettled(target: string) {
  if (window.location.pathname !== pathOf(target)) return false;
  if (document.querySelector("[data-route-skeleton]")) return false;
  return true;
}

/**
 * Visible pending state for in-app navigations.
 * A 2px bar that clears on pathname change is easy to miss on a phone, and the
 * route can still be a skeleton under a view-transition snapshot. This stays up
 * until the new content is actually on screen, then offers a retry instead of
 * spinning forever.
 */
export function NavigationProgress() {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const here = locationKey(pathname, searchParams?.toString() ?? "");
  const [pending, setPending] = useState<{ target: string; started: number } | null>(null);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || isModifiedClick(event)) return;
      const anchor = (event.target as Element | null)?.closest("a");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      const next = locationKey(url.pathname, url.search.replace(/^\?/, ""));
      if (next === locationKey(window.location.pathname, window.location.search.replace(/^\?/, ""))) return;
      if (url.pathname.startsWith("/exam/")) return;
      setSlow(false);
      setPending({ target: next, started: Date.now() });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (!pending) return;
    const tick = () => {
      if (navigationSettled(pending.target)) {
        setPending(null);
        setSlow(false);
        return;
      }
      if (Date.now() - pending.started >= SLOW_MS) setSlow(true);
    };
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 200);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [pending, here]);

  if (!pending || pathname.startsWith("/exam/")) return null;

  return (
    <>
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-1 overflow-hidden bg-primary/20"
        role="progressbar"
        aria-label="Navigasi sedang berlangsung"
      >
        <div className="nav-progress-bar h-full w-1/3 bg-primary" />
      </div>
      {slow ? (
        <div className="pointer-events-auto fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[80] mx-auto flex max-w-md flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-lift)] sm:bottom-6">
          <p className="text-sm leading-6 text-foreground">
            Koneksi lambat. Halaman belum terbuka. Coba lagi, atau tutup pesan ini dan tetap di halaman sekarang.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              className="min-h-11 flex-1 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground"
              onClick={() => {
                window.location.assign(pending.target);
              }}
            >
              Coba lagi
            </button>
            <button
              type="button"
              className="min-h-11 flex-1 rounded-xl border border-border bg-background px-3 text-sm font-semibold"
              onClick={() => {
                setPending(null);
                setSlow(false);
              }}
            >
              Tutup
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
