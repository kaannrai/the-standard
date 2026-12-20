import { weekdayOf, type DateKey } from './date';
import { PERIODS, type AppData, type DayRecord, type Period, type RitualEntry, type Routine } from '../state/schema';

/**
 * Ritual scheduling.
 *
 * Rules:
 * - A day's ritual list is a snapshot taken from the definitions that applied that day.
 * - Only *today* is kept in step with definition changes; past days are frozen,
 *   so edits, archiving and deletion never rewrite history.
 * - Days the app was never opened have no record — they are unknown, not failures.
 */

export function isScheduledOn(routine: Routine, date: DateKey): boolean {
  return !routine.archived && routine.weekdays.includes(weekdayOf(date));
}

const periodRank = (p: Period | null) => (p === null ? PERIODS.length : PERIODS.indexOf(p));

export function compareRituals(a: { period: Period | null; order: number }, b: { period: Period | null; order: number }) {
  return periodRank(a.period) - periodRank(b.period) || a.order - b.order;
}

function snapshot(routine: Routine, completedAt: string | null = null): RitualEntry {
  return {
    routineId: routine.id,
    title: routine.title,
    period: routine.period,
    order: routine.order,
    completedAt,
  };
}

export function createDay(date: DateKey, routines: Routine[]): DayRecord {
  return {
    date,
    rituals: routines.filter((r) => isScheduledOn(r, date)).map((r) => snapshot(r)).sort(compareRituals),
    intention: { mind: '', focus: '', room: '', who: '', attention: '', reflectionId: '', reflection: '' },
  };
}

/**
 * Bring today's snapshot in line with current definitions.
 * Completed entries are always kept (they happened); open entries that no longer apply are removed.
 */
export function reconcileDay(day: DayRecord, routines: Routine[]): DayRecord {
  const byId = new Map(routines.map((r) => [r.id, r]));
  const existing = new Map(day.rituals.map((e) => [e.routineId, e]));
  const next: RitualEntry[] = [];

  for (const routine of routines) {
    if (!isScheduledOn(routine, day.date)) continue;
    next.push(snapshot(routine, existing.get(routine.id)?.completedAt ?? null));
  }
  for (const entry of day.rituals) {
    const routine = byId.get(entry.routineId);
    const stillApplies = routine ? isScheduledOn(routine, day.date) : false;
    if (!stillApplies && entry.completedAt) next.push(entry);
  }
  return { ...day, rituals: next.sort(compareRituals) };
}

/** Ensure a record exists for `date` and that it reflects current definitions. */
export function ensureToday(data: AppData, date: DateKey): AppData {
  const current = data.days[date];
  const day = current ? reconcileDay(current, data.routines) : createDay(date, data.routines);
  if (current && sameDay(current, day)) return data;
  return { ...data, days: { ...data.days, [date]: day } };
}

function sameDay(a: DayRecord, b: DayRecord): boolean {
  if (a.rituals.length !== b.rituals.length) return false;
  return a.rituals.every((x, i) => {
    const y = b.rituals[i];
    return (
      x.routineId === y.routineId &&
      x.title === y.title &&
      x.period === y.period &&
      x.order === y.order &&
      x.completedAt === y.completedAt
    );
  });
}

export function sortRoutines(routines: Routine[]): Routine[] {
  return [...routines].sort(compareRituals);
}
