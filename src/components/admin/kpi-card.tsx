import { Sparkline } from "@/components/admin/sparkline";
import { formatDeltaLabel, formatIdNumber } from "@/lib/format-id";
import { cn } from "@/lib/utils";

export function KpiCard({
  label,
  value,
  digits = 0,
  suffix,
  delta,
  spark,
}: {
  label: string;
  value: number | null;
  digits?: number;
  suffix?: string;
  delta: number | null;
  spark: number[];
}) {
  const up = delta != null && delta > 0;
  const down = delta != null && delta < 0;
  return (
    <article className="surface-card flex flex-col gap-3 p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <Sparkline values={spark} label={`Tren ${label}`} />
      </div>
      <p className="text-3xl font-bold tracking-tight tabular-nums">
        {value == null ? "—" : formatIdNumber(value, digits)}
        {suffix ? <span className="ml-1 text-lg font-semibold text-muted-foreground">{suffix}</span> : null}
      </p>
      <p className={cn("text-sm", up && "text-success", down && "text-destructive", delta == null && "text-muted-foreground")}>
        {formatDeltaLabel(delta)}
      </p>
    </article>
  );
}
