"use client";

import { ViewTransition, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * Crossfades page content on App Router navigations.
 * Layout chrome stays outside this boundary so it does not remount.
 * Exam routes skip the animation.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/";
  if (pathname.startsWith("/exam/")) return children;

  return (
    <ViewTransition
      key={pathname}
      default="none"
      enter={{
        "nav-forward": "nav-forward",
        "nav-back": "nav-back",
        default: "fade",
      }}
      exit={{
        "nav-forward": "nav-forward",
        "nav-back": "nav-back",
        default: "fade",
      }}
    >
      {children}
    </ViewTransition>
  );
}
