import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const variants = {
  primary:
    "bg-primary text-primary-foreground shadow-[var(--shadow-xs)] hover:brightness-110 active:brightness-95",
  secondary: "bg-secondary text-secondary-foreground hover:brightness-95",
  outline: "border border-border bg-card/60 hover:bg-muted shadow-[var(--shadow-xs)]",
  ghost: "hover:bg-muted",
  danger: "bg-destructive text-destructive-foreground hover:brightness-110",
  soft: "bg-primary-soft text-primary hover:brightness-95",
} as const;

const sizes = {
  md: "min-h-11 px-4 py-2 text-sm",
  lg: "min-h-12 px-5 py-3 text-base",
  sm: "min-h-10 px-3 py-1.5 text-sm",
  icon: "min-h-11 min-w-11 p-0",
} as const;

export function buttonClassName(input?: {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  className?: string;
}) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-[var(--radius-sm)] font-semibold transition-[transform,background,opacity,filter] duration-[var(--duration-fast)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60",
    variants[input?.variant ?? "primary"],
    sizes[input?.size ?? "md"],
    input?.className,
  );
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
}) {
  return <button className={buttonClassName({ variant, size, className })} {...props} />;
}
