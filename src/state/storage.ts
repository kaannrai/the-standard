import { createEmptyData, type AppData } from './schema';
import { validateData } from './validate';

/**
 * The only module that touches browser storage.
 * localStorage is sufficient for a single user's routines and daily records.
 */
export const STORAGE_KEY = 'the-standard.data';
const CORRUPT_PREFIX = 'the-standard.unreadable.';

export type LoadNotice = 'recovered-unreadable' | 'storage-unavailable' | null;

let cached: Storage | null | undefined;

function storage(): Storage | null {
  if (cached !== undefined) return cached;
  try {
    const s = globalThis.localStorage;
    const probe = '__the-standard-probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    cached = s;
  } catch {
    cached = null;
  }
  return cached;
}

export function loadData(): { data: AppData; notice: LoadNotice } {
  const s = storage();
  if (!s) return { data: createEmptyData(), notice: 'storage-unavailable' };

  const raw = s.getItem(STORAGE_KEY);
  if (raw === null) return { data: createEmptyData(), notice: null };

  const result = validateData(raw);
  if (result.ok) return { data: result.data, notice: null };

  // Never silently discard: keep the unreadable copy aside before starting fresh.
  try {
    s.setItem(`${CORRUPT_PREFIX}${Date.now()}`, raw);
  } catch {
    /* storage full — nothing more we can do safely */
  }
  return { data: createEmptyData(), notice: 'recovered-unreadable' };
}

export function saveData(data: AppData): boolean {
  const s = storage();
  if (!s) return false;
  try {
    s.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

/** Ask the browser to keep this origin's storage (best effort, silent). */
export async function requestPersistence(): Promise<void> {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      await navigator.storage.persist();
    }
  } catch {
    /* unsupported */
  }
}

export function serializeBackup(data: AppData): string {
  return JSON.stringify({ ...data, exportedAt: new Date().toISOString() }, null, 2);
}

export function backupFileName(dateKey: string): string {
  return `the-standard-backup-${dateKey}.json`;
}

export function downloadText(filename: string, text: string): void {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
