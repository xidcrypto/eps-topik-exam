"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { PageTransition } from "@/components/spa/page-transition";

/**
 * Hides global site header/footer during an active exam route so the CBT
 * lock layout is distraction-free (and selectors stay unambiguous).
 */
export function AppChrome({
  header,
  footer,
  children,
}: {
  header: ReactNode;
  footer: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname() || "/";
  const examMode = pathname.startsWith("/exam/");
  const adminMode = pathname.startsWith("/admin");

  return (
    <>
      {examMode || adminMode ? null : header}
      <main id="konten" className="w-full flex-1">
        <PageTransition>{children}</PageTransition>
      </main>
      {examMode || adminMode ? null : footer}
    </>
  );
}
