import { describe, expect, it } from 'vitest';
import { PERSPECTIVES, perspectiveFor, reflectionText } from '../content';
import { createEmptyData, type AppData, type Routine } from '../state/schema';
import { validateData } from '../state/validate';
import { addDays, dayPartOf, fromDateKey, startOfWeek, toDateKey, weekdayOf } from './date';
import { achievedOn, challengeCells, challengeStatus, dayNumber, daysLeft, doneCount, endDate, goalProgress, isAchieved } from './challenges';
import { createDay, ensureToday } from './rituals';
import { consistency, dayState, routineHistories } from './stats';

const routine = (id: string, patch: Partial<Routine> = {}): Routine => ({
  id,
  title: id,
  weekdays: [0, 1, 2, 3, 4, 5, 6],
  period: null,
  order: 1,
  archived: false,
  createdAt: '2026-01-01T08:00:00.000Z',
  updatedAt: '2026-01-01T08:00:00.000Z',
  ...patch,
});

const complete = (data: AppData, date: string, id: string): AppData => ({
  ...data,
  days: {
    ...data.days,
    [date]: {
      ...data.days[date],
      rituals: data.days[date].rituals.map((e) => (e.routineId === id ? { ...e, completedAt: '2026-01-01T09:00:00.000Z' } : e)),
    },
  },
});

describe('local dates', () => {
  it('round-trips without UTC shifts', () => {
    expect(toDateKey(fromDateKey('2026-03-29'))).toBe('2026-03-29');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('uses local weekdays with Monday-first weeks', () => {
    expect(weekdayOf('2026-12-20')).toBe(0); // Sunday
    expect(startOfWeek('2026-12-20')).toBe('2026-12-14');
    expect(startOfWeek('2026-12-14')).toBe('2026-12-14');
  });
  it('maps greeting windows', () => {
    const at = (h: number, m = 0) => dayPartOf(new Date(2026, 0, 1, h, m));
    expect(at(4, 59)).toBe('night');
    expect(at(5)).toBe('morning');
    expect(at(11, 59)).toBe('morning');
    expect(at(12)).toBe('afternoon');
    expect(at(18)).toBe('evening');
    expect(at(21, 59)).toBe('evening');
    expect(at(22)).toBe('night');
  });
});

describe('daily content', () => {
  it('has at least 100 perspectives, all bilingual', () => {
    expect(PERSPECTIVES.length).toBeGreaterThanOrEqual(100);
    for (const p of PERSPECTIVES) expect(p.en && p.tr).toBeTruthy();
    expect(new Set(PERSPECTIVES.map((p) => p.en)).size).toBe(PERSPECTIVES.length);
  });
  it('is stable for a date and varies across days', () => {
    expect(perspectiveFor('2026-12-20', 'en')).toBe(perspectiveFor('2026-12-20', 'en'));
    const week = Array.from({ length: 30 }, (_, i) => perspectiveFor(addDays('2026-12-01', i), 'en'));
    expect(new Set(week).size).toBe(30);
    // Questions from the earlier rotating set still resolve, so past answers keep their question.
    expect(reflectionText('q01', 'tr')).toBeTruthy();
  });
});

describe('ritual scheduling and history', () => {
  it('builds today from the schedule and only for matching weekdays', () => {
    let data = createEmptyData();
    data.routines = [routine('read'), routine('run', { weekdays: [1] })];
    data = ensureToday(data, '2026-12-20'); // Sunday
    expect(data.days['2026-12-20'].rituals.map((r) => r.routineId)).toEqual(['read']);
  });

  it('keeps past days frozen when a ritual is edited, archived or deleted', () => {
    let data = createEmptyData();
    data.routines = [routine('read'), routine('walk', { order: 2 })];
    data = ensureToday(data, '2026-12-19');
    data = complete(data, '2026-12-19', 'read');

    // Next day: rename, archive and delete.
    data = {
      ...data,
      routines: [{ ...data.routines[0], title: 'Read 30 pages' }],
    };
    data = ensureToday(data, '2026-12-20');

    const past = data.days['2026-12-19'];
    expect(past.rituals.map((r) => r.title)).toEqual(['read', 'walk']);
    expect(dayState(data, '2026-12-19', '2026-12-20')).toMatchObject({ kind: 'recorded', done: 1, total: 2 });
    expect(data.days['2026-12-20'].rituals.map((r) => r.title)).toEqual(['Read 30 pages']);
  });

  it('reconciles today when definitions change, keeping completions', () => {
    let data = createEmptyData();
    data.routines = [routine('read')];
    data = ensureToday(data, '2026-12-20');
    data = complete(data, '2026-12-20', 'read');
    data = ensureToday({ ...data, routines: [...data.routines, routine('stretch', { order: 2 })] }, '2026-12-20');
    expect(data.days['2026-12-20'].rituals).toHaveLength(2);
    expect(data.days['2026-12-20'].rituals[0].completedAt).not.toBeNull();

    // Deleting an open ritual removes it from today; a completed one stays recorded.
    data = ensureToday({ ...data, routines: [] }, '2026-12-20');
    expect(data.days['2026-12-20'].rituals.map((r) => r.routineId)).toEqual(['read']);
  });

  it('creates a new day at local midnight without touching the previous one', () => {
    let data = createEmptyData();
    data.routines = [routine('read')];
    data = ensureToday(data, '2026-12-20');
    data = complete(data, '2026-12-20', 'read');
    const before = data.days['2026-12-20'];
    data = ensureToday(data, '2026-12-21');
    expect(data.days['2026-12-20']).toBe(before);
    expect(data.days['2026-12-21'].rituals[0].completedAt).toBeNull();
  });

  it('treats future and unrecorded days as unknown, not failures', () => {
    let data = createEmptyData();
    data.routines = [routine('read')];
    data = ensureToday(data, '2026-12-18');
    data = ensureToday(data, '2026-12-20');
    data = complete(data, '2026-12-20', 'read');
    expect(dayState(data, '2026-12-19', '2026-12-20').kind).toBe('unrecorded');
    expect(dayState(data, '2026-12-21', '2026-12-20').kind).toBe('future');
    const c = consistency(data, '2026-12-14', '2026-12-20', '2026-12-20');
    expect(c).toMatchObject({ done: 1, total: 2, daysObserved: 2 });
    expect(consistency(createEmptyData(), '2026-12-14', '2026-12-20', '2026-12-20').ratio).toBeNull();
  });

  it('lists deleted rituals in history from their snapshots', () => {
    let data = createEmptyData();
    data.routines = [routine('read')];
    data = ensureToday(data, '2026-12-19');
    data = complete(data, '2026-12-19', 'read');
    data = ensureToday({ ...data, routines: [] }, '2026-12-20');
    const h = routineHistories(data, '2026-12-20', 7);
    expect(h).toHaveLength(1);
    expect(h[0]).toMatchObject({ routineId: 'read', deleted: true, done: 1, scheduled: 1 });
  });
});

describe('backup validation', () => {
  it('accepts a valid document and rejects foreign or newer ones', () => {
    const data = ensureToday({ ...createEmptyData(), routines: [routine('read')] }, '2026-12-20');
    const ok = validateData(JSON.stringify(data));
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.data).toEqual(data);

    expect(validateData('{not json')).toEqual({ ok: false, reason: 'not-json' });
    expect(validateData(JSON.stringify({ hello: 'world' }))).toEqual({ ok: false, reason: 'not-the-standard' });
    expect(validateData(JSON.stringify({ ...data, schema: 99 }))).toEqual({ ok: false, reason: 'newer-version' });
    expect(validateData(JSON.stringify({ ...data, routines: 'x' }))).toEqual({ ok: false, reason: 'malformed' });
  });

  it('drops malformed items but keeps the rest', () => {
    const data = createEmptyData();
    const doc = {
      ...data,
      routines: [routine('a'), { id: 'b' }],
      days: { 'not-a-date': {}, '2026-12-20': { rituals: [], intention: {} } },
      tasks: [{ id: 't', title: 'Call', date: '2026-12-20', completedAt: null, createdAt: '2026-12-20T08:00:00.000Z' }, { id: 'u' }],
    };
    const res = validateData(doc);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.dropped).toBe(3);
      expect(res.data.routines).toHaveLength(1);
      expect(Object.keys(res.data.days)).toEqual(['2026-12-20']);
      expect(res.data.tasks).toHaveLength(1);
    }
  });

  it('asks for a name only on a fresh device, never for data saved before the question existed', () => {
    const fresh = createEmptyData();
    expect(fresh.meta.namePrompted).toBe(false);
    expect(fresh.preferences.displayName).toBe('');

    const { namePrompted: _, ...legacyMeta } = fresh.meta;
    const legacy = { ...fresh, preferences: { ...fresh.preferences, displayName: 'Kaan' }, meta: legacyMeta };
    const res = validateData(JSON.stringify(legacy));
    expect(res.ok && res.data.meta.namePrompted).toBe(true);
    expect(res.ok && res.data.preferences.displayName).toBe('Kaan');
  });
});

describe('challenges', () => {
  const nineDays = {
    id: 'read',
    kind: 'daily' as const,
    title: 'Read',
    note: '100–200 pages',
    startDate: '2026-12-20',
    days: 9,
    completions: { '2026-12-19': 'x', '2026-12-20': '2026-12-20T08:00:00.000Z', '2026-12-22': '2026-12-22T08:00:00.000Z' },
    createdAt: '2026-12-20T08:00:00.000Z',
  };

  it('derives timing from the local start date and length', () => {
    expect(endDate(nineDays)).toBe('2026-12-28');
    expect(challengeStatus(nineDays, '2026-12-19')).toBe('upcoming');
    expect(challengeStatus(nineDays, '2026-12-20')).toBe('active');
    expect(challengeStatus(nineDays, '2026-12-28')).toBe('active');
    expect(challengeStatus(nineDays, '2026-12-29')).toBe('finished');
    expect(dayNumber(nineDays, '2026-12-23')).toBe(4);
  });

  it('counts only marked days inside the range, and leaves days ahead open', () => {
    expect(doneCount(nineDays)).toBe(2);
    const cells = challengeCells(nineDays, '2026-12-23');
    expect(cells).toHaveLength(9);
    expect(cells.map((c) => c.state).slice(0, 6)).toEqual(['done', 'open', 'done', 'open', 'ahead', 'ahead']);
  });

  it('keeps older backups without challenges valid, and validates challenge fields', () => {
    const { challenges: _omit, ...older } = createEmptyData();
    const res = validateData(JSON.stringify(older));
    expect(res.ok && res.data.challenges).toEqual([]);

    const doc = { ...createEmptyData(), challenges: [nineDays, { ...nineDays, id: 'bad', days: 0 }] };
    const parsed = validateData(JSON.stringify(doc));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.challenges).toHaveLength(1);
      // The malformed completion timestamp ('x') is dropped; valid ones remain.
      const daily = parsed.data.challenges[0];
      expect(daily.kind === 'daily' && Object.keys(daily.completions)).toEqual(['2026-12-20', '2026-12-22']);
      expect(parsed.dropped).toBe(1);
    }
  });
});

describe('goal challenges', () => {
  const books = {
    id: 'books',
    kind: 'goal' as const,
    title: 'Finish books',
    note: '',
    startDate: '2026-12-20',
    createdAt: '2026-12-20T08:00:00.000Z',
    deadline: '2026-12-31',
    target: 3,
    unit: 'books',
    achievedAt: null,
    log: [
      { id: 'a', date: '2026-12-21', amount: 1, at: '2026-12-21T20:00:00.000Z' },
      { id: 'b', date: '2026-12-24', amount: 1, at: '2026-12-24T20:00:00.000Z' },
    ],
  };

  it('sums progress and counts the days left including today', () => {
    expect(goalProgress(books)).toBe(2);
    expect(isAchieved(books)).toBe(false);
    expect(daysLeft(books, '2026-12-20')).toBe(12);
    expect(daysLeft(books, '2026-12-31')).toBe(1);
    expect(daysLeft(books, '2027-01-02')).toBe(0);
  });

  it('stays visible on the day it is reached, then moves to past', () => {
    const reached = { ...books, log: [...books.log, { id: 'c', date: '2026-12-26', amount: 2, at: '2026-12-26T09:00:00.000Z' }] };
    expect(achievedOn(reached)).toBe('2026-12-26');
    expect(challengeStatus(reached, '2026-12-26')).toBe('active');
    expect(challengeStatus(reached, '2026-12-27')).toBe('finished');
    expect(challengeStatus(books, '2026-12-31')).toBe('active');
    expect(challengeStatus(books, '2027-01-01')).toBe('finished'); // unmet, simply past
  });

  it('supports a single achieved mark when there is no target', () => {
    const once = { ...books, target: null, log: [], achievedAt: '2026-12-22T10:00:00.000Z' };
    expect(isAchieved(once)).toBe(true);
    expect(achievedOn(once)).toBe(toDateKey(new Date('2026-12-22T10:00:00.000Z')));
  });

  it('validates goals and drops malformed entries', () => {
    const doc = {
      ...createEmptyData(),
      challenges: [
        { ...books, log: [...books.log, { id: 'x', date: '2026-12-22', amount: -4, at: '2026-12-22T08:00:00.000Z' }] },
        { ...books, id: 'late', deadline: '2026-12-01' },
        { ...books, id: 'neg', target: 0 },
      ],
    };
    const res = validateData(JSON.stringify(doc));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.challenges.map((c) => c.id)).toEqual(['books']);
      const g = res.data.challenges[0];
      expect(g.kind === 'goal' && g.log.map((e) => e.id)).toEqual(['a', 'b']);
    }
  });
});

describe('morning questions', () => {
  it('keeps answers from the earlier question set and starts new days with the fixed three', () => {
    const doc = {
      ...createEmptyData(),
      days: { '2026-12-19': { date: '2026-12-19', rituals: [], intention: { who: 'Calm', attention: 'Work', reflectionId: 'q01', reflection: 'Rest' } } },
    };
    const res = validateData(JSON.stringify(doc));
    expect(res.ok).toBe(true);
    if (res.ok) {
      const i = res.data.days['2026-12-19'].intention;
      expect([i.who, i.attention, i.reflectionId, i.reflection]).toEqual(['Calm', 'Work', 'q01', 'Rest']);
      expect([i.mind, i.focus, i.room]).toEqual(['', '', '']);
    }
    const fresh = createDay('2026-12-20', []).intention;
    expect([fresh.mind, fresh.focus, fresh.room, fresh.reflectionId]).toEqual(['', '', '', '']);
  });
});
