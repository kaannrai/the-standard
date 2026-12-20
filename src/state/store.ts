import { useSyncExternalStore } from 'react';
import { todayKey, type DateKey, type Weekday } from '../lib/date';
import { ensureToday } from '../lib/rituals';
import { newId, type AppData, type Challenge, type MorningQuestion, type Period, type Preferences, type Routine } from './schema';
import { loadData, saveData, type LoadNotice } from './storage';

/**
 * Single in-memory store, persisted after every change.
 * Components read through useStore(selector) and change data only through `actions`.
 */

interface State {
  data: AppData;
  today: DateKey;
  loadNotice: LoadNotice;
  saveFailed: boolean;
}

/** Editable fields of a challenge, by kind. */
export type ChallengeInput =
  | { kind: 'daily'; title: string; note: string; startDate: DateKey; days: number }
  | { kind: 'goal'; title: string; note: string; startDate: DateKey; deadline: DateKey; target: number | null; unit: string };

let state: State;
const listeners = new Set<() => void>();

function init(): State {
  const { data, notice } = loadData();
  const today = todayKey();
  return { data: ensureToday(data, today), today, loadNotice: notice, saveFailed: notice === 'storage-unavailable' };
}

function getState(): State {
  if (!state) {
    state = init();
    saveData(state.data);
  }
  return state;
}

function emit() {
  for (const l of listeners) l();
}

function commit(nextData: AppData) {
  const s = getState();
  if (nextData === s.data) return;
  const ok = saveData(nextData);
  state = { ...s, data: nextData, saveFailed: !ok };
  emit();
}

/** Apply a change, then keep today's snapshot aligned with the ritual definitions. */
function update(fn: (data: AppData) => AppData) {
  const s = getState();
  commit(ensureToday(fn(s.data), s.today));
}

export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => selector(getState()),
  );
}

export const getSnapshot = () => getState();

const now = () => new Date().toISOString();

function nextOrder(routines: Routine[]): number {
  return routines.reduce((max, r) => Math.max(max, r.order), 0) + 1;
}

export const actions = {
  /** Called when the local date changes while the app is open or resumes. */
  setToday(date: DateKey) {
    const s = getState();
    if (s.today === date && s.data.days[date]) return;
    state = { ...s, today: date };
    commit(ensureToday(s.data, date));
    emit();
  },

  dismissLoadNotice() {
    state = { ...getState(), loadNotice: null };
    emit();
  },

  setPreferences(patch: Partial<Preferences>) {
    update((d) => ({ ...d, preferences: { ...d.preferences, ...patch } }));
  },

  /** First opening: keep the chosen name (may be empty) and never ask again on this device. */
  completeNamePrompt(name: string) {
    update((d) => ({
      ...d,
      preferences: { ...d.preferences, displayName: name.trim().slice(0, 40) },
      meta: { ...d.meta, namePrompted: true },
    }));
  },

  /* ---------------- Rituals: daily completion ---------------- */

  toggleRitual(date: DateKey, routineId: string) {
    update((d) => {
      const day = d.days[date];
      if (!day) return d;
      const rituals = day.rituals.map((e) =>
        e.routineId === routineId ? { ...e, completedAt: e.completedAt ? null : now() } : e,
      );
      return { ...d, days: { ...d.days, [date]: { ...day, rituals } } };
    });
  },

  setIntention(date: DateKey, field: MorningQuestion, value: string) {
    update((d) => {
      const day = d.days[date];
      if (!day || day.intention[field] === value) return d;
      return { ...d, days: { ...d.days, [date]: { ...day, intention: { ...day.intention, [field]: value } } } };
    });
  },

  /* ---------------- Rituals: definitions ---------------- */

  createRoutine(input: { title: string; weekdays: Weekday[]; period: Period | null }) {
    update((d) => {
      const t = now();
      const routine: Routine = {
        id: newId(),
        title: input.title.trim(),
        weekdays: [...input.weekdays].sort(),
        period: input.period,
        order: nextOrder(d.routines),
        archived: false,
        createdAt: t,
        updatedAt: t,
      };
      return { ...d, routines: [...d.routines, routine] };
    });
  },

  updateRoutine(id: string, patch: Partial<Pick<Routine, 'title' | 'weekdays' | 'period'>>) {
    update((d) => ({
      ...d,
      routines: d.routines.map((r) =>
        r.id === id
          ? {
              ...r,
              ...patch,
              title: (patch.title ?? r.title).trim(),
              weekdays: patch.weekdays ? [...patch.weekdays].sort() : r.weekdays,
              updatedAt: now(),
            }
          : r,
      ),
    }));
  },

  setArchived(id: string, archived: boolean) {
    update((d) => ({
      ...d,
      routines: d.routines.map((r) =>
        r.id === id ? { ...r, archived, order: archived ? r.order : nextOrder(d.routines), updatedAt: now() } : r,
      ),
    }));
  },

  /** Removes the definition only. Past daily snapshots keep their records. */
  deleteRoutine(id: string) {
    update((d) => ({ ...d, routines: d.routines.filter((r) => r.id !== id) }));
  },

  /** Reassign order for the given ids, keeping their relative positions as passed. */
  reorderRoutines(orderedIds: string[]) {
    update((d) => {
      const slots = orderedIds
        .map((id) => d.routines.find((r) => r.id === id)?.order)
        .filter((o): o is number => o !== undefined)
        .sort((a, b) => a - b);
      const nextOrderById = new Map(orderedIds.map((id, i) => [id, slots[i]]));
      let changed = false;
      const routines = d.routines.map((r) => {
        const o = nextOrderById.get(r.id);
        if (o === undefined || o === r.order) return r;
        changed = true;
        return { ...r, order: o };
      });
      return changed ? { ...d, routines } : d;
    });
  },

  /* ---------------- Challenges ---------------- */

  createChallenge(input: ChallengeInput) {
    update((d) => {
      const base = { id: newId(), title: input.title.trim(), note: input.note.trim(), startDate: input.startDate, createdAt: now() };
      const c: Challenge =
        input.kind === 'daily'
          ? { ...base, kind: 'daily', days: input.days, completions: {} }
          : { ...base, kind: 'goal', deadline: input.deadline, target: input.target, unit: input.unit.trim(), log: [], achievedAt: null };
      return { ...d, challenges: [...d.challenges, c] };
    });
  },

  /** Edit definition fields; the kind and any recorded progress are kept. */
  updateChallenge(id: string, input: ChallengeInput) {
    update((d) => ({
      ...d,
      challenges: d.challenges.map((c): Challenge => {
        if (c.id !== id || c.kind !== input.kind) return c;
        const base = { title: input.title.trim(), note: input.note.trim(), startDate: input.startDate };
        if (c.kind === 'daily' && input.kind === 'daily') return { ...c, ...base, days: input.days };
        if (c.kind === 'goal' && input.kind === 'goal')
          return { ...c, ...base, deadline: input.deadline, target: input.target, unit: input.unit.trim() };
        return c;
      }),
    }));
  },

  deleteChallenge(id: string) {
    update((d) => ({ ...d, challenges: d.challenges.filter((c) => c.id !== id) }));
  },

  /** Daily challenge: one tap marks or unmarks a day. Days ahead cannot be marked. */
  toggleChallengeDay(id: string, date: DateKey) {
    const today = getState().today;
    if (date > today) return;
    update((d) => ({
      ...d,
      challenges: d.challenges.map((c) => {
        if (c.id !== id || c.kind !== 'daily') return c;
        const completions = { ...c.completions };
        if (completions[date]) delete completions[date];
        else completions[date] = now();
        return { ...c, completions };
      }),
    }));
  },

  /** Goal with a target: record progress for today (default +1). */
  addGoalProgress(id: string, amount = 1) {
    if (!Number.isInteger(amount) || amount < 1) return;
    const today = getState().today;
    update((d) => ({
      ...d,
      challenges: d.challenges.map((c) =>
        c.id === id && c.kind === 'goal' ? { ...c, log: [...c.log, { id: newId(), date: today, amount, at: now() }] } : c,
      ),
    }));
  },

  /** Correct a mistaken step. */
  removeGoalEntry(id: string, entryId: string) {
    update((d) => ({
      ...d,
      challenges: d.challenges.map((c) => (c.id === id && c.kind === 'goal' ? { ...c, log: c.log.filter((e) => e.id !== entryId) } : c)),
    }));
  },

  /** Goal without a target: one tap marks it achieved (or undoes that). */
  toggleGoalAchieved(id: string) {
    update((d) => ({
      ...d,
      challenges: d.challenges.map((c) => (c.id === id && c.kind === 'goal' ? { ...c, achievedAt: c.achievedAt ? null : now() } : c)),
    }));
  },

  /* ---------------- Backup ---------------- */

  replaceAll(data: AppData) {
    commit(ensureToday(data, getState().today));
  },
};

/** Test hook: reset the module state from storage. */
export function __resetStoreForTests() {
  state = undefined as unknown as State;
}
