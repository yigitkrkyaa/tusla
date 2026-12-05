import { z } from "zod";

export const STORAGE_VERSION = 1;
export const MAX_HISTORY = 500;
export const HISTORY_KEY = "tusla:history";
export const SETTINGS_KEY = "tusla:settings";

export const modeSchema = z.enum(["time", "words", "sentence"]);
export const languageSchema = z.enum(["tr", "en"]);
export const difficultySchema = z.enum(["easy", "normal", "hard"]);

export const charCountsSchema = z.object({
  correct: z.number().int().nonnegative(),
  incorrect: z.number().int().nonnegative(),
  missed: z.number().int().nonnegative(),
  extra: z.number().int().nonnegative(),
});

export const testResultSchema = z.object({
  id: z.string(),
  date: z.string(),
  mode: modeSchema,
  modeValue: z.number().int().nonnegative(),
  language: languageSchema,
  difficulty: difficultySchema,
  punctuation: z.boolean(),
  numbers: z.boolean(),
  wpm: z.number().nonnegative(),
  raw: z.number().nonnegative(),
  accuracy: z.number().min(0).max(100),
  consistency: z.number().min(0).max(100),
  cpm: z.number().nonnegative(),
  durationMs: z.number().nonnegative(),
  chars: charCountsSchema,
  suspicious: z.boolean(),
  errorsByChar: z.record(z.string(), z.number().nonnegative()).default({}),
});

export type TestResult = z.infer<typeof testResultSchema>;
export type TestMode = z.infer<typeof modeSchema>;

export const historySchema = z.object({
  version: z.literal(STORAGE_VERSION),
  results: z.array(testResultSchema),
});

export type History = z.infer<typeof historySchema>;

export const emptyHistory = (): History => ({ version: STORAGE_VERSION, results: [] });

export const settingsSchema = z.object({
  version: z.literal(STORAGE_VERSION),
  theme: z.enum(["dark", "light", "sepia", "contrast"]).default("dark"),
  fontSize: z.enum(["small", "medium", "large"]).default("medium"),
  sound: z.boolean().default(false),
  keyboardLayout: z.enum(["q", "f"]).default("q"),
  mode: modeSchema.default("time"),
  time: z.number().int().default(30),
  words: z.number().int().default(25),
  language: languageSchema.default("tr"),
  difficulty: difficultySchema.default("normal"),
  punctuation: z.boolean().default(false),
  numbers: z.boolean().default(false),
});

export type Settings = z.infer<typeof settingsSchema>;

export const defaultSettings = (): Settings => settingsSchema.parse({ version: STORAGE_VERSION });

function safeJson(raw: string | null): unknown {
  if (!raw) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

/** Upgrades older stored shapes to the current version. v0 = a bare array of results. */
export function migrateHistory(data: unknown): unknown {
  if (Array.isArray(data)) return { version: STORAGE_VERSION, results: data };
  if (data && typeof data === "object" && !("version" in data) && "results" in data) {
    return { ...(data as object), version: STORAGE_VERSION };
  }
  return data;
}

/** Keeps every valid result; drops invalid ones instead of failing the whole history. */
export function parseHistory(raw: string | null): History {
  const data = migrateHistory(safeJson(raw));
  const full = historySchema.safeParse(data);
  if (full.success) return { ...full.data, results: full.data.results.slice(-MAX_HISTORY) };
  if (data && typeof data === "object" && Array.isArray((data as { results?: unknown }).results)) {
    const results = (data as { results: unknown[] }).results
      .map((r) => testResultSchema.safeParse(r))
      .filter((r) => r.success)
      .map((r) => r.data);
    return { version: STORAGE_VERSION, results: results.slice(-MAX_HISTORY) };
  }
  return emptyHistory();
}

export function parseSettings(raw: string | null): Settings {
  const data = safeJson(raw);
  const base = data && typeof data === "object" ? { ...(data as object), version: STORAGE_VERSION } : undefined;
  const parsed = settingsSchema.safeParse(base ?? { version: STORAGE_VERSION });
  if (parsed.success) return parsed.data;
  // Fall back field by field so one bad value does not reset everything.
  const defaults = defaultSettings();
  const merged: Record<string, unknown> = { ...defaults };
  for (const key of Object.keys(defaults) as (keyof Settings)[]) {
    const candidate = { ...defaults, [key]: (base as Record<string, unknown>)[key] };
    if (settingsSchema.safeParse(candidate).success) merged[key] = candidate[key];
  }
  return settingsSchema.parse(merged);
}

export function addResult(history: History, result: TestResult): History {
  const results = [...history.results, result];
  return { ...history, results: results.slice(Math.max(0, results.length - MAX_HISTORY)) };
}

export function bestKey(r: Pick<TestResult, "mode" | "modeValue" | "language">): string {
  return `${r.mode}:${r.modeValue}:${r.language}`;
}

export function personalBests(history: History): Map<string, TestResult> {
  const map = new Map<string, TestResult>();
  for (const r of history.results) {
    if (r.suspicious) continue;
    const key = bestKey(r);
    const current = map.get(key);
    if (!current || r.wpm > current.wpm) map.set(key, r);
  }
  return map;
}

export function isPersonalBest(history: History, result: TestResult): boolean {
  if (result.suspicious || result.wpm <= 0) return false;
  const best = personalBests(history).get(bestKey(result));
  return !best || result.wpm > best.wpm;
}

export function serializeHistory(history: History): string {
  return JSON.stringify(history);
}

export function importHistory(raw: string): History | null {
  const data = migrateHistory(safeJson(raw));
  const parsed = historySchema.safeParse(data);
  if (!parsed.success) return null;
  return { ...parsed.data, results: parsed.data.results.slice(-MAX_HISTORY) };
}

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function loadHistory(): History {
  return parseHistory(storage()?.getItem(HISTORY_KEY) ?? null);
}

export function saveHistory(history: History): void {
  try {
    storage()?.setItem(HISTORY_KEY, serializeHistory(history));
  } catch {
    // quota exceeded or storage disabled
  }
}

export function clearHistory(): void {
  try {
    storage()?.removeItem(HISTORY_KEY);
  } catch {
    // ignore
  }
}

export function loadSettings(): Settings {
  return parseSettings(storage()?.getItem(SETTINGS_KEY) ?? null);
}

export function saveSettings(settings: Settings): void {
  try {
    storage()?.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}
