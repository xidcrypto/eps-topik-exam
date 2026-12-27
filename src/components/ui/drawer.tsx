"use client";

import { useId, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { OverlayPortal } from "@/components/ui/overlay-portal";
import { useOverlay } from "@/components/ui/use-overlay";

export function Drawer({
  open,
  onOpenChange,
  title,
  children,
  side = "left",
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  side?: "left" | "right";
  className?: string;
}) {
  const titleId = useId();
  const panelRef = useOverlay({ open, onClose: () => onOpenChange(false) });
  if (!open) return null;

  return (
    <OverlayPortal>
    <div className="fixed inset-0 z-[100]" role="presentation">
      <button
        type="button"
        className="absolute inset-0 bg-[var(--overlay)] animate-fade-in"
        aria-label="Tutup panel"
        onClick={() => onOpenChange(false)}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "absolute inset-y-0 flex w-[min(22rem,92vw)] flex-col gap-4 overflow-y-auto bg-card p-5 shadow-[var(--shadow-lift)] outline-none",
          side === "left" ? "left-0 animate-slide-in" : "right-0",
          className,
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
          </h2>
          <Button type="button" variant="ghost" size="icon" className="h-10 w-10" aria-label="Tutup" onClick={() => onOpenChange(false)}>
            <X className="h-5 w-5" />
          </Button>
        </div>
        {children}
      </div>
    </div>
    </OverlayPortal>
  );
}
