"use client";

import { motion, useReducedMotion } from "motion/react";

const ease = [0.16, 1, 0.3, 1] as const;

/** Horizontal bar. Width is fixed; only scaleX and opacity move. */
export function ScaleBar({
  percent,
  className = "bg-primary",
}: {
  percent: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const ratio = Math.max(0, Math.min(1, percent / 100));
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-muted">
      <motion.div
        className={`h-full origin-left rounded-full ${className}`}
        style={{ width: "100%", transformOrigin: "left" }}
        initial={reduce ? false : { scaleX: 0, opacity: 0.5 }}
        animate={{ scaleX: ratio, opacity: 1 }}
        transition={{ duration: 0.4, ease }}
      />
    </div>
  );
}

export function ColumnBars({
  items,
  className = "bg-gradient-to-t from-primary to-primary/70",
}: {
  items: Array<{ key: string; label: string; value: number; title?: string }>;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <div className="flex h-44 items-end gap-1.5 overflow-x-auto pb-8">
      {items.map((item, index) => (
        <div key={item.key} className="flex h-full min-w-[1.85rem] flex-1 flex-col items-center justify-end gap-1">
          <span className="text-[10px] font-medium tabular-nums text-muted-foreground">{item.value}</span>
          <div className="flex h-28 w-full items-end" title={item.title}>
            <motion.div
              className={`w-full origin-bottom rounded-t-md ${className}`}
              style={{ height: "100%", transformOrigin: "bottom" }}
              initial={reduce ? false : { scaleY: 0, opacity: 0.45 }}
              animate={{ scaleY: Math.max(item.value > 0 ? 0.08 : 0, item.value / max), opacity: 1 }}
              transition={{ duration: 0.35, delay: reduce ? 0 : Math.min(index * 0.025, 0.35), ease }}
            />
          </div>
          <span className="origin-top-left -rotate-[50deg] whitespace-nowrap text-[10px] text-muted-foreground">
            {item.label}
          </span>
        </div>
      ))}
    </div>
  );
}
