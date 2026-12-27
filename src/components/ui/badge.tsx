import { cn } from "@/lib/utils";

const tones = {
  default: "bg-muted text-muted-foreground",
  success: "bg-emerald-500/15 text-success",
  warning: "bg-amber-500/15 text-warning",
  primary: "bg-primary/15 text-primary",
} as const;

export function Badge({
  children,
  tone = "default",
  className,
}: {
  children: React.ReactNode;
  tone?: keyof typeof tones;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}
