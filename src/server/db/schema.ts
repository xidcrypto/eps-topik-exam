import {
  boolean,
  datetime,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  primaryKey,
  text,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";
import type { PackageConfig } from "@/lib/package-config";
import type { AttemptScores } from "@/lib/scoring";

export type { PackageConfig } from "@/lib/package-config";
export { DEFAULT_PACKAGE_CONFIG } from "@/lib/package-config";
export type { AttemptScores } from "@/lib/scoring";

// Store instants as UTC. Datetime avoids MySQL TIMESTAMP's 2038 limit.
export const users = mysqlTable("users", {
  id: varchar("id", { length: 36 }).primaryKey(),
  email: varchar("email", { length: 254 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  name: varchar("name", { length: 150 }).notNull(),
  role: mysqlEnum("role", ["member", "admin"]).notNull().default("member"),
  active: boolean("active").notNull().default(true),
  createdAt: datetime("created_at", { mode: "date", fsp: 3 }).notNull(),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 3 }).notNull(),
}, (table) => [
  index("users_role_created_idx").on(table.role, table.createdAt),
  index("users_role_active_idx").on(table.role, table.active),
]);

export const sessions = mysqlTable("sessions", {
  tokenHash: varchar("token_hash", { length: 64 }).primaryKey(),
  userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: datetime("expires_at", { mode: "date", fsp: 3 }).notNull(),
  createdAt: datetime("created_at", { mode: "date", fsp: 3 }).notNull(),
}, (table) => [
  index("sessions_user_idx").on(table.userId),
  index("sessions_expiry_idx").on(table.expiresAt),
]);

export const settings = mysqlTable("settings", {
  key: varchar("key", { length: 100 }).primaryKey(),
  value: json("value").$type<unknown>().notNull(),
});

export const authRateLimits = mysqlTable("auth_rate_limits", {
  key: varchar("key", { length: 64 }).primaryKey(),
  count: int("count", { unsigned: true }).notNull(),
  expiresAt: datetime("expires_at", { mode: "date", fsp: 3 }).notNull(),
}, (table) => [index("auth_rate_limits_expiry_idx").on(table.expiresAt)]);

export const categories = mysqlTable("categories", {
  id: varchar("id", { length: 36 }).primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  section: mysqlEnum("section", ["reading", "listening"]).notNull(),
  createdAt: datetime("created_at", { mode: "date", fsp: 3 }).notNull(),
}, (table) => [
  uniqueIndex("categories_section_name_uidx").on(table.section, table.name),
  index("categories_section_idx").on(table.section),
]);

export const media = mysqlTable("media", {
  id: varchar("id", { length: 36 }).primaryKey(),
  type: mysqlEnum("type", ["image", "audio"]).notNull(),
  path: varchar("path", { length: 255 }).notNull(),
  mime: varchar("mime", { length: 100 }).notNull(),
  size: int("size", { unsigned: true }).notNull(),
  originalName: varchar("original_name", { length: 255 }).notNull(),
  createdBy: varchar("created_by", { length: 36 }).references(() => users.id, { onDelete: "set null" }),
  createdAt: datetime("created_at", { mode: "date", fsp: 3 }).notNull(),
  deletedAt: datetime("deleted_at", { mode: "date", fsp: 3 }),
}, (table) => [
  index("media_type_idx").on(table.type),
  index("media_created_by_idx").on(table.createdBy),
  index("media_deleted_idx").on(table.deletedAt),
]);

export const questions = mysqlTable("questions", {
  id: varchar("id", { length: 36 }).primaryKey(),
  categoryId: varchar("category_id", { length: 36 }).notNull().references(() => categories.id, { onDelete: "restrict" }),
  prompt: text("prompt").notNull(),
  passage: text("passage"),
  imageId: varchar("image_id", { length: 36 }).references(() => media.id, { onDelete: "set null" }),
  audioId: varchar("audio_id", { length: 36 }).references(() => media.id, { onDelete: "set null" }),
  explanation: text("explanation"),
  status: mysqlEnum("status", ["draft", "published"]).notNull().default("draft"),
  createdAt: datetime("created_at", { mode: "date", fsp: 3 }).notNull(),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 3 }).notNull(),
  deletedAt: datetime("deleted_at", { mode: "date", fsp: 3 }),
}, (table) => [
  index("questions_category_idx").on(table.categoryId),
  index("questions_status_idx").on(table.status),
  index("questions_image_idx").on(table.imageId),
  index("questions_audio_idx").on(table.audioId),
  index("questions_deleted_idx").on(table.deletedAt),
  index("questions_status_deleted_idx").on(table.status, table.deletedAt),
]);

/** Frozen editor snapshot. Restoring a revision writes a new revision; it does not rewrite history. */
export type QuestionRevisionSnapshot = {
  categoryId: string;
  prompt: string;
  passage: string | null;
  explanation: string | null;
  imageId: string | null;
  audioId: string | null;
  status: "draft" | "published";
  options: Array<{
    position: number;
    text: string | null;
    imageId: string | null;
    isCorrect: boolean;
  }>;
};

export const questionRevisions = mysqlTable("question_revisions", {
  id: varchar("id", { length: 36 }).primaryKey(),
  questionId: varchar("question_id", { length: 36 }).notNull().references(() => questions.id, { onDelete: "cascade" }),
  actorId: varchar("actor_id", { length: 36 }).references(() => users.id, { onDelete: "set null" }),
  snapshot: json("snapshot").$type<QuestionRevisionSnapshot>().notNull(),
  createdAt: datetime("created_at", { mode: "date", fsp: 3 }).notNull(),
}, (table) => [
  index("question_revisions_question_idx").on(table.questionId, table.createdAt),
]);

export const options = mysqlTable("options", {
  id: varchar("id", { length: 36 }).primaryKey(),
  questionId: varchar("question_id", { length: 36 }).notNull().references(() => questions.id, { onDelete: "cascade" }),
  position: int("position", { unsigned: true }).notNull(),
  text: text("text"),
  imageId: varchar("image_id", { length: 36 }).references(() => media.id, { onDelete: "set null" }),
  isCorrect: boolean("is_correct").notNull().default(false),
}, (table) => [
  uniqueIndex("options_question_position_uidx").on(table.questionId, table.position),
  index("options_question_idx").on(table.questionId),
  index("options_image_idx").on(table.imageId),
]);

export const packages = mysqlTable("packages", {
  id: varchar("id", { length: 36 }).primaryKey(),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description"),
  config: json("config").$type<PackageConfig>().notNull(),
  status: mysqlEnum("status", ["draft", "published"]).notNull().default("draft"),
  createdAt: datetime("created_at", { mode: "date", fsp: 3 }).notNull(),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 3 }).notNull(),
  deletedAt: datetime("deleted_at", { mode: "date", fsp: 3 }),
}, (table) => [
  index("packages_status_idx").on(table.status),
  index("packages_deleted_idx").on(table.deletedAt),
]);

export const packageQuestions = mysqlTable("package_questions", {
  packageId: varchar("package_id", { length: 36 }).notNull().references(() => packages.id, { onDelete: "cascade" }),
  questionId: varchar("question_id", { length: 36 }).notNull().references(() => questions.id, { onDelete: "restrict" }),
  position: int("position", { unsigned: true }).notNull(),
}, (table) => [
  primaryKey({ columns: [table.packageId, table.questionId], name: "package_questions_pk" }),
  uniqueIndex("package_questions_position_uidx").on(table.packageId, table.position),
  index("package_questions_question_idx").on(table.questionId),
]);

export const auditLogs = mysqlTable("audit_logs", {
  id: varchar("id", { length: 36 }).primaryKey(),
  actorId: varchar("actor_id", { length: 36 }).references(() => users.id, { onDelete: "set null" }),
  action: varchar("action", { length: 100 }).notNull(),
  target: varchar("target", { length: 255 }).notNull(),
  meta: json("meta").$type<Record<string, unknown>>(),
  createdAt: datetime("created_at", { mode: "date", fsp: 3 }).notNull(),
}, (table) => [
  index("audit_logs_actor_idx").on(table.actorId),
  index("audit_logs_created_idx").on(table.createdAt),
]);

/** Hashed visitor id only — never store raw IP. Daily salt rotates the hash. */
export const pageViews = mysqlTable("page_views", {
  id: varchar("id", { length: 36 }).primaryKey(),
  visitorHash: varchar("visitor_hash", { length: 64 }).notNull(),
  path: varchar("path", { length: 500 }).notNull(),
  referrer: varchar("referrer", { length: 500 }),
  device: varchar("device", { length: 40 }).notNull(),
  browser: varchar("browser", { length: 40 }).notNull(),
  createdAt: datetime("created_at", { mode: "date", fsp: 3 }).notNull(),
}, (table) => [
  index("page_views_created_idx").on(table.createdAt),
  index("page_views_path_idx").on(table.path),
  index("page_views_visitor_created_idx").on(table.visitorHash, table.createdAt),
]);

/** Kept after raw page_views are purged by retention. dateKey is YYYY-MM-DD in site TZ. */
export const dailyStats = mysqlTable("daily_stats", {
  dateKey: varchar("date_key", { length: 10 }).primaryKey(),
  pageViews: int("page_views", { unsigned: true }).notNull().default(0),
  uniqueVisitors: int("unique_visitors", { unsigned: true }).notNull().default(0),
  attempts: int("attempts", { unsigned: true }).notNull().default(0),
  averageScore: int("average_score", { unsigned: true }),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 3 }).notNull(),
});

export const announcements = mysqlTable("announcements", {
  id: varchar("id", { length: 36 }).primaryKey(),
  title: varchar("title", { length: 200 }).notNull(),
  body: text("body").notNull(),
  status: mysqlEnum("status", ["draft", "scheduled", "published", "hidden"]).notNull().default("draft"),
  startsAt: datetime("starts_at", { mode: "date", fsp: 3 }),
  endsAt: datetime("ends_at", { mode: "date", fsp: 3 }),
  createdAt: datetime("created_at", { mode: "date", fsp: 3 }).notNull(),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 3 }).notNull(),
}, (table) => [
  index("announcements_status_idx").on(table.status),
  index("announcements_starts_idx").on(table.startsAt),
]);

/** Full question + key snapshot frozen when an attempt starts (server-only; never send keys mid-attempt). */
export type AttemptSnapshotOption = {
  id: string;
  position: number;
  text: string | null;
  imageId: string | null;
  isCorrect: boolean;
};

export type AttemptSnapshotQuestion = {
  id: string;
  position: number;
  section: "reading" | "listening";
  categoryId: string;
  categoryName: string;
  prompt: string;
  passage: string | null;
  imageId: string | null;
  audioId: string | null;
  explanation: string | null;
  options: AttemptSnapshotOption[];
};

/** ISO timestamps keyed by section; server owns deadlines, browser timer is display only. */
export type AttemptSectionDeadlines = Partial<Record<"reading" | "listening", string>>;

/** Server-side exam lock violation log (tab switch, leave fullscreen, etc.). */
export type AttemptViolation = {
  type: "tab_hidden" | "leave_fullscreen" | "nav_block" | "device_mismatch" | "admin_force_end" | "other";
  at: string;
  detail?: string;
};

export const attempts = mysqlTable("attempts", {
  id: varchar("id", { length: 36 }).primaryKey(),
  userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }),
  /** Null for category-only practice sessions. */
  packageId: varchar("package_id", { length: 36 }).references(() => packages.id, { onDelete: "restrict" }),
  packageTitle: varchar("package_title", { length: 200 }).notNull(),
  /** Set when practice is started from a single category. */
  sourceCategoryId: varchar("source_category_id", { length: 36 }).references(() => categories.id, { onDelete: "set null" }),
  mode: mysqlEnum("mode", ["simulation", "practice"]).notNull(),
  status: mysqlEnum("status", ["in_progress", "submitted", "expired"]).notNull().default("in_progress"),
  config: json("config").$type<PackageConfig>().notNull(),
  snapshot: json("snapshot").$type<AttemptSnapshotQuestion[]>().notNull(),
  currentSection: mysqlEnum("current_section", ["reading", "listening"]),
  sectionStartedAt: datetime("section_started_at", { mode: "date", fsp: 3 }),
  sectionDeadlines: json("section_deadlines").$type<AttemptSectionDeadlines>().notNull(),
  scores: json("scores").$type<AttemptScores>(),
  /** SHA-256 of device binding token (httpOnly cookie); null until first bind. */
  deviceTokenHash: varchar("device_token_hash", { length: 64 }),
  violationCount: int("violation_count", { unsigned: true }).notNull().default(0),
  violations: json("violations").$type<AttemptViolation[]>().notNull().default([]),
  startedAt: datetime("started_at", { mode: "date", fsp: 3 }).notNull(),
  submittedAt: datetime("submitted_at", { mode: "date", fsp: 3 }),
  createdAt: datetime("created_at", { mode: "date", fsp: 3 }).notNull(),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 3 }).notNull(),
}, (table) => [
  index("attempts_user_idx").on(table.userId),
  index("attempts_package_idx").on(table.packageId),
  index("attempts_source_category_idx").on(table.sourceCategoryId),
  index("attempts_status_idx").on(table.status),
  index("attempts_user_status_idx").on(table.userId, table.status),
  index("attempts_started_idx").on(table.startedAt),
  index("attempts_status_started_idx").on(table.status, table.startedAt),
  index("attempts_submitted_idx").on(table.submittedAt),
]);

export const attemptAnswers = mysqlTable("attempt_answers", {
  attemptId: varchar("attempt_id", { length: 36 }).notNull().references(() => attempts.id, { onDelete: "cascade" }),
  questionId: varchar("question_id", { length: 36 }).notNull(),
  optionId: varchar("option_id", { length: 36 }),
  flagged: boolean("flagged").notNull().default(false),
  audioPlays: int("audio_plays", { unsigned: true }).notNull().default(0),
  locked: boolean("locked").notNull().default(false),
  updatedAt: datetime("updated_at", { mode: "date", fsp: 3 }).notNull(),
}, (table) => [
  primaryKey({ columns: [table.attemptId, table.questionId], name: "attempt_answers_pk" }),
  index("attempt_answers_attempt_idx").on(table.attemptId),
]);

