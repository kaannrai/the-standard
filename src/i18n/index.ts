import { useStore } from '../state/store';
import type { Language } from '../state/schema';
import { fromDateKey, type DateKey, type Weekday } from '../lib/date';
import { en, type Strings } from './en';
import { tr } from './tr';

const dictionaries: Record<Language, Strings> = { en, tr };

export function stringsFor(lang: Language): Strings {
  return dictionaries[lang];
}

export function useLanguage(): Language {
  return useStore((s) => s.data.preferences.language);
}

export function useT(): Strings {
  return dictionaries[useLanguage()];
}

/* ---------------- Locale-aware date formatting ---------------- */

const cache = new Map<string, Intl.DateTimeFormat>();
function fmt(locale: string, options: Intl.DateTimeFormatOptions) {
  const key = locale + JSON.stringify(options);
  let f = cache.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(locale, options);
    cache.set(key, f);
  }
  return f;
}

export function formatLongDate(date: DateKey, t: Strings): string {
  return fmt(t.locale, { weekday: 'long', month: 'long', day: 'numeric' }).format(fromDateKey(date));
}

export function formatFullDate(date: DateKey, t: Strings): string {
  return fmt(t.locale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(fromDateKey(date));
}

export function formatShortDate(date: DateKey, t: Strings): string {
  return fmt(t.locale, { month: 'short', day: 'numeric' }).format(fromDateKey(date));
}

export function formatMonth(date: DateKey, t: Strings): string {
  return fmt(t.locale, { month: 'long', year: 'numeric' }).format(fromDateKey(date));
}

/** 2024-01-01 was a Monday; used to derive weekday names for any locale. */
export function weekdayName(day: Weekday, t: Strings, width: 'short' | 'narrow' | 'long' = 'short'): string {
  const ref = new Date(2024, 0, day === 0 ? 7 : day);
  return fmt(t.locale, { weekday: width }).format(ref);
}

export function formatExported(iso: string | undefined, t: Strings): string {
  if (!iso || Number.isNaN(Date.parse(iso))) return '';
  return fmt(t.locale, { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(iso));
}

/** 03 / 06 style counter. */
export const pad2 = (n: number) => String(n).padStart(2, '0');
