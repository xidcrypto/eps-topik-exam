"use client";

import { useState } from "react";
import Link from "next/link";
import { buttonClassName } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import type { DatePreset } from "@/lib/date-presets";
import { cn } from "@/lib/utils";

const presets: Array<{ id: DatePreset; label: string }> = [
  { id: "today", label: "Hari ini" },
  { id: "7d", label: "7 hari" },
  { id: "30d", label: "30 hari" },
  { id: "90d", label: "90 hari" },
  { id: "month", label: "Bulan ini" },
  { id: "last-month", label: "Bulan lalu" },
];

function Presets({ action, active }: { action: string; active: DatePreset | null }) {
  return (
    <div className="flex flex-wrap gap-2">
      {presets.map((preset) => (
        <Link
          key={preset.id}
          href={`${action}?preset=${preset.id}`}
          className={buttonClassName({
            variant: active === preset.id ? "primary" : "outline",
            size: "sm",
          })}
          aria-current={active === preset.id ? "true" : undefined}
        >
          {preset.label}
        </Link>
      ))}
    </div>
  );
}

function RangeForm({ action, from, to }: { action: string; from: string; to: string }) {
  return (
    <form method="get" action={action} className="flex flex-wrap items-end gap-3">
      <div className="space-y-1">
        <Label htmlFor="from">Dari</Label>
        <Input id="from" name="from" type="date" defaultValue={from} className="min-w-[10rem]" />
      </div>
      <div className="space-y-1">
        <Label htmlFor="to">Sampai</Label>
        <Input id="to" name="to" type="date" defaultValue={to} className="min-w-[10rem]" />
      </div>
      <button type="submit" className={buttonClassName({ size: "sm" })}>
        Terapkan
      </button>
    </form>
  );
}

export function DateRangeControls({
  action,
  from,
  to,
  preset,
}: {
  action: string;
  from: string;
  to: string;
  preset: DatePreset | null;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-3">
      <div className="hidden md:block space-y-3">
        <Presets action={action} active={preset} />
        <RangeForm action={action} from={from} to={to} />
      </div>
      <div className="md:hidden">
        <button type="button" className={buttonClassName({ variant: "outline", size: "sm" })} onClick={() => setOpen(true)}>
          Filter tanggal
        </button>
        <p className={cn("mt-2 text-sm text-muted-foreground")}>
          {from} — {to}
        </p>
      </div>
      <Sheet open={open} onOpenChange={setOpen} title="Rentang tanggal">
        <div className="space-y-4">
          <Presets action={action} active={preset} />
          <RangeForm action={action} from={from} to={to} />
        </div>
      </Sheet>
    </div>
  );
}
