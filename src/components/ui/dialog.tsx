"use client";

import { useId, type HTMLAttributes, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { OverlayPortal } from "@/components/ui/overlay-portal";
import { useOverlay } from "@/components/ui/use-overlay";

type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  className?: string;
  /** Escape and backdrop do not close. A visible choice is required. */
  locked?: boolean;
  /** Push a history entry so Back closes this overlay. Ignored on /exam. */
  history?: boolean;
};

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  className,
  locked = false,
  history = true,
}: DialogProps) {
  const titleId = useId();
  const descId = useId();
  const panelRef = useOverlay({
    open,
    locked,
    history,
    onClose: () => onOpenChange(false),
  });

  if (!open) return null;

  return (
    <OverlayPortal>
    <div className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-4" role="presentation">
      <button
        type="button"
        className="absolute inset-0 bg-[var(--overlay)] animate-fade-in"
        aria-label={locked ? "Dialog terkunci" : "Tutup dialog"}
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
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn(
          "relative z-[1] max-h-[min(92dvh,720px)] w-full overflow-y-auto rounded-t-[var(--radius-lg)] border border-border bg-card p-5 shadow-[var(--shadow-lift)] outline-none animate-scale-in sm:max-w-lg sm:rounded-[var(--radius-lg)] sm:p-6",
          className,
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 id={titleId} className="text-lg font-semibold tracking-tight sm:text-xl">
              {title}
            </h2>
            {description ? (
              <p id={descId} className="text-sm text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
          {!locked ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-10 w-10 shrink-0 p-0"
              onClick={() => onOpenChange(false)}
              aria-label="Tutup"
            >
              <X className="h-5 w-5" />
            </Button>
          ) : null}
        </div>
        {children}
        {footer ? <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div> : null}
      </div>
    </div>
    </OverlayPortal>
  );
}

export function DialogSection({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("space-y-3 text-sm", className)} {...props} />;
}
