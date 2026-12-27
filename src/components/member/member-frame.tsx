"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { MemberNav } from "@/components/member/member-nav";

/** Persistent member chrome. The frame stays mounted; only page children swap. */
export function MemberFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/";
  const exam = pathname.startsWith("/exam/");
  return (
    <>
      <div className={exam ? undefined : "pb-20 lg:pb-0"}>{children}</div>
      <MemberNav />
    </>
  );
}
