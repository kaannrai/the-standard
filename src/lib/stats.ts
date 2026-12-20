import { addDays, eachDay, type DateKey } from './date';
import type { AppData, DayRecord } from '../state/schema';

/**
 * Observational metrics only. Every figure is computed from what was recorded on that day,
 * never from today's definitions. Future days and days without a record are excluded.
 */

export interface Tally {
  done: number;
  total: number;
}

export function dayTally(day: DayRecord | undefined): Tally {
  if (!day) return { done: 0, total: 0 };
  return { done: day.rituals.filter((r) => r.completedAt).length, total: day.rituals.length };
}

export type DayState =
  | { kind: 'future' }
  | { kind: 'unrecorded' } // app not opened that day
  | { kind: 'rest' } // recorded, nothing was scheduled
  | { kind: 'recorded'; done: number; total: number; ratio: number };

export function dayState(data: AppData, date: DateKey, today: DateKey): DayState {
  if (date > today) return { kind: 'future' };
  const day = data.days[date];
  if (!day) return { kind: 'unrecorded' };
  const { done, total } = dayTally(day);
  if (total === 0) return { kind: 'rest' };
  return { kind: 'recorded', done, total, ratio: done / total };
}

export interface Consistency extends Tally {
  /** null when nothing was scheduled in the range — "no data", not 0 %. */
  ratio: number | null;
  daysObserved: number;
}

export function consistency(data: AppData, from: DateKey, to: DateKey, today: DateKey): Consistency {
  const end = to > today ? today : to;
  let done = 0;
  let total = 0;
  let daysObserved = 0;
  if (from <= end) {
    for (const date of eachDay(from, end)) {
      const t = dayTally(data.days[date]);
      if (t.total === 0) continue;
      done += t.done;
      total += t.total;
      daysObserved++;
    }
  }
  return { done, total, daysObserved, ratio: total ? done / total : null };
}

export interface RoutineHistoryCell {
  date: DateKey;
  state: 'done' | 'open' | 'none';
}

export interface RoutineHistory {
  routineId: string;
  title: string;
  archived: boolean;
  deleted: boolean;
  done: number;
  scheduled: number;
  cells: RoutineHistoryCell[];
}

/**
 * Per-ritual history over the last `span` days ending today, built from daily snapshots.
 * Includes archived and deleted rituals that appear in the window.
 */
export function routineHistories(data: AppData, today: DateKey, span = 28): RoutineHistory[] {
  const from = addDays(today, -(span - 1));
  const dates = eachDay(from, today);
  const known = new Map(data.routines.map((r) => [r.id, r]));
  const titles = new Map<string, string>();
  const firstSeen = new Map<string, number>();

  dates.forEach((date, i) => {
    for (const e of data.days[date]?.rituals ?? []) {
      titles.set(e.routineId, e.title); // latest snapshot title wins
      if (!firstSeen.has(e.routineId)) firstSeen.set(e.routineId, i);
    }
  });
  // Active rituals with no history yet are still listed, so the page reflects the current set.
  for (const r of data.routines) if (!r.archived && !titles.has(r.id)) titles.set(r.id, r.title);

  const order = (id: string) => {
    const r = known.get(id);
    return r ? (r.archived ? 1 : 0) * 1e6 + r.order : 2e6 + (firstSeen.get(id) ?? 0);
  };

  return [...titles.keys()]
    .sort((a, b) => order(a) - order(b))
    .map((id) => {
      const routine = known.get(id);
      let done = 0;
      let scheduled = 0;
      const cells = dates.map((date): RoutineHistoryCell => {
        const entry = data.days[date]?.rituals.find((e) => e.routineId === id);
        if (!entry) return { date, state: 'none' };
        scheduled++;
        if (entry.completedAt) {
          done++;
          return { date, state: 'done' };
        }
        return { date, state: 'open' };
      });
      return {
        routineId: id,
        title: routine?.title ?? titles.get(id) ?? '',
        archived: routine?.archived ?? false,
        deleted: !routine,
        done,
        scheduled,
        cells,
      };
    });
}
