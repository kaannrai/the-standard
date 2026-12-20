import { diffDays, type DateKey } from '../lib/date';
import type { Language } from '../state/schema';
import { PERSPECTIVES } from './perspectives';
import { REFLECTIONS } from './reflections';

/**
 * Daily content selection. Deterministic per local date, so a reload never changes
 * the day's perspective or question, and consecutive days never repeat within a cycle.
 */

const EPOCH: DateKey = '2024-01-01';

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function permutation(length: number, seed: number): number[] {
  const rand = mulberry32(seed);
  const out = Array.from({ length }, (_, i) => i);
  for (let i = length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const perspectiveOrder = permutation(PERSPECTIVES.length, 0x5a17);

const cycleIndex = (date: DateKey, length: number) => {
  const n = diffDays(EPOCH, date);
  return ((n % length) + length) % length;
};

export function perspectiveFor(date: DateKey, lang: Language): string {
  return PERSPECTIVES[perspectiveOrder[cycleIndex(date, PERSPECTIVES.length)]][lang];
}

/** Text of a rotating question from the earlier morning set, for showing past answers. */
export function reflectionText(id: string, lang: Language): string | null {
  return REFLECTIONS.find((r) => r.id === id)?.[lang] ?? null;
}

export { PERSPECTIVES, REFLECTIONS };
