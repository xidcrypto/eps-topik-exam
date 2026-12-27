"use client";

import { motion, useReducedMotion } from "motion/react";
import { CountUp } from "@/components/motion/count-up";
import { PassConfetti } from "@/components/motion/confetti";
import { cn } from "@/lib/utils";

const ease = [0.16, 1, 0.3, 1] as const;

export function ScoreReveal({
  total,
  maxTotal,
  passed,
  className,
  compact = false,
  label,
}: {
  total: number;
  maxTotal: number;
  passed: boolean;
  className?: string;
  compact?: boolean;
  label?: string;
}) {
  const reduce = useReducedMotion();
  const percent = maxTotal > 0 ? Math.round((total / maxTotal) * 100) : 0;
  const radius = 54;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (percent / 100) * circ;

  return (
    <div className={cn("relative flex flex-col items-center gap-3", className)}>
      <PassConfetti active={passed} />
      <motion.div
        className={compact ? "relative h-24 w-24" : "relative h-36 w-36"}
        initial={reduce ? false : { opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.32, ease }}
      >
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden>
          <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--muted)" strokeWidth="10" />
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke={passed ? "var(--success)" : "var(--warning)"}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <p className={cn("font-bold tabular-nums", compact ? "text-xl" : "text-3xl")}>
            <CountUp value={percent} />%
          </p>
          <p className="text-xs text-muted-foreground">
            {total}/{maxTotal}
          </p>
        </div>
      </motion.div>
      <p className={cn("text-sm font-semibold", passed ? "text-success" : "text-warning")}>
        {label ?? (passed ? "Lulus (latihan)" : "Belum lulus (latihan)")}
      </p>
    </div>
  );
}
