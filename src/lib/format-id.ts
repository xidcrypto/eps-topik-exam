/** Indonesian number format. No currency. */
export function formatIdNumber(value: number, digits = 0) {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
}

export function formatDelta(current: number, previous: number) {
  if (!Number.isFinite(current) || !Number.isFinite(previous)) return null;
  if (previous === 0) return current === 0 ? 0 : null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

export function formatDeltaLabel(delta: number | null) {
  if (delta == null) return "Tidak ada pembanding";
  const sign = delta > 0 ? "+" : "";
  return `${sign}${formatIdNumber(delta, 1)}% vs periode sebelumnya`;
}

export function formatRemaining(ms: number | null) {
  if (ms == null) return "Tanpa batas";
  if (ms <= 0) return "Waktu habis";
  const totalMin = Math.ceil(ms / 60_000);
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hours > 0) return `${hours} jam ${mins} mnt`;
  return `${mins} mnt`;
}
