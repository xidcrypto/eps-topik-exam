import "server-only";
import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  inArray,
  isNull,
  like,
  lte,
  ne,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import {
  addCalendarDays,
  dateKeyInTimeZone,
  dayBoundsUtc,
  eachDateKey,
  parseDateKey,
} from "@/lib/datetime";
import { db } from "@/server/db";
import {
  attemptAnswers,
  attempts,
  packages,
  sessions,
  users,
  type AttemptSnapshotQuestion,
} from "@/server/db/schema";
import { getSettingsGroup } from "@/server/services/settings";
import { getAdminContentStats } from "@/server/services/content";

export type DateRange = { startKey: string; endKey: string; timeZone: string };

export async function resolveDateRange(input?: {
  from?: string | null;
  to?: string | null;
  days?: number;
}): Promise<DateRange> {
  const general = await getSettingsGroup("general");
  const timeZone = general.timezone || "Asia/Jakarta";
  const today = dateKeyInTimeZone(new Date(), timeZone);
  const endKey = parseDateKey(input?.to ?? undefined) ?? today;
  const defaultStart = addCalendarDays(endKey, -(input?.days ?? 29));
  let startKey = parseDateKey(input?.from ?? undefined) ?? defaultStart;
  if (startKey > endKey) {
    const tmp = startKey;
    startKey = endKey;
    // swap
    return { startKey: endKey, endKey: tmp, timeZone };
  }
  return { startKey, endKey, timeZone };
}

function rangeBounds(range: DateRange) {
  const start = dayBoundsUtc(range.startKey, range.timeZone).start;
  const end = dayBoundsUtc(range.endKey, range.timeZone).end;
  return { start, end };
}

export async function getOverviewStats(range?: DateRange) {
  const resolved = range ?? (await resolveDateRange({ days: 29 }));
  const { start, end } = rangeBounds(resolved);
  const todayBounds = dayBoundsUtc(
    dateKeyInTimeZone(new Date(), resolved.timeZone),
    resolved.timeZone,
  );
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [
    memberTotalRow,
    newMembersRow,
    activeSessionsRow,
    examsTodayRow,
    finishedInRange,
    content,
  ] = await Promise.all([
    db.select({ total: count() }).from(users).where(eq(users.role, "member")),
    db
      .select({ total: count() })
      .from(users)
      .where(and(eq(users.role, "member"), gte(users.createdAt, start), lte(users.createdAt, end))),
    db
      .select({ total: sql<number>`count(distinct ${sessions.userId})` })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(and(eq(users.role, "member"), gte(sessions.expiresAt, new Date()), gte(sessions.createdAt, weekAgo))),
    db
      .select({ total: count() })
      .from(attempts)
      .where(
        and(
          inArray(attempts.status, ["submitted", "expired"]),
          gte(attempts.submittedAt, todayBounds.start),
          lte(attempts.submittedAt, todayBounds.end),
        ),
      ),
    db
      .select({
        id: attempts.id,
        scores: attempts.scores,
        submittedAt: attempts.submittedAt,
        mode: attempts.mode,
      })
      .from(attempts)
      .where(
        and(
          inArray(attempts.status, ["submitted", "expired"]),
          gte(attempts.submittedAt, start),
          lte(attempts.submittedAt, end),
        ),
      ),
    getAdminContentStats(),
  ]);

  let scoreSum = 0;
  let scoreCount = 0;
  let passCount = 0;
  const byDay = new Map<string, { attempts: number; scoreSum: number; scoreCount: number; passes: number }>();
  for (const key of eachDateKey(resolved.startKey, resolved.endKey)) {
    byDay.set(key, { attempts: 0, scoreSum: 0, scoreCount: 0, passes: 0 });
  }

  for (const row of finishedInRange) {
    const submitted = row.submittedAt ?? null;
    if (!submitted) continue;
    const key = dateKeyInTimeZone(submitted, resolved.timeZone);
    const bucket = byDay.get(key) ?? { attempts: 0, scoreSum: 0, scoreCount: 0, passes: 0 };
    bucket.attempts += 1;
    if (row.scores) {
      bucket.scoreSum += row.scores.total;
      bucket.scoreCount += 1;
      scoreSum += row.scores.total;
      scoreCount += 1;
      if (row.scores.passed) {
        bucket.passes += 1;
        passCount += 1;
      }
    }
    byDay.set(key, bucket);
  }

  const trend = eachDateKey(resolved.startKey, resolved.endKey).map((key) => {
    const b = byDay.get(key)!;
    return {
      date: key,
      attempts: b.attempts,
      averageScore: b.scoreCount ? Math.round((b.scoreSum / b.scoreCount) * 10) / 10 : null,
      passRate: b.scoreCount ? Math.round((b.passes / b.scoreCount) * 1000) / 10 : null,
    };
  });

  return {
    range: resolved,
    membersTotal: memberTotalRow[0]?.total ?? 0,
    membersNew: newMembersRow[0]?.total ?? 0,
    activeMembers: Number(activeSessionsRow[0]?.total ?? 0),
    examsToday: examsTodayRow[0]?.total ?? 0,
    finishedAttempts: finishedInRange.length,
    averageScore: scoreCount ? Math.round((scoreSum / scoreCount) * 10) / 10 : null,
    passRate: scoreCount ? Math.round((passCount / scoreCount) * 1000) / 10 : null,
    trend,
    content: {
      questions: content.questions,
      packages: content.packages,
      publishedQuestions: content.publishedQuestions,
      publishedPackages: content.publishedPackages,
    },
  };
}

export async function getRecap(range: DateRange) {
  const { start, end } = rangeBounds(range);
  const rows = await db
    .select({
      id: attempts.id,
      packageId: attempts.packageId,
      packageTitle: attempts.packageTitle,
      mode: attempts.mode,
      status: attempts.status,
      scores: attempts.scores,
      submittedAt: attempts.submittedAt,
      userId: attempts.userId,
      userName: users.name,
      userEmail: users.email,
    })
    .from(attempts)
    .innerJoin(users, eq(users.id, attempts.userId))
    .where(
      and(
        inArray(attempts.status, ["submitted", "expired"]),
        gte(attempts.submittedAt, start),
        lte(attempts.submittedAt, end),
      ),
    )
    .orderBy(desc(attempts.submittedAt));

  type Agg = {
    key: string;
    label: string;
    attempts: number;
    scoreSum: number;
    scoreCount: number;
    passes: number;
    readingSum: number;
    listeningSum: number;
    readingCount: number;
    listeningCount: number;
  };

  const byPackage = new Map<string, Agg>();
  const byMode = new Map<string, Agg>();
  const byDay = new Map<string, Agg>();

  const bump = (map: Map<string, Agg>, key: string, label: string, row: (typeof rows)[number]) => {
    const agg = map.get(key) ?? {
      key,
      label,
      attempts: 0,
      scoreSum: 0,
      scoreCount: 0,
      passes: 0,
      readingSum: 0,
      listeningSum: 0,
      readingCount: 0,
      listeningCount: 0,
    };
    agg.attempts += 1;
    if (row.scores) {
      agg.scoreSum += row.scores.total;
      agg.scoreCount += 1;
      if (row.scores.passed) agg.passes += 1;
      if (row.scores.bySection.reading != null) {
        agg.readingSum += row.scores.bySection.reading;
        agg.readingCount += 1;
      }
      if (row.scores.bySection.listening != null) {
        agg.listeningSum += row.scores.bySection.listening;
        agg.listeningCount += 1;
      }
    }
    map.set(key, agg);
  };

  for (const row of rows) {
    const pkgKey = row.packageId ?? `title:${row.packageTitle}`;
    bump(byPackage, pkgKey, row.packageTitle, row);
    bump(byMode, row.mode, row.mode === "simulation" ? "Simulasi" : "Latihan", row);
    if (row.submittedAt) {
      const day = dateKeyInTimeZone(row.submittedAt, range.timeZone);
      bump(byDay, day, day, row);
    }
  }

  const finalize = (agg: Agg) => ({
    key: agg.key,
    label: agg.label,
    attempts: agg.attempts,
    averageScore: agg.scoreCount ? Math.round((agg.scoreSum / agg.scoreCount) * 10) / 10 : null,
    passRate: agg.scoreCount ? Math.round((agg.passes / agg.scoreCount) * 1000) / 10 : null,
    avgReading: agg.readingCount ? Math.round((agg.readingSum / agg.readingCount) * 10) / 10 : null,
    avgListening: agg.listeningCount ? Math.round((agg.listeningSum / agg.listeningCount) * 10) / 10 : null,
  });

  return {
    range,
    totalAttempts: rows.length,
    byPackage: [...byPackage.values()].map(finalize).sort((a, b) => b.attempts - a.attempts),
    byMode: [...byMode.values()].map(finalize),
    byDay: eachDateKey(range.startKey, range.endKey).map((key) => {
      const found = byDay.get(key);
      return found
        ? finalize(found)
        : { key, label: key, attempts: 0, averageScore: null, passRate: null, avgReading: null, avgListening: null };
    }),
    rows: rows.slice(0, 500).map((row) => ({
      id: row.id,
      packageTitle: row.packageTitle,
      mode: row.mode,
      status: row.status,
      userName: row.userName,
      userEmail: row.userEmail,
      total: row.scores?.total ?? null,
      passed: row.scores?.passed ?? null,
      reading: row.scores?.bySection.reading ?? null,
      listening: row.scores?.bySection.listening ?? null,
      submittedAt: row.submittedAt?.toISOString() ?? null,
    })),
  };
}

export async function listAdminAttempts(input: {
  page?: number;
  pageSize?: number;
  q?: string;
  packageId?: string;
  mode?: "simulation" | "practice";
  result?: "pass" | "fail" | "all";
  status?: "submitted" | "expired" | "in_progress" | "all";
  from?: string | null;
  to?: string | null;
  sort?: "started" | "submitted" | "score";
  dir?: "asc" | "desc";
}) {
  const page = Math.max(1, input.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, input.pageSize ?? 20));
  const range = await resolveDateRange({ from: input.from, to: input.to, days: 89 });
  const { start, end } = rangeBounds(range);

  const filters: SQL[] = [
    gte(attempts.startedAt, start),
    lte(attempts.startedAt, end),
  ];

  if (input.packageId) filters.push(eq(attempts.packageId, input.packageId));
  if (input.mode) filters.push(eq(attempts.mode, input.mode));
  if (input.status && input.status !== "all") filters.push(eq(attempts.status, input.status));
  else filters.push(ne(attempts.status, "in_progress"));

  if (input.q?.trim()) {
    const term = `%${input.q.trim()}%`;
    filters.push(or(like(users.name, term), like(users.email, term), like(attempts.packageTitle, term))!);
  }
  if (input.result === "pass") {
    filters.push(sql`JSON_UNQUOTE(JSON_EXTRACT(${attempts.scores}, '$.passed')) = 'true'`);
  }
  if (input.result === "fail") {
    filters.push(sql`JSON_UNQUOTE(JSON_EXTRACT(${attempts.scores}, '$.passed')) = 'false'`);
  }

  const where = and(...filters);
  const direction = input.dir === "asc" ? asc : desc;
  const scoreExpr = sql`CAST(JSON_UNQUOTE(JSON_EXTRACT(${attempts.scores}, '$.total')) AS DECIMAL(12,2))`;
  const order =
    input.sort === "score"
      ? direction(scoreExpr)
      : input.sort === "submitted"
        ? direction(attempts.submittedAt)
        : direction(attempts.startedAt);

  const [totalRow] = await db
    .select({ total: count() })
    .from(attempts)
    .innerJoin(users, eq(users.id, attempts.userId))
    .where(where);
  const pageRows = await db
    .select({
      id: attempts.id,
      packageId: attempts.packageId,
      packageTitle: attempts.packageTitle,
      mode: attempts.mode,
      status: attempts.status,
      scores: attempts.scores,
      startedAt: attempts.startedAt,
      submittedAt: attempts.submittedAt,
      userId: users.id,
      userName: users.name,
      userEmail: users.email,
    })
    .from(attempts)
    .innerJoin(users, eq(users.id, attempts.userId))
    .where(where)
    .orderBy(order)
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const rankingRows = await db
    .select({
      id: attempts.id,
      packageTitle: attempts.packageTitle,
      scores: attempts.scores,
      submittedAt: attempts.submittedAt,
      userName: users.name,
      userEmail: users.email,
    })
    .from(attempts)
    .innerJoin(users, eq(users.id, attempts.userId))
    .where(and(where, eq(attempts.mode, "simulation"), sql`${attempts.scores} IS NOT NULL`))
    .orderBy(desc(scoreExpr))
    .limit(20);
  const ranking = rankingRows.map((r, index) => ({
    rank: index + 1,
    attemptId: r.id,
    userName: r.userName,
    userEmail: r.userEmail,
    packageTitle: r.packageTitle,
    total: r.scores!.total,
    passed: r.scores!.passed,
    submittedAt: r.submittedAt?.toISOString() ?? null,
  }));
  const total = Number(totalRow?.total ?? 0);

  const packageOptions = await db
    .select({ id: packages.id, title: packages.title })
    .from(packages)
    .orderBy(asc(packages.title));

  return {
    range,
    page,
    pageSize,
    total,
    rows: pageRows.map((r) => ({
      id: r.id,
      packageId: r.packageId,
      packageTitle: r.packageTitle,
      mode: r.mode,
      status: r.status,
      total: r.scores?.total ?? null,
      maxTotal: r.scores?.maxTotal ?? null,
      passed: r.scores?.passed ?? null,
      reading: r.scores?.bySection.reading ?? null,
      listening: r.scores?.bySection.listening ?? null,
      startedAt: r.startedAt.toISOString(),
      submittedAt: r.submittedAt?.toISOString() ?? null,
      userId: r.userId,
      userName: r.userName,
      userEmail: r.userEmail,
    })),
    ranking,
    packageOptions,
  };
}

export async function getAdminAttemptDetail(attemptId: string) {
  const [row] = await db
    .select({
      attempt: attempts,
      userName: users.name,
      userEmail: users.email,
      userId: users.id,
    })
    .from(attempts)
    .innerJoin(users, eq(users.id, attempts.userId))
    .where(eq(attempts.id, attemptId));
  if (!row) return null;

  const answers = await db
    .select()
    .from(attemptAnswers)
    .where(eq(attemptAnswers.attemptId, attemptId));
  const answerMap = new Map(answers.map((a) => [a.questionId, a]));

  const detail = row.attempt.snapshot.map((q: AttemptSnapshotQuestion) => {
    const ans = answerMap.get(q.id);
    const chosen = q.options.find((o) => o.id === ans?.optionId) ?? null;
    const correct = q.options.find((o) => o.isCorrect) ?? null;
    return {
      questionId: q.id,
      position: q.position,
      section: q.section,
      categoryName: q.categoryName,
      prompt: q.prompt,
      passage: q.passage,
      explanation: q.explanation,
      chosenOptionId: ans?.optionId ?? null,
      chosenText: chosen?.text ?? null,
      correctOptionId: correct?.id ?? null,
      correctText: correct?.text ?? null,
      isCorrect: Boolean(chosen?.isCorrect),
      flagged: ans?.flagged ?? false,
      audioPlays: ans?.audioPlays ?? 0,
      options: q.options.map((o) => ({
        id: o.id,
        position: o.position,
        text: o.text,
        isCorrect: o.isCorrect,
      })),
    };
  });

  return {
    id: row.attempt.id,
    packageTitle: row.attempt.packageTitle,
    packageId: row.attempt.packageId,
    mode: row.attempt.mode,
    status: row.attempt.status,
    scores: row.attempt.scores,
    config: row.attempt.config,
    startedAt: row.attempt.startedAt.toISOString(),
    submittedAt: row.attempt.submittedAt?.toISOString() ?? null,
    violationCount: row.attempt.violationCount ?? 0,
    violations: Array.isArray(row.attempt.violations) ? row.attempt.violations : [],
    deviceBound: Boolean(row.attempt.deviceTokenHash),
    lockEnabled: row.attempt.config?.lockEnabled ?? true,
    user: { id: row.userId, name: row.userName, email: row.userEmail },
    questions: detail,
  };
}

export async function listMembers(input: {
  page?: number;
  pageSize?: number;
  q?: string;
  active?: "all" | "yes" | "no";
  role?: "all" | "member" | "admin";
  sort?: "created" | "name" | "email";
  dir?: "asc" | "desc";
}) {
  const page = Math.max(1, input.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, input.pageSize ?? 20));
  const filters: SQL[] = [];
  if (input.role && input.role !== "all") filters.push(eq(users.role, input.role));
  if (input.active === "yes") filters.push(eq(users.active, true));
  if (input.active === "no") filters.push(eq(users.active, false));
  if (input.q?.trim()) {
    const term = `%${input.q.trim()}%`;
    filters.push(or(like(users.name, term), like(users.email, term))!);
  }
  const where = filters.length ? and(...filters) : undefined;

  const [totalRow] = await db.select({ total: count() }).from(users).where(where);
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      active: users.active,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .where(where)
    .orderBy(
      (input.dir === "asc" ? asc : desc)(
        input.sort === "name" ? users.name : input.sort === "email" ? users.email : users.createdAt,
      ),
    )
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const ids = rows.map((r) => r.id);
  const attemptCounts =
    ids.length === 0
      ? []
      : await db
          .select({
            userId: attempts.userId,
            total: count(),
          })
          .from(attempts)
          .where(inArray(attempts.userId, ids))
          .groupBy(attempts.userId);
  const countMap = new Map(attemptCounts.map((r) => [r.userId, r.total]));

  return {
    page,
    pageSize,
    total: totalRow?.total ?? 0,
    rows: rows.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
      attemptCount: countMap.get(r.id) ?? 0,
    })),
  };
}

export async function getMemberDetail(userId: string) {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) return null;

  const [sessionRows, attemptRows] = await Promise.all([
    db
      .select({
        tokenHash: sessions.tokenHash,
        createdAt: sessions.createdAt,
        expiresAt: sessions.expiresAt,
      })
      .from(sessions)
      .where(eq(sessions.userId, userId))
      .orderBy(desc(sessions.createdAt))
      .limit(20),
    db
      .select({
        id: attempts.id,
        packageTitle: attempts.packageTitle,
        mode: attempts.mode,
        status: attempts.status,
        scores: attempts.scores,
        startedAt: attempts.startedAt,
        submittedAt: attempts.submittedAt,
      })
      .from(attempts)
      .where(eq(attempts.userId, userId))
      .orderBy(desc(attempts.startedAt))
      .limit(50),
  ]);

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      active: user.active,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    },
    sessions: sessionRows.map((s) => ({
      tokenHashPrefix: s.tokenHash.slice(0, 8),
      createdAt: s.createdAt.toISOString(),
      expiresAt: s.expiresAt.toISOString(),
      active: s.expiresAt > new Date(),
    })),
    attempts: attemptRows.map((a) => ({
      id: a.id,
      packageTitle: a.packageTitle,
      mode: a.mode,
      status: a.status,
      total: a.scores?.total ?? null,
      passed: a.scores?.passed ?? null,
      startedAt: a.startedAt.toISOString(),
      submittedAt: a.submittedAt?.toISOString() ?? null,
    })),
  };
}

export async function getQuestionAnalysis(input?: { limit?: number }) {
  const limit = Math.min(200, Math.max(10, input?.limit ?? 100));
  const finished = await db
    .select({
      id: attempts.id,
      snapshot: attempts.snapshot,
      status: attempts.status,
    })
    .from(attempts)
    .where(inArray(attempts.status, ["submitted", "expired"]))
    .orderBy(desc(attempts.submittedAt))
    .limit(300);

  if (finished.length === 0) {
    return { questions: [], weakestCategories: [], sampleSize: 0 };
  }

  const attemptIds = finished.map((f) => f.id);
  const answers = await db
    .select()
    .from(attemptAnswers)
    .where(inArray(attemptAnswers.attemptId, attemptIds));

  const answersByAttempt = new Map<string, Map<string, string | null>>();
  for (const ans of answers) {
    const map = answersByAttempt.get(ans.attemptId) ?? new Map();
    map.set(ans.questionId, ans.optionId);
    answersByAttempt.set(ans.attemptId, map);
  }

  type QStat = {
    questionId: string;
    prompt: string;
    section: "reading" | "listening";
    categoryName: string;
    appearances: number;
    answered: number;
    correct: number;
    optionCounts: Record<string, number>;
    optionLabels: Record<string, string>;
  };

  const stats = new Map<string, QStat>();
  const category = new Map<string, { name: string; section: string; appearances: number; correct: number }>();

  for (const attempt of finished) {
    const chosen = answersByAttempt.get(attempt.id) ?? new Map();
    for (const q of attempt.snapshot) {
      const st =
        stats.get(q.id) ??
        ({
          questionId: q.id,
          prompt: q.prompt,
          section: q.section,
          categoryName: q.categoryName,
          appearances: 0,
          answered: 0,
          correct: 0,
          optionCounts: Object.fromEntries(q.options.map((o) => [o.id, 0])),
          optionLabels: Object.fromEntries(
            q.options.map((o) => [o.id, o.text ?? `Opsi ${o.position}`]),
          ),
        } satisfies QStat);
      st.appearances += 1;
      const optionId = chosen.get(q.id) ?? null;
      if (optionId) {
        st.answered += 1;
        st.optionCounts[optionId] = (st.optionCounts[optionId] ?? 0) + 1;
        const opt = q.options.find((o) => o.id === optionId);
        if (opt?.isCorrect) st.correct += 1;
      }
      stats.set(q.id, st);

      const catKey = `${q.section}:${q.categoryName}`;
      const cat = category.get(catKey) ?? {
        name: q.categoryName,
        section: q.section,
        appearances: 0,
        correct: 0,
      };
      cat.appearances += 1;
      if (optionId) {
        const opt = q.options.find((o) => o.id === optionId);
        if (opt?.isCorrect) cat.correct += 1;
      }
      category.set(catKey, cat);
    }
  }

  const questionsOut = [...stats.values()]
    .map((st) => {
      const correctRate = st.answered ? st.correct / st.answered : null;
      const mostChosen = Object.entries(st.optionCounts).sort((a, b) => b[1] - a[1])[0];
      let difficulty: "too_easy" | "too_hard" | "balanced" | "insufficient" = "insufficient";
      if (st.answered >= 5 && correctRate != null) {
        if (correctRate >= 0.9) difficulty = "too_easy";
        else if (correctRate <= 0.25) difficulty = "too_hard";
        else difficulty = "balanced";
      }
      return {
        questionId: st.questionId,
        prompt: st.prompt,
        section: st.section,
        categoryName: st.categoryName,
        appearances: st.appearances,
        answered: st.answered,
        correct: st.correct,
        correctRate: correctRate != null ? Math.round(correctRate * 1000) / 10 : null,
        mostChosenOption: mostChosen
          ? { id: mostChosen[0], label: st.optionLabels[mostChosen[0]] ?? mostChosen[0], count: mostChosen[1] }
          : null,
        difficulty,
        optionCounts: Object.entries(st.optionCounts).map(([id, count]) => ({
          id,
          label: st.optionLabels[id] ?? id,
          count,
        })),
      };
    })
    .sort((a, b) => (a.correctRate ?? 999) - (b.correctRate ?? 999))
    .slice(0, limit);

  const weakestCategories = [...category.values()]
    .map((c) => ({
      name: c.name,
      section: c.section,
      appearances: c.appearances,
      correctRate: c.appearances ? Math.round((c.correct / c.appearances) * 1000) / 10 : null,
    }))
    .sort((a, b) => (a.correctRate ?? 999) - (b.correctRate ?? 999))
    .slice(0, 10);

  return { questions: questionsOut, weakestCategories, sampleSize: finished.length };
}

export async function listPublishedPackagesLite() {
  return db
    .select({ id: packages.id, title: packages.title, status: packages.status })
    .from(packages)
    .where(and(eq(packages.status, "published"), isNull(packages.deletedAt)))
    .orderBy(asc(packages.title));
}
