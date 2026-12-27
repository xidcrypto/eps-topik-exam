import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { and, asc, count, desc, gte, lte, sql } from "drizzle-orm";
import {
  addCalendarDays,
  dateKeyInTimeZone,
  dayBoundsUtc,
  eachDateKey,
} from "@/lib/datetime";
import { env } from "@/lib/env";
import {
  isBotUserAgent,
  normalizeReferrer,
  normalizeTrackPath,
  parseBrowser,
  parseDevice,
} from "@/lib/visitor";
import { db } from "@/server/db";
import { attempts, dailyStats, pageViews } from "@/server/db/schema";
import { getSettingsGroup } from "@/server/services/settings";
import type { DateRange } from "@/server/services/admin-reports";
import { resolveDateRange } from "@/server/services/admin-reports";

function visitorSecret(): string {
  if (env.VISITOR_HASH_SECRET) return env.VISITOR_HASH_SECRET;
  // Dev/test fallback: deterministic from APP_URL so hashes stay stable in a session.
  // Production should set VISITOR_HASH_SECRET.
  return `dev-only:${env.APP_URL}:eps-topik-visitor`;
}

/** Hash IP + UA with a daily rotating salt. Never store raw IP. */
export function hashVisitor(input: {
  ip: string;
  userAgent: string;
  dayKey: string;
}): string {
  const material = `${visitorSecret()}|${input.dayKey}|${input.ip.trim()}|${input.userAgent.slice(0, 300)}`;
  return createHash("sha256").update(material).digest("hex");
}

export function clientIpFromHeaders(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const real = headers.get("x-real-ip")?.trim();
  if (real) return real.slice(0, 64);
  // Without a real client IP, still produce a stable-ish bucket from UA only path via placeholder.
  return "0.0.0.0";
}

let lastPurgeAt = 0;

export async function recordPageView(input: {
  path: string;
  referrer?: string | null;
  userAgent: string | null;
  ip: string;
}): Promise<{ recorded: boolean; reason?: string }> {
  const visitors = await getSettingsGroup("visitors");
  if (!visitors.trackingEnabled) return { recorded: false, reason: "disabled" };

  if (isBotUserAgent(input.userAgent)) return { recorded: false, reason: "bot" };

  const path = normalizeTrackPath(input.path);
  if (!path) return { recorded: false, reason: "path" };

  const general = await getSettingsGroup("general");
  const timeZone = general.timezone || "Asia/Jakarta";
  const now = new Date();
  const dayKey = dateKeyInTimeZone(now, timeZone);
  const ua = input.userAgent ?? "unknown";
  const visitorHash = hashVisitor({ ip: input.ip, userAgent: ua, dayKey });
  const device = parseDevice(ua);
  const browser = parseBrowser(ua);
  const referrer = normalizeReferrer(input.referrer, env.APP_URL);

  await db.insert(pageViews).values({
    id: randomUUID(),
    visitorHash,
    path,
    referrer,
    device,
    browser,
    createdAt: now,
  });

  await bumpDailyPageView(dayKey, visitorHash);

  // Opportunistic retention purge at most once per 15 minutes in this process.
  if (Date.now() - lastPurgeAt > 15 * 60_000) {
    lastPurgeAt = Date.now();
    void purgeExpiredPageViews(visitors.retentionDays, timeZone).catch(() => undefined);
  }

  return { recorded: true };
}

async function bumpDailyPageView(dateKey: string, visitorHash: string) {
  const now = new Date();
  const { start, end } = dayBoundsUtc(dateKey, (await getSettingsGroup("general")).timezone || "Asia/Jakarta");

  // Unique for the day: count distinct hashes already stored for this day including the new row.
  const [uniqueRow] = await db
    .select({ total: sql<number>`count(distinct ${pageViews.visitorHash})` })
    .from(pageViews)
    .where(and(gte(pageViews.createdAt, start), lte(pageViews.createdAt, end)));

  const [viewsRow] = await db
    .select({ total: count() })
    .from(pageViews)
    .where(and(gte(pageViews.createdAt, start), lte(pageViews.createdAt, end)));

  await db
    .insert(dailyStats)
    .values({
      dateKey,
      pageViews: Number(viewsRow?.total ?? 1),
      uniqueVisitors: Number(uniqueRow?.total ?? 1),
      attempts: 0,
      averageScore: null,
      updatedAt: now,
    })
    .onDuplicateKeyUpdate({
      set: {
        pageViews: Number(viewsRow?.total ?? 1),
        uniqueVisitors: Number(uniqueRow?.total ?? 1),
        updatedAt: now,
      },
    });

  void visitorHash;
}

export async function purgeExpiredPageViews(retentionDays: number, timeZone: string) {
  const today = dateKeyInTimeZone(new Date(), timeZone);
  const cutoffKey = addCalendarDays(today, -Math.max(7, retentionDays));
  const cutoff = dayBoundsUtc(cutoffKey, timeZone).start;
  await db.delete(pageViews).where(lte(pageViews.createdAt, cutoff));
  return cutoff;
}

export async function getVisitorDashboard(range?: DateRange) {
  const resolved = range ?? (await resolveDateRange({ days: 13 }));
  const { start, end } = {
    start: dayBoundsUtc(resolved.startKey, resolved.timeZone).start,
    end: dayBoundsUtc(resolved.endKey, resolved.timeZone).end,
  };
  const onlineSince = new Date(Date.now() - 5 * 60_000);

  const [rawViews, onlineRow, topPaths, devices, browsers, referrers, aggregates] = await Promise.all([
    db
      .select({ total: count() })
      .from(pageViews)
      .where(and(gte(pageViews.createdAt, start), lte(pageViews.createdAt, end))),
    db
      .select({ total: sql<number>`count(distinct ${pageViews.visitorHash})` })
      .from(pageViews)
      .where(gte(pageViews.createdAt, onlineSince)),
    db
      .select({ path: pageViews.path, total: count() })
      .from(pageViews)
      .where(and(gte(pageViews.createdAt, start), lte(pageViews.createdAt, end)))
      .groupBy(pageViews.path)
      .orderBy(desc(count()))
      .limit(15),
    db
      .select({ device: pageViews.device, total: count() })
      .from(pageViews)
      .where(and(gte(pageViews.createdAt, start), lte(pageViews.createdAt, end)))
      .groupBy(pageViews.device)
      .orderBy(desc(count())),
    db
      .select({ browser: pageViews.browser, total: count() })
      .from(pageViews)
      .where(and(gte(pageViews.createdAt, start), lte(pageViews.createdAt, end)))
      .groupBy(pageViews.browser)
      .orderBy(desc(count())),
    db
      .select({ referrer: pageViews.referrer, total: count() })
      .from(pageViews)
      .where(and(gte(pageViews.createdAt, start), lte(pageViews.createdAt, end)))
      .groupBy(pageViews.referrer)
      .orderBy(desc(count()))
      .limit(15),
    db
      .select()
      .from(dailyStats)
      .where(and(gte(dailyStats.dateKey, resolved.startKey), lte(dailyStats.dateKey, resolved.endKey)))
      .orderBy(asc(dailyStats.dateKey)),
  ]);

  const [uniqueRow] = await db
    .select({ total: sql<number>`count(distinct ${pageViews.visitorHash})` })
    .from(pageViews)
    .where(and(gte(pageViews.createdAt, start), lte(pageViews.createdAt, end)));

  // Fill trend from daily_stats, falling back to empty days
  const aggMap = new Map(aggregates.map((a) => [a.dateKey, a]));
  const trend = eachDateKey(resolved.startKey, resolved.endKey).map((key) => {
    const row = aggMap.get(key);
    return {
      date: key,
      pageViews: row?.pageViews ?? 0,
      uniqueVisitors: row?.uniqueVisitors ?? 0,
      attempts: row?.attempts ?? 0,
      averageScore: row?.averageScore ?? null,
    };
  });

  return {
    range: resolved,
    pageViews: Number(rawViews[0]?.total ?? 0),
    uniqueVisitors: Number(uniqueRow?.total ?? 0),
    onlineLast5Min: Number(onlineRow[0]?.total ?? 0),
    topPages: topPaths.map((r) => ({ path: r.path, total: r.total })),
    devices: devices.map((r) => ({ device: r.device, total: r.total })),
    browsers: browsers.map((r) => ({ browser: r.browser, total: r.total })),
    referrers: referrers.map((r) => ({
      referrer: r.referrer ?? "(langsung / kosong)",
      total: r.total,
    })),
    trend,
  };
}

/** Refresh attempt counters on daily_stats for a date key (call after submit optionally). */
export async function refreshDailyAttemptStats(dateKey: string, timeZone: string) {
  const { start, end } = dayBoundsUtc(dateKey, timeZone);
  const finished = await db
    .select({ scores: attempts.scores })
    .from(attempts)
    .where(
      and(
        sql`${attempts.status} in ('submitted','expired')`,
        gte(attempts.submittedAt, start),
        lte(attempts.submittedAt, end),
      ),
    );
  let scoreSum = 0;
  let scoreCount = 0;
  for (const row of finished) {
    if (row.scores) {
      scoreSum += row.scores.total;
      scoreCount += 1;
    }
  }
  const averageScore = scoreCount ? Math.round(scoreSum / scoreCount) : null;
  const now = new Date();
  await db
    .insert(dailyStats)
    .values({
      dateKey,
      pageViews: 0,
      uniqueVisitors: 0,
      attempts: finished.length,
      averageScore,
      updatedAt: now,
    })
    .onDuplicateKeyUpdate({
      set: {
        attempts: finished.length,
        averageScore,
        updatedAt: now,
      },
    });
}

export async function listRecentPageViews(limit = 50) {
  const rows = await db
    .select({
      id: pageViews.id,
      path: pageViews.path,
      device: pageViews.device,
      browser: pageViews.browser,
      referrer: pageViews.referrer,
      createdAt: pageViews.createdAt,
      visitorHash: pageViews.visitorHash,
    })
    .from(pageViews)
    .orderBy(desc(pageViews.createdAt))
    .limit(Math.min(200, Math.max(1, limit)));
  return rows.map((r) => ({
    ...r,
    visitorHashPrefix: r.visitorHash.slice(0, 10),
    visitorHash: undefined,
    createdAt: r.createdAt.toISOString(),
  }));
}
