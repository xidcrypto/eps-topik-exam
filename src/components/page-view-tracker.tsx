"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Fires a single POST /api/track per navigation. Disabled when tracking is off
 * (server still no-ops). Never blocks UI; failures are ignored.
 */
export function PageViewTracker({ enabled }: { enabled: boolean }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastSent = useRef<string>("");

  useEffect(() => {
    if (!enabled || !pathname) return;
    // Skip admin heavy dashboards noise? Still track admin for ops visibility.
    const key = `${pathname}?${searchParams?.toString() ?? ""}`;
    if (lastSent.current === key) return;
    lastSent.current = key;

    const controller = new AbortController();
    const body = JSON.stringify({
      path: pathname,
      referrer: typeof document !== "undefined" ? document.referrer || null : null,
    });

    void fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      signal: controller.signal,
      keepalive: true,
    }).catch(() => undefined);

    return () => controller.abort();
  }, [enabled, pathname, searchParams]);

  return null;
}
