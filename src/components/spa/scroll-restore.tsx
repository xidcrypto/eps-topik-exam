"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const memory = new Map<string, number>();

function storageKey(key: string) {
  return `eps-scroll:${key}`;
}

/** Restores window scroll on browser back/forward. Forward navigations keep Next's scroll-to-top. */
export function ScrollRestorer() {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const key = `${pathname}?${searchParams?.toString() ?? ""}`;
  const popped = useRef(false);

  useEffect(() => {
    const onPop = () => {
      popped.current = true;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const current = `${window.location.pathname}${window.location.search}`;
        memory.set(current, window.scrollY);
        try {
          sessionStorage.setItem(storageKey(current), String(window.scrollY));
        } catch {
          /* ignore quota / private mode */
        }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!popped.current || pathname.startsWith("/exam/")) return;
    popped.current = false;
    const saved = memory.get(key);
    const stored = Number(sessionStorage.getItem(storageKey(key)));
    const y = saved ?? (Number.isFinite(stored) ? stored : null);
    if (y == null) return;
    requestAnimationFrame(() => window.scrollTo(0, y));
  }, [key, pathname]);

  return null;
}
