"use client";

import { Printer } from "lucide-react";
import { buttonClassName } from "@/components/ui/button";

export function PrintButton({ label = "Cetak" }: { label?: string }) {
  return (
    <button type="button" className={buttonClassName({ variant: "outline", className: "no-print" })} onClick={() => window.print()}>
      <Printer className="h-4 w-4" aria-hidden />
      {label}
    </button>
  );
}
