"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Prefetch the routes a phone user actually taps, even when they live in a closed menu. */
export function WarmRoutes({ hrefs }: { hrefs: string[] }) {
  const router = useRouter();
  const key = hrefs.join("|");
  useEffect(() => {
    for (const href of key.split("|")) {
      if (href) router.prefetch(href);
    }
  }, [router, key]);
  return null;
}
