import { buttonClassName } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export function DateRangeFilter({
  action,
  from,
  to,
  extra,
}: {
  action: string;
  from: string;
  to: string;
  extra?: React.ReactNode;
}) {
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
      {extra}
      <button type="submit" className={buttonClassName({ size: "sm" })}>
        Terapkan
      </button>
    </form>
  );
}
