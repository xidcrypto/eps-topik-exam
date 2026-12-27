/** Relative luminance of #RRGGBB (sRGB). */
export function hexLuminance(hex: string): number {
  const raw = hex.replace("#", "");
  if (raw.length !== 6) return 0;
  const channel = (start: number) => {
    const c = Number.parseInt(raw.slice(start, start + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const r = channel(0);
  const g = channel(2);
  const b = channel(4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** White or near-black foreground that contrasts with a brand primary. */
export function contrastingForeground(hex: string): "#ffffff" | "#042f2e" {
  return hexLuminance(hex) > 0.45 ? "#042f2e" : "#ffffff";
}

/** Soft tint for badges / chips sitting on the page background. */
export function primarySoftCss(hex: string): string {
  return `color-mix(in srgb, ${hex} 14%, transparent)`;
}
