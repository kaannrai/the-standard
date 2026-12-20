import { isDateKey, type Weekday } from '../lib/date';
import {
  APP_ID,
  DEFAULT_PREFERENCES,
  PERIODS,
  SCHEMA_VERSION,
  type AppData,
  type Challenge,
  type GoalEntry,
  type DayRecord,
  type Period,
  type Preferences,
  type RitualEntry,
  type Routine,
  type Task,
} from './schema';

/**
 * Strict-but-forgiving validation for stored data and imported backups.
 * Structural problems reject the whole document; individual malformed items are dropped.
 */

export type ValidationResult = { ok: true; data: AppData; dropped: number } | { ok: false; reason: ValidationError };
export type ValidationError = 'not-json' | 'not-the-standard' | 'newer-version' | 'malformed';

const MAX_TEXT = 500;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Morning answers may run a little longer: the first question is for emptying the mind. */
export const MAX_ANSWER = 500;
const str = (v: unknown, max = MAX_TEXT): string | null => (typeof v === 'string' ? v.slice(0, max) : null);
const isoOrNull = (v: unknown): string | null => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : null);
const period = (v: unknown): Period | null => (PERIODS.includes(v as Period) ? (v as Period) : null);

function weekdays(v: unknown): Weekday[] | null {
  if (!Array.isArray(v)) return null;
  const set = new Set<number>();
  for (const d of v) if (Number.isInteger(d) && d >= 0 && d <= 6) set.add(d);
  return set.size ? ([...set].sort() as Weekday[]) : null;
}

function routine(v: unknown): Routine | null {
  if (!isObj(v)) return null;
  const id = str(v.id, 100);
  const title = str(v.title)?.trim();
  const days = weekdays(v.weekdays);
  const createdAt = isoOrNull(v.createdAt);
  if (!id || !title || !days || !createdAt) return null;
  return {
    id,
    title,
    weekdays: days,
    period: period(v.period),
    order: typeof v.order === 'number' && Number.isFinite(v.order) ? v.order : 0,
    archived: v.archived === true,
    createdAt,
    updatedAt: isoOrNull(v.updatedAt) ?? createdAt,
  };
}

function ritualEntry(v: unknown): RitualEntry | null {
  if (!isObj(v)) return null;
  const routineId = str(v.routineId, 100);
  const title = str(v.title);
  if (!routineId || title === null) return null;
  return {
    routineId,
    title,
    period: period(v.period),
    order: typeof v.order === 'number' && Number.isFinite(v.order) ? v.order : 0,
    completedAt: isoOrNull(v.completedAt),
  };
}

function dayRecord(key: string, v: unknown): DayRecord | null {
  if (!isDateKey(key) || !isObj(v)) return null;
  const rituals = Array.isArray(v.rituals) ? v.rituals.map(ritualEntry).filter((r): r is RitualEntry => !!r) : [];
  const i = isObj(v.intention) ? v.intention : {};
  return {
    date: key,
    rituals,
    intention: {
      mind: str(i.mind, MAX_ANSWER) ?? '',
      focus: str(i.focus, MAX_ANSWER) ?? '',
      room: str(i.room, MAX_ANSWER) ?? '',
      who: str(i.who) ?? '',
      attention: str(i.attention) ?? '',
      reflectionId: str(i.reflectionId, 40) ?? '',
      reflection: str(i.reflection) ?? '',
    },
  };
}

function task(v: unknown): Task | null {
  if (!isObj(v)) return null;
  const id = str(v.id, 100);
  const title = str(v.title)?.trim();
  const createdAt = isoOrNull(v.createdAt);
  if (!id || !title || !isDateKey(v.date) || !createdAt) return null;
  return { id, title, date: v.date, completedAt: isoOrNull(v.completedAt), createdAt };
}

const MAX_CHALLENGE_DAYS = 366;

export const MAX_GOAL_TARGET = 1_000_000;
const isPosInt = (v: unknown, max: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= max;

function goalEntry(v: unknown): GoalEntry | null {
  if (!isObj(v)) return null;
  const id = str(v.id, 100);
  const at = isoOrNull(v.at);
  if (!id || !at || !isDateKey(v.date) || !isPosInt(v.amount, MAX_GOAL_TARGET)) return null;
  return { id, date: v.date, amount: v.amount, at };
}

function challenge(v: unknown): Challenge | null {
  if (!isObj(v)) return null;
  const id = str(v.id, 100);
  const title = str(v.title)?.trim();
  const createdAt = isoOrNull(v.createdAt);
  if (!id || !title || !createdAt || !isDateKey(v.startDate)) return null;
  const note = str(v.note, 120)?.trim() ?? '';

  if (v.kind === 'goal') {
    if (!isDateKey(v.deadline) || v.deadline < v.startDate) return null;
    const target = v.target === null || v.target === undefined ? null : isPosInt(v.target, MAX_GOAL_TARGET) ? v.target : undefined;
    if (target === undefined) return null;
    const log = Array.isArray(v.log) ? v.log.map(goalEntry).filter((e): e is GoalEntry => !!e) : [];
    return {
      id,
      kind: 'goal',
      title,
      note,
      startDate: v.startDate,
      createdAt,
      deadline: v.deadline,
      target,
      unit: str(v.unit, 24)?.trim() ?? '',
      log,
      achievedAt: isoOrNull(v.achievedAt),
    };
  }

  const days = typeof v.days === 'number' && Number.isInteger(v.days) ? v.days : 0;
  if (days < 1 || days > MAX_CHALLENGE_DAYS) return null;
  const completions: Record<string, string> = {};
  if (isObj(v.completions)) {
    for (const [date, at] of Object.entries(v.completions)) {
      const iso = isoOrNull(at);
      if (isDateKey(date) && iso) completions[date] = iso;
    }
  }
  return { id, kind: 'daily', title, note, startDate: v.startDate, days, completions, createdAt };
}

function preferences(v: unknown): Preferences {
  const p = isObj(v) ? v : {};
  return {
    displayName: str(p.displayName, 40) ?? DEFAULT_PREFERENCES.displayName,
    language: p.language === 'tr' ? 'tr' : 'en',
    welcomeAnimation: typeof p.welcomeAnimation === 'boolean' ? p.welcomeAnimation : DEFAULT_PREFERENCES.welcomeAnimation,
    reduceMotion: typeof p.reduceMotion === 'boolean' ? p.reduceMotion : DEFAULT_PREFERENCES.reduceMotion,
    theme: p.theme === 'burgundy' ? 'burgundy' : 'obsidian',
  };
}

/** Upgrade older documents to the current schema. Only v1 exists today. */
function migrate(doc: Record<string, unknown>): Record<string, unknown> {
  return doc;
}

export function validateData(input: unknown): ValidationResult {
  let raw = input;
  if (typeof raw === 'string') {
    try {
      raw = JSON.parse(raw);
    } catch {
      return { ok: false, reason: 'not-json' };
    }
  }
  if (!isObj(raw) || raw.app !== APP_ID) return { ok: false, reason: 'not-the-standard' };
  if (typeof raw.schema !== 'number') return { ok: false, reason: 'malformed' };
  if (raw.schema > SCHEMA_VERSION) return { ok: false, reason: 'newer-version' };

  const doc = migrate(raw);
  if (!Array.isArray(doc.routines) || !isObj(doc.days) || !Array.isArray(doc.tasks)) {
    return { ok: false, reason: 'malformed' };
  }

  let dropped = 0;
  const routines: Routine[] = [];
  const seen = new Set<string>();
  for (const r of doc.routines) {
    const ok = routine(r);
    if (ok && !seen.has(ok.id)) {
      seen.add(ok.id);
      routines.push(ok);
    } else dropped++;
  }

  const days: Record<string, DayRecord> = {};
  for (const [key, value] of Object.entries(doc.days)) {
    const ok = dayRecord(key, value);
    if (ok) days[key] = ok;
    else dropped++;
  }

  const tasks: Task[] = [];
  for (const t of doc.tasks) {
    const ok = task(t);
    if (ok) tasks.push(ok);
    else dropped++;
  }

  // Added after the first release: documents without it are still valid.
  const challenges: Challenge[] = [];
  for (const c of Array.isArray(doc.challenges) ? doc.challenges : []) {
    const ok = challenge(c);
    if (ok) challenges.push(ok);
    else dropped++;
  }

  const meta = isObj(doc.meta) ? doc.meta : {};
  return {
    ok: true,
    dropped,
    data: {
      app: APP_ID,
      schema: SCHEMA_VERSION,
      preferences: preferences(doc.preferences),
      routines,
      days,
      tasks,
      challenges,
      meta: {
        createdAt: isoOrNull(meta.createdAt) ?? new Date().toISOString(),
        lastWelcomeOn: isDateKey(meta.lastWelcomeOn) ? meta.lastWelcomeOn : null,
        // Data from before the name question existed was already set up: never ask again.
        namePrompted: typeof meta.namePrompted === 'boolean' ? meta.namePrompted : true,
      },
    },
  };
}
