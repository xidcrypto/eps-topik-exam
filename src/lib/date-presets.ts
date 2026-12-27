import { addCalendarDays, eachDateKey } from "@/lib/datetime";

export const datePresets = ["today", "7d", "30d", "90d", "month", "last-month"] as const;
export type DatePreset = (typeof datePresets)[number];

export function parseDatePreset(value: string | null | undefined): DatePreset | null {
  return datePresets.includes(value as DatePreset) ? (value as DatePreset) : null;
}

export function rangeForPreset(preset: DatePreset, todayKey: string) {
  if (preset === "today") return { from: todayKey, to: todayKey };
  if (preset === "7d") return { from: addCalendarDays(todayKey, -6), to: todayKey };
  if (preset === "30d") return { from: addCalendarDays(todayKey, -29), to: todayKey };
  if (preset === "90d") return { from: addCalendarDays(todayKey, -89), to: todayKey };
  if (preset === "month") return { from: `${todayKey.slice(0, 8)}01`, to: todayKey };
  const firstThis = `${todayKey.slice(0, 8)}01`;
  const lastPrev = addCalendarDays(firstThis, -1);
  return { from: `${lastPrev.slice(0, 8)}01`, to: lastPrev };
}

export function previousRange(startKey: string, endKey: string) {
  const days = Math.max(1, eachDateKey(startKey, endKey).length);
  const end = addCalendarDays(startKey, -1);
  return { startKey: addCalendarDays(end, -(days - 1)), endKey: end };
}
