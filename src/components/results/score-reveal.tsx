"use client";

import { cn } from "@/lib/utils";

export function ScoreReveal({
  total,
  maxTotal,
  passed,
  className,
}: {
  total: number;
  maxTotal: number;
  passed: boolean;
  className?: string;
}) {
  const percent = maxTotal > 0 ? Math.round((total / maxTotal) * 100) : 0;
  const radius = 54;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (percent / 100) * circ;

  return (
    <div className={cn("flex flex-col items-center gap-3 animate-scale-in", className)}>
      <div className="relative h-36 w-36">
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
            style={{
              transition: "stroke-dashoffset 0.9s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <p className="text-3xl font-bold tabular-nums">{percent}%</p>
          <p className="text-xs text-muted-foreground">
            {total}/{maxTotal}
          </p>
        </div>
      </div>
      <p className={cn("text-sm font-semibold", passed ? "text-success" : "text-warning")}>
        {passed ? "Lulus (latihan)" : "Belum lulus (latihan)"}
      </p>
    </div>
  );
}
