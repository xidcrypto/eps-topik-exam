"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

function isModifiedClick(event: MouseEvent) {
  return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
}

function locationKey(pathname: string, search: string) {
  return search ? `${pathname}?${search}` : pathname;
}

export function NavigationProgress() {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const here = locationKey(pathname, searchParams?.toString() ?? "");
  const [target, setTarget] = useState<string | null>(null);
  const active = target !== null && target !== here;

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
      setTarget(next);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  if (!active || pathname.startsWith("/exam/")) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-0.5 overflow-hidden bg-primary/15"
      role="progressbar"
      aria-label="Memuat halaman"
    >
      <div className="nav-progress-bar h-full w-1/3 bg-primary" />
    </div>
  );
}
