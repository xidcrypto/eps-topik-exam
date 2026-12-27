import "server-only";
import { and, desc, eq, isNull, or, sql } from "drizzle-orm";
import { eachDateKey, dateKeyInTimeZone, dayBoundsUtc } from "@/lib/datetime";
import { formatDelta, formatRemaining } from "@/lib/format-id";
import { parseDatePreset, previousRange, rangeForPreset } from "@/lib/date-presets";
import { zoneOffsetMinutes } from "@/lib/zone-offset";
import { pool, db } from "@/server/db";
import { attempts, auditLogs, categories, media, questions, users } from "@/server/db/schema";
import { getQuestionAnalysis, resolveDateRange, type DateRange } from "@/server/services/admin-reports";
import { getSettingsGroup } from "@/server/services/settings";

type DayAgg = {
  day_key: string;
  attempts: number;
  scored: number;
  passes: number;
  score_sum: number;
  reading_sum: number;
  reading_n: number;
  listening_sum: number;
  listening_n: number;
};

function num(value: unknown) {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

async function finishedByDay(start: Date, end: Date, offsetMinutes: number) {
  const [rows] = await pool.query(
    `SELECT
       DATE_FORMAT(DATE_ADD(submitted_at, INTERVAL ? MINUTE), '%Y-%m-%d') AS day_key,
       COUNT(*) AS attempts,
       SUM(scores IS NOT NULL) AS scored,
       SUM(JSON_UNQUOTE(JSON_EXTRACT(scores, '$.passed')) = 'true') AS passes,
       COALESCE(SUM(CAST(JSON_UNQUOTE(JSON_EXTRACT(scores, '$.total')) AS DECIMAL(12,2))), 0) AS score_sum,
       COALESCE(SUM(CAST(JSON_UNQUOTE(JSON_EXTRACT(scores, '$.bySection.reading')) AS DECIMAL(12,2))), 0) AS reading_sum,
       SUM(JSON_EXTRACT(scores, '$.bySection.reading') IS NOT NULL) AS reading_n,
       COALESCE(SUM(CAST(JSON_UNQUOTE(JSON_EXTRACT(scores, '$.bySection.listening')) AS DECIMAL(12,2))), 0) AS listening_sum,
       SUM(JSON_EXTRACT(scores, '$.bySection.listening') IS NOT NULL) AS listening_n
     FROM attempts
     WHERE status IN ('submitted', 'expired')
       AND submitted_at >= ?
       AND submitted_at < ?
     GROUP BY day_key`,
    [offsetMinutes, start, end],
  );
  return (rows as DayAgg[]).map((row) => ({
    day: String(row.day_key),
    attempts: num(row.attempts),
    scored: num(row.scored),
    passes: num(row.passes),
    scoreSum: num(row.score_sum),
    readingSum: num(row.reading_sum),
    readingN: num(row.reading_n),
    listeningSum: num(row.listening_sum),
    listeningN: num(row.listening_n),
  }));
}

async function registrationsByDay(start: Date, end: Date, offsetMinutes: number) {
  const [rows] = await pool.query(
    `SELECT DATE_FORMAT(DATE_ADD(created_at, INTERVAL ? MINUTE), '%Y-%m-%d') AS day_key, COUNT(*) AS total
     FROM users
     WHERE role = 'member' AND created_at >= ? AND created_at < ?
     GROUP BY day_key`,
    [offsetMinutes, start, end],
  );
  return new Map((rows as Array<{ day_key: string; total: number }>).map((row) => [String(row.day_key), num(row.total)]));
}

async function scoreBuckets(start: Date, end: Date) {
  const [rows] = await pool.query(
    `SELECT LEAST(90, FLOOR(CAST(JSON_UNQUOTE(JSON_EXTRACT(scores, '$.total')) AS DECIMAL(12,2)) / 10) * 10) AS bucket,
            COUNT(*) AS total
     FROM attempts
     WHERE status IN ('submitted', 'expired')
       AND submitted_at >= ?
       AND submitted_at < ?
       AND scores IS NOT NULL
     GROUP BY bucket`,
    [start, end],
  );
  const map = new Map((rows as Array<{ bucket: number; total: number }>).map((row) => [num(row.bucket), num(row.total)]));
  return [0, 10, 20, 30, 40, 50, 60, 70, 80, 90].map((bucket) => ({
    bucket,
    label: bucket === 90 ? "90–100" : `${bucket}–${bucket + 9}`,
    total: map.get(bucket) ?? 0,
  }));
}

function summarize(days: Awaited<ReturnType<typeof finishedByDay>>, registrations: Map<string, number>) {
  let attempts = 0;
  let scored = 0;
  let passes = 0;
  let scoreSum = 0;
  let readingSum = 0;
  let readingN = 0;
  let listeningSum = 0;
  let listeningN = 0;
  let newMembers = 0;
  for (const day of days) {
    attempts += day.attempts;
    scored += day.scored;
    passes += day.passes;
    scoreSum += day.scoreSum;
    readingSum += day.readingSum;
    readingN += day.readingN;
    listeningSum += day.listeningSum;
    listeningN += day.listeningN;
  }
  for (const total of registrations.values()) newMembers += total;
  return {
    attempts,
    scored,
    passes,
    newMembers,
    averageScore: scored ? Math.round((scoreSum / scored) * 10) / 10 : null,
    passRate: scored ? Math.round((passes / scored) * 1000) / 10 : null,
    readingAverage: readingN ? Math.round((readingSum / readingN) * 10) / 10 : null,
    listeningAverage: listeningN ? Math.round((listeningSum / listeningN) * 10) / 10 : null,
  };
}

function bounds(range: DateRange) {
  return {
    start: dayBoundsUtc(range.startKey, range.timeZone).start,
    end: dayBoundsUtc(range.endKey, range.timeZone).end,
  };
}

export async function getAdminOverview(input?: { from?: string | null; to?: string | null; preset?: string | null }) {
  const general = await getSettingsGroup("general");
  const timeZone = general.timezone || "Asia/Jakarta";
  const today = dateKeyInTimeZone(new Date(), timeZone);
  const preset = parseDatePreset(input?.preset);
  const presetRange = preset ? rangeForPreset(preset, today) : null;
  const range = await resolveDateRange({
    from: presetRange?.from ?? input?.from,
    to: presetRange?.to ?? input?.to,
    days: 29,
  });
  const previous = previousRange(range.startKey, range.endKey);
  const previousResolved: DateRange = { ...previous, timeZone };
  const offset = zoneOffsetMinutes(timeZone, bounds(range).start);
  const currentBounds = bounds(range);
  const previousBounds = bounds(previousResolved);

  const [currentDays, previousDays, currentRegs, previousRegs, buckets, liveRows, recent, pending, broken, analysis] =
    await Promise.all([
      finishedByDay(currentBounds.start, currentBounds.end, offset),
      finishedByDay(previousBounds.start, previousBounds.end, offset),
      registrationsByDay(currentBounds.start, currentBounds.end, offset),
      registrationsByDay(previousBounds.start, previousBounds.end, offset),
      scoreBuckets(currentBounds.start, currentBounds.end),
      db
        .select({
          id: attempts.id,
          packageTitle: attempts.packageTitle,
          mode: attempts.mode,
          currentSection: attempts.currentSection,
          sectionDeadlines: attempts.sectionDeadlines,
          violationCount: attempts.violationCount,
          startedAt: attempts.startedAt,
          userName: users.name,
        })
        .from(attempts)
        .innerJoin(users, eq(users.id, attempts.userId))
        .where(eq(attempts.status, "in_progress"))
        .orderBy(desc(attempts.startedAt))
        .limit(12),
      db
        .select({
          id: auditLogs.id,
          action: auditLogs.action,
          target: auditLogs.target,
          createdAt: auditLogs.createdAt,
          actorName: users.name,
        })
        .from(auditLogs)
        .leftJoin(users, eq(users.id, auditLogs.actorId))
        .orderBy(desc(auditLogs.createdAt))
        .limit(8),
      db
        .select({ id: users.id, name: users.name, email: users.email, createdAt: users.createdAt })
        .from(users)
        .where(and(eq(users.role, "member"), eq(users.active, false)))
        .orderBy(desc(users.createdAt))
        .limit(5),
      db
        .select({ id: questions.id, prompt: questions.prompt })
        .from(questions)
        .innerJoin(categories, eq(categories.id, questions.categoryId))
        .leftJoin(media, eq(media.id, questions.audioId))
        .where(
          and(
            eq(questions.status, "published"),
            eq(categories.section, "listening"),
            isNull(questions.deletedAt),
            or(isNull(questions.audioId), isNull(media.id), sql`${media.deletedAt} IS NOT NULL`),
          ),
        )
        .limit(5),
      getQuestionAnalysis({ limit: 8 }),
    ]);

  const current = summarize(currentDays, currentRegs);
  const prior = summarize(previousDays, previousRegs);
  const dayMap = new Map(currentDays.map((day) => [day.day, day]));
  const series = eachDateKey(range.startKey, range.endKey).map((key) => {
    const day = dayMap.get(key);
    const regs = currentRegs.get(key) ?? 0;
    return {
      date: key,
      registrations: regs,
      attempts: day?.attempts ?? 0,
      passRate: day && day.scored ? Math.round((day.passes / day.scored) * 1000) / 10 : 0,
      averageScore: day && day.scored ? Math.round((day.scoreSum / day.scored) * 10) / 10 : 0,
    };
  });
  const now = Date.now();
  const hardest = analysis.questions
    .filter((question) => question.answered >= 5 && question.correctRate != null)
    .slice(0, 3);

  return {
    range,
    preset,
    timeZone,
    kpis: {
      newMembers: {
        value: current.newMembers,
        delta: formatDelta(current.newMembers, prior.newMembers),
        spark: series.map((point) => point.registrations),
      },
      attempts: {
        value: current.attempts,
        delta: formatDelta(current.attempts, prior.attempts),
        spark: series.map((point) => point.attempts),
      },
      passRate: {
        value: current.passRate,
        delta: current.passRate != null && prior.passRate != null ? formatDelta(current.passRate, prior.passRate) : null,
        spark: series.map((point) => point.passRate),
      },
      averageScore: {
        value: current.averageScore,
        delta:
          current.averageScore != null && prior.averageScore != null
            ? formatDelta(current.averageScore, prior.averageScore)
            : null,
        spark: series.map((point) => point.averageScore),
      },
    },
    series,
    buckets,
    sections: {
      reading: current.readingAverage,
      listening: current.listeningAverage,
    },
    live: liveRows.map((row) => {
      const deadlines = Object.values(row.sectionDeadlines ?? {})
        .map((value) => new Date(value).getTime())
        .filter((value) => Number.isFinite(value));
      const remaining = deadlines.length ? Math.min(...deadlines) - now : null;
      return {
        id: row.id,
        userName: row.userName,
        packageTitle: row.packageTitle,
        mode: row.mode,
        section: row.currentSection,
        violations: row.violationCount,
        remainingLabel: formatRemaining(remaining),
      };
    }),
    recent: recent.map((row) => ({
      id: row.id,
      action: row.action,
      target: row.target,
      actorName: row.actorName ?? "Sistem",
      createdAt: row.createdAt.toISOString(),
    })),
    attention: {
      pending: pending.map((row) => ({
        id: row.id,
        name: row.name,
        email: row.email,
        createdAt: row.createdAt.toISOString(),
      })),
      brokenAudio: broken.map((row) => ({ id: row.id, prompt: row.prompt.slice(0, 80) })),
      hardest: hardest.map((question) => ({
        id: question.questionId,
        prompt: question.prompt.slice(0, 80),
        correctRate: question.correctRate,
      })),
    },
  };
}
