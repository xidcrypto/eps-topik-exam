"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export function AccordionList({
  items,
}: {
  items: Array<{ q: string; a: string }>;
}) {
  const [open, setOpen] = useState<number | null>(0);
  const reduce = useReducedMotion();

  return (
    <div className="space-y-3">
      {items.map((item, index) => {
        const expanded = open === index;
        return (
          <div key={item.q} className="rounded-[var(--radius)] border border-border bg-background">
            <button
              type="button"
              className="flex min-h-12 w-full items-center justify-between gap-3 px-5 py-4 text-left font-semibold"
              aria-expanded={expanded}
              onClick={() => setOpen(expanded ? null : index)}
            >
              {item.q}
              <span
                className={cn("text-muted-foreground transition-transform duration-150", expanded && "rotate-45")}
                aria-hidden
              >
                +
              </span>
            </button>
            {expanded ? (
              <motion.p
                initial={reduce ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
                className="border-t border-border px-5 py-4 text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground"
              >
                {item.a}
              </motion.p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
