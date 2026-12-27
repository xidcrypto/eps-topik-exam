/** Client-safe visitor UA helpers (no secrets). */

const BOT_UA =
  /bot|crawler|spider|slurp|facebookexternalhit|preview|headless|wget|curl|python-requests|httpclient|monitoring|uptime|pingdom|phantom|selenium|puppeteer|playwright|lighthouse|bytespider|gptbot|claudebot|anthropic|openai|bingpreview|yandex|baidu|duckduck|semrush|ahrefs|mj12|dotbot|petalbot|applebot|chatgpt|ia_archiver/i;

export function isBotUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent || userAgent.trim().length < 8) return true;
  return BOT_UA.test(userAgent);
}

export function parseDevice(userAgent: string): "mobile" | "tablet" | "desktop" | "other" {
  const ua = userAgent.toLowerCase();
  if (/ipad|tablet|kindle|silk|(android(?!.*mobile))/.test(ua)) return "tablet";
  if (/mobi|iphone|ipod|android.*mobile|windows phone|opera mini/.test(ua)) return "mobile";
  if (/windows|macintosh|linux|cros|x11/.test(ua)) return "desktop";
  return "other";
}

export function parseBrowser(userAgent: string): string {
  const ua = userAgent;
  if (/Edg\//.test(ua)) return "Edge";
  if (/OPR\/|Opera/.test(ua)) return "Opera";
  if (/Chrome\//.test(ua) && !/Edg\//.test(ua) && !/OPR\//.test(ua)) return "Chrome";
  if (/Safari\//.test(ua) && !/Chrome\//.test(ua)) return "Safari";
  if (/Firefox\//.test(ua)) return "Firefox";
  if (/SamsungBrowser/.test(ua)) return "Samsung";
  return "Other";
}

/** Normalize path for analytics: strip query/hash, cap length, require leading /. */
export function normalizeTrackPath(raw: string): string | null {
  let path = raw.trim();
  if (!path.startsWith("/")) return null;
  const q = path.indexOf("?");
  if (q >= 0) path = path.slice(0, q);
  const h = path.indexOf("#");
  if (h >= 0) path = path.slice(0, h);
  if (path.length > 500) path = path.slice(0, 500);
  // Block obvious noise
  if (path.startsWith("/api/") || path.startsWith("/_next/") || path === "/favicon.ico") return null;
  return path || "/";
}

export function normalizeReferrer(raw: string | null | undefined, appOrigin?: string): string | null {
  if (!raw) return null;
  const value = raw.trim().slice(0, 500);
  if (!value) return null;
  try {
    const url = new URL(value);
    if (appOrigin) {
      const app = new URL(appOrigin);
      if (url.origin === app.origin) return null; // internal nav
    }
    return url.hostname + (url.pathname === "/" ? "" : url.pathname);
  } catch {
    return value.slice(0, 200);
  }
}
