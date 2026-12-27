"use client";

import { ViewTransition, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * Keeps the React view-transition boundary so supported browsers can animate,
 * but does not snapshot the whole page. A pathname key plus enter/exit held
 * the previous screen until the RSC payload arrived, then covered the header
 * while the skeleton was still showing. That reads as a frozen page on a phone.
 * Exam and admin routes skip the boundary entirely.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/";
  if (pathname.startsWith("/exam/") || pathname === "/admin" || pathname.startsWith("/admin/")) {
    return children;
  }

  return <ViewTransition default="none">{children}</ViewTransition>;
}
