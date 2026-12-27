"use client";

import { useId, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { OverlayPortal } from "@/components/ui/overlay-portal";
import { useOverlay } from "@/components/ui/use-overlay";

/** Bottom sheet. On /exam the history entry is skipped so exam lock keeps the back button. */
export function Sheet({
  open,
  onOpenChange,
  title,
  children,
  className,
  locked = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  className?: string;
  locked?: boolean;
}) {
  const titleId = useId();
  const panelRef = useOverlay({ open, locked, onClose: () => onOpenChange(false) });
  if (!open) return null;

  return (
    <OverlayPortal>
    <div className="fixed inset-0 z-[100] flex items-end" role="presentation">
      <button
        type="button"
        className="absolute inset-0 bg-[var(--overlay)] animate-fade-in"
        aria-label={locked ? "Lembar terkunci" : "Tutup"}
        disabled={locked}
        onClick={() => {
          if (!locked) onOpenChange(false);
        }}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "relative z-[1] max-h-[min(85dvh,640px)] w-full overflow-y-auto rounded-t-[var(--radius-lg)] border border-border bg-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[var(--shadow-lift)] outline-none animate-scale-in",
          className,
        )}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-border" aria-hidden />
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
          </h2>
          {!locked ? (
            <Button type="button" variant="ghost" size="icon" className="h-10 w-10" aria-label="Tutup" onClick={() => onOpenChange(false)}>
              <X className="h-5 w-5" />
            </Button>
          ) : null}
        </div>
        {children}
      </div>
    </div>
    </OverlayPortal>
  );
}
