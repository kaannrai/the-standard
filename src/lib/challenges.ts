import { addDays, diffDays, eachDay, toDateKey, type DateKey } from './date';
import type { Challenge, DailyChallenge, GoalChallenge } from '../state/schema';

/**
 * Challenge timing and progress. Purely observational:
 * an unmarked day or an unmet goal is simply open, never a failure, and nothing resets.
 */

export type ChallengeStatus = 'upcoming' | 'active' | 'finished';

export function endDate(c: Challenge): DateKey {
  return c.kind === 'daily' ? addDays(c.startDate, c.days - 1) : c.deadline;
}

/**
 * Daily: active within its days. Goal: active until its deadline, or until the day after it
 * was achieved — so the moment of reaching it stays visible for the rest of that day.
 */
export function challengeStatus(c: Challenge, today: DateKey): ChallengeStatus {
  if (today < c.startDate) return 'upcoming';
  if (today > endDate(c)) return 'finished';
  if (c.kind === 'goal') {
    const on = achievedOn(c);
    if (on && on < today) return 'finished';
  }
  return 'active';
}

/* ---------------- Daily ---------------- */

/** 1-based day number of `date` within the challenge. */
export function dayNumber(c: DailyChallenge, date: DateKey): number {
  return diffDays(c.startDate, date) + 1;
}

export function inRange(c: Challenge, date: DateKey): boolean {
  return date >= c.startDate && date <= endDate(c);
}

/** Days marked complete within the challenge's own range. */
export function doneCount(c: DailyChallenge): number {
  return Object.keys(c.completions).filter((d) => inRange(c, d)).length;
}

export type ChallengeCell = { date: DateKey; state: 'done' | 'open' | 'ahead' };

export function challengeCells(c: DailyChallenge, today: DateKey): ChallengeCell[] {
  return eachDay(c.startDate, endDate(c)).map((date) => ({
    date,
    state: c.completions[date] ? 'done' : date > today ? 'ahead' : 'open',
  }));
}

/* ---------------- Goal ---------------- */

export function goalProgress(c: GoalChallenge): number {
  return c.log.reduce((sum, e) => sum + e.amount, 0);
}

/** Local date on which the goal was reached, or null. */
export function achievedOn(c: GoalChallenge): DateKey | null {
  if (c.target === null) return c.achievedAt ? toDateKey(new Date(c.achievedAt)) : null;
  let sum = 0;
  for (const e of [...c.log].sort((a, b) => a.at.localeCompare(b.at))) {
    sum += e.amount;
    if (sum >= c.target) return e.date;
  }
  return null;
}

export function isAchieved(c: GoalChallenge): boolean {
  return achievedOn(c) !== null;
}

/** Days left including today; 0 once the deadline has passed. */
export function daysLeft(c: GoalChallenge, today: DateKey): number {
  return Math.max(0, diffDays(today, c.deadline) + 1);
}

/* ---------------- Ordering ---------------- */

/** Soonest to start first, then soonest to end. */
export function sortCurrent(list: Challenge[]): Challenge[] {
  return [...list].sort((a, b) =>
    a.startDate === b.startDate ? endDate(a).localeCompare(endDate(b)) : a.startDate.localeCompare(b.startDate),
  );
}
