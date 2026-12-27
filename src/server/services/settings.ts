import "server-only";
import { randomUUID } from "node:crypto";
import { cache } from "react";
import {
  SETTINGS_DEFAULTS,
  appSettingsSchema,
  parseSettingsGroup,
  safeParseSettingsGroup,
  settingsGroups,
  type AppSettings,
  type SettingsGroup,
} from "@/lib/settings/schema";
import { db } from "@/server/db";
import { auditLogs, settings } from "@/server/db/schema";

type CacheEntry = { value: AppSettings; loadedAt: number };

const globalForSettings = globalThis as unknown as { __appSettingsCache?: CacheEntry };
/** Short process cache so external DB updates (scripts/e2e) are visible quickly; save still invalidates immediately. */
const CACHE_TTL_MS = 1_000;

function cloneDefaults(): AppSettings {
  return structuredClone(SETTINGS_DEFAULTS) as AppSettings;
}

function invalidateSettingsCache() {
  globalForSettings.__appSettingsCache = undefined;
}

async function readAllGroupsFromDb(): Promise<AppSettings> {
  const rows = await db.select().from(settings);
  const byKey = new Map(rows.map((row) => [row.key, row.value]));
  const result = cloneDefaults();

  for (const group of settingsGroups) {
    const raw = byKey.get(group);
    if (raw === undefined) continue;
    switch (group) {
      case "general": {
        const parsed = safeParseSettingsGroup("general", raw);
        if (parsed.success) result.general = parsed.data;
        break;
      }
      case "appearance": {
        const parsed = safeParseSettingsGroup("appearance", raw);
        if (parsed.success) result.appearance = parsed.data;
        break;
      }
      case "seo": {
        const parsed = safeParseSettingsGroup("seo", raw);
        if (parsed.success) result.seo = parsed.data;
        break;
      }
      case "exam": {
        const parsed = safeParseSettingsGroup("exam", raw);
        if (parsed.success) result.exam = parsed.data;
        break;
      }
      case "accounts": {
        const parsed = safeParseSettingsGroup("accounts", raw);
        if (parsed.success) result.accounts = parsed.data;
        break;
      }
      case "content": {
        const parsed = safeParseSettingsGroup("content", raw);
        if (parsed.success) result.content = parsed.data;
        break;
      }
      case "maintenance": {
        const parsed = safeParseSettingsGroup("maintenance", raw);
        if (parsed.success) result.maintenance = parsed.data;
        break;
      }
      case "visitors": {
        const parsed = safeParseSettingsGroup("visitors", raw);
        if (parsed.success) result.visitors = parsed.data;
        break;
      }
    }
  }

  // Legacy flat keys from earlier seeds / e2e helpers win so old scripts keep working.
  if (byKey.has("registration_open") && typeof byKey.get("registration_open") === "boolean") {
    result.accounts.registrationOpen = byKey.get("registration_open") as boolean;
  }
  if (byKey.has("site_name") && typeof byKey.get("site_name") === "string") {
    const name = byKey.get("site_name") as string;
    result.general.siteName = name;
    if (!byKey.has("seo")) {
      result.seo.title = name;
    }
  }

  return appSettingsSchema.parse(result);
}

async function loadAppSettings(options?: { bypassCache?: boolean }): Promise<AppSettings> {
  const cached = globalForSettings.__appSettingsCache;
  if (!options?.bypassCache && cached && Date.now() - cached.loadedAt < CACHE_TTL_MS) {
    return cached.value;
  }
  const value = await readAllGroupsFromDb();
  globalForSettings.__appSettingsCache = { value, loadedAt: Date.now() };
  return value;
}

/** Per-request dedupe of settings reads. */
const getAppSettingsCached = cache(async () => loadAppSettings());

export async function getAppSettings(options?: { bypassCache?: boolean }): Promise<AppSettings> {
  if (options?.bypassCache) return loadAppSettings({ bypassCache: true });
  return getAppSettingsCached();
}

export async function getSettingsGroup<G extends SettingsGroup>(group: G): Promise<AppSettings[G]> {
  const all = await getAppSettings();
  return all[group];
}

export async function saveSettingsGroup<G extends SettingsGroup>(input: {
  group: G;
  value: unknown;
  actorId: string;
}): Promise<{ ok: true; value: AppSettings[G] } | { ok: false; message: string }> {
  const parsed = safeParseSettingsGroup(input.group, input.value);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Pengaturan tidak valid." };
  }

  const previous = await getSettingsGroup(input.group);
  const next = parsed.data as AppSettings[G];

  await db
    .insert(settings)
    .values({ key: input.group, value: next })
    .onDuplicateKeyUpdate({ set: { value: next } });

  // Keep legacy keys in sync for older scripts/tests.
  if (input.group === "accounts") {
    const accounts = next as AppSettings["accounts"];
    await db
      .insert(settings)
      .values({ key: "registration_open", value: accounts.registrationOpen })
      .onDuplicateKeyUpdate({ set: { value: accounts.registrationOpen } });
  }
  if (input.group === "general") {
    const general = next as AppSettings["general"];
    await db
      .insert(settings)
      .values({ key: "site_name", value: general.siteName })
      .onDuplicateKeyUpdate({ set: { value: general.siteName } });
  }

  await db.insert(auditLogs).values({
    id: randomUUID(),
    actorId: input.actorId,
    action: "settings.update",
    target: input.group,
    meta: { old: previous, new: next },
    createdAt: new Date(),
  });

  invalidateSettingsCache();
  return { ok: true, value: next };
}

export async function resetSettingsGroup<G extends SettingsGroup>(input: {
  group: G;
  actorId: string;
}): Promise<{ ok: true; value: AppSettings[G] }> {
  const defaults = parseSettingsGroup(input.group, {});
  const result = await saveSettingsGroup({
    group: input.group,
    value: defaults,
    actorId: input.actorId,
  });
  if (!result.ok) {
    invalidateSettingsCache();
    return { ok: true, value: defaults };
  }
  return { ok: true, value: result.value };
}

export async function ensureSettingsSeeded() {
  const existing = await db.select({ key: settings.key }).from(settings);
  const keys = new Set(existing.map((row) => row.key));
  const defaults = cloneDefaults();

  for (const group of settingsGroups) {
    if (!keys.has(group)) {
      await db.insert(settings).values({ key: group, value: defaults[group] });
    }
  }
  if (!keys.has("registration_open")) {
    await db.insert(settings).values({ key: "registration_open", value: defaults.accounts.registrationOpen });
  }
  if (!keys.has("site_name")) {
    await db.insert(settings).values({ key: "site_name", value: defaults.general.siteName });
  }
  invalidateSettingsCache();
}

/** Test helper */
export function __resetSettingsCacheForTests() {
  invalidateSettingsCache();
}
