"use client";

import { ViewTransition, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * Crossfades page content on App Router navigations.
 * Layout chrome stays outside this boundary so it does not remount.
 * Exam and admin routes skip the animation: a stuck view-transition
 * snapshot covers the real page and looks like a loading overlay.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/";
  if (pathname.startsWith("/exam/") || pathname === "/admin" || pathname.startsWith("/admin/")) {
    return children;
  }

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
