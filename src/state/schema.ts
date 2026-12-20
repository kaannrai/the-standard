import type { DateKey, Weekday } from '../lib/date';

/**
 * Persisted data model, schema version 1.
 * Bump SCHEMA_VERSION and add a step in migrate() (validate.ts) for any incompatible change.
 */
export const SCHEMA_VERSION = 1 as const;
export const APP_ID = 'the-standard' as const;

export type Period = 'morning' | 'afternoon' | 'evening';
export const PERIODS: Period[] = ['morning', 'afternoon', 'evening'];

export type Language = 'en' | 'tr';

/** Visual theme. Obsidian is the original look; Burgundy is a warmer, softer alternative. */
export type Theme = 'obsidian' | 'burgundy';
export const THEME_BACKGROUND: Record<Theme, string> = { obsidian: '#0C0F14', burgundy: '#2A0F17' };

/** A recurring ritual definition. Editing it never rewrites past days. */
export interface Routine {
  id: string;
  title: string;
  /** Local weekdays on which the ritual applies (0 = Sunday). */
  weekdays: Weekday[];
  period: Period | null;
  /** Manual order, ascending. */
  order: number;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Snapshot of a ritual as it was scheduled on a given day. */
export interface RitualEntry {
  routineId: string;
  title: string;
  period: Period | null;
  order: number;
  completedAt: string | null;
}

/** The three fixed morning questions, asked every day in this order. */
export const MORNING_QUESTIONS = ['mind', 'focus', 'room'] as const;
export type MorningQuestion = (typeof MORNING_QUESTIONS)[number];

export interface Intention {
  /** "What is on my mind right now?" */
  mind: string;
  /** "What is the one thing that must get done today?" */
  focus: string;
  /** "When in my day will I make room for it?" */
  room: string;
  /*
   * Earlier question set (two fixed questions and one rotating question).
   * Kept read-only so answers from those days stay beside their own questions.
   */
  who: string;
  attention: string;
  reflectionId: string;
  reflection: string;
}

/** One local calendar day. Only exists for days the app was opened. */
export interface DayRecord {
  date: DateKey;
  rituals: RitualEntry[];
  intention: Intention;
}

/** One-off priority for a specific day. */
export interface Task {
  id: string;
  title: string;
  date: DateKey;
  completedAt: string | null;
  createdAt: string;
}

interface ChallengeBase {
  id: string;
  title: string;
  /** Optional detail shown under the title, e.g. "100–200 pages". */
  note: string;
  startDate: DateKey;
  createdAt: string;
}

/** A time-boxed daily challenge, e.g. "Read 100–200 pages" for 9 days. Each day is marked with one tap. */
export interface DailyChallenge extends ChallengeBase {
  kind: 'daily';
  /** Length in days, inclusive of the start date. */
  days: number;
  /** Local dates marked complete, with the time they were marked. */
  completions: Record<DateKey, string>;
}

/** One recorded step of progress toward a goal. */
export interface GoalEntry {
  id: string;
  date: DateKey;
  amount: number;
  at: string;
}

/** "Achieve X by a date", e.g. "Finish 3 books" by 31 January. */
export interface GoalChallenge extends ChallengeBase {
  kind: 'goal';
  /** Last local date of the goal, inclusive. */
  deadline: DateKey;
  /** Optional measurable target (e.g. 3); null means a single "achieved" mark. */
  target: number | null;
  /** Unit for the target, e.g. "books". */
  unit: string;
  /** Progress steps; their sum is the current amount. */
  log: GoalEntry[];
  /** Used only when there is no numeric target. */
  achievedAt: string | null;
}

export type Challenge = DailyChallenge | GoalChallenge;

export interface Preferences {
  displayName: string;
  language: Language;
  welcomeAnimation: boolean;
  /** Always minimise motion, regardless of the device setting. */
  reduceMotion: boolean;
  theme: Theme;
}

export interface AppData {
  app: typeof APP_ID;
  schema: typeof SCHEMA_VERSION;
  preferences: Preferences;
  routines: Routine[];
  days: Record<DateKey, DayRecord>;
  tasks: Task[];
  challenges: Challenge[];
  meta: {
    createdAt: string;
    /** No longer updated (the welcome now plays on every opening); kept so older backups stay valid. */
    lastWelcomeOn: DateKey | null;
    /** True once the first-opening name question has been shown (answered or left empty). */
    namePrompted: boolean;
  };
}

export const DEFAULT_PREFERENCES: Preferences = {
  /** Empty until chosen on first opening; the greeting then has no name. */
  displayName: '',
  language: 'en',
  welcomeAnimation: true,
  reduceMotion: false,
  theme: 'obsidian',
};

export function createEmptyData(now: Date = new Date()): AppData {
  return {
    app: APP_ID,
    schema: SCHEMA_VERSION,
    preferences: { ...DEFAULT_PREFERENCES },
    routines: [],
    days: {},
    tasks: [],
    challenges: [],
    meta: { createdAt: now.toISOString(), lastWelcomeOn: null, namePrompted: false },
  };
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
