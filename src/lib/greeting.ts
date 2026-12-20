import type { Strings } from '../i18n/en';
import { dayPartOf } from './date';

/** "Good morning, Kaan." — or "Good morning." when no name is set. */
export function greeting(now: Date, name: string, t: Strings): string {
  const base = t.greeting[dayPartOf(now)];
  const clean = name.trim();
  return clean ? `${base}, ${clean}.` : `${base}.`;
}
