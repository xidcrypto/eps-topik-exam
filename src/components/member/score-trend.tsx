"use client";

import { motion, useReducedMotion } from "motion/react";
import { CountUp } from "@/components/motion/count-up";

/** SVG sparkline. Entrance is opacity and translate only. */
export function ScoreTrend({
  points,
  className,
}: {
  points: Array<{ label: string; percent: number }>;
  className?: string;
}) {
  const reduce = useReducedMotion();
  if (points.length === 0) {
    return <p className="text-sm text-muted-foreground">Selesaikan ujian untuk melihat tren skor.</p>;
  }

  const w = 320;
  const h = 96;
  const pad = 8;
  const xs = points.map((_, i) =>
    points.length === 1 ? w / 2 : pad + (i * (w - pad * 2)) / (points.length - 1),
  );
  const ys = points.map((p) => {
    const clamped = Math.max(0, Math.min(100, p.percent));
    return h - pad - (clamped / 100) * (h - pad * 2);
  });
  const line = xs.map((x, i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${ys[i]!.toFixed(1)}`).join(" ");
  const area = `${line} L${xs[xs.length - 1]!.toFixed(1)},${h - pad} L${xs[0]!.toFixed(1)},${h - pad} Z`;
  const last = points[points.length - 1]!;

  return (
    <div className={className}>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <p className="text-sm text-muted-foreground">Tren {points.length} sesi terakhir</p>
        <p className="text-2xl font-bold tabular-nums text-primary">
          <CountUp value={Math.round(last.percent)} />%
        </p>
      </div>
      <motion.svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-24 w-full overflow-visible"
        role="img"
        aria-label="Grafik tren skor"
        initial={reduce ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      >
        <defs>
          <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#scoreFill)" />
        <path d={line} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {xs.map((x, i) => (
          <circle key={i} cx={x} cy={ys[i]} r={points.length === 1 ? 4 : 3} fill="var(--primary)" />
        ))}
      </motion.svg>
      <p className="mt-1 truncate text-xs text-muted-foreground" title={last.label}>
        Terbaru: {last.label}
      </p>
    </div>
  );
}
