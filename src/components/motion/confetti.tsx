"use client";

import { useReducedMotion } from "motion/react";

const pieces = [
  { x: "-30%", delay: "0ms", color: "var(--primary)" },
  { x: "10%", delay: "40ms", color: "var(--success)" },
  { x: "40%", delay: "80ms", color: "var(--warning)" },
  { x: "-10%", delay: "20ms", color: "var(--info)" },
  { x: "24%", delay: "100ms", color: "var(--primary)" },
  { x: "-42%", delay: "60ms", color: "var(--success)" },
];

/** Short burst of transform/opacity pieces. Hidden when reduced motion is on. */
export function PassConfetti({ active }: { active: boolean }) {
  const reduce = useReducedMotion();
  if (!active || reduce) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-24 overflow-hidden" aria-hidden>
      {pieces.map((piece, index) => (
        <span
          key={index}
          className="confetti-piece absolute left-1/2 top-2 h-2 w-2 rounded-sm"
          style={{
            background: piece.color,
            animationDelay: piece.delay,
            ["--confetti-x" as string]: piece.x,
          }}
        />
      ))}
    </div>
  );
}
