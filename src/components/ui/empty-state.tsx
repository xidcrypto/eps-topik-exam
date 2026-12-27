import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-[var(--radius)] border border-dashed border-border bg-card/60 px-6 py-12 text-center",
        className,
      )}
      role="status"
    >
      {icon ? (
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary" aria-hidden>
          {icon}
        </div>
      ) : null}
      <div className="space-y-1">
        <p className="text-base font-semibold">{title}</p>
        {description ? <p className="max-w-sm text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
