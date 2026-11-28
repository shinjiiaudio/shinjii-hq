/** Backup, restore and reset of everything the app keeps on this device. */
import { dayKey } from './time';

const KEYS = ['hq.game', 'hq.appearance'] as const;
const APP = 'shinjii-hq';

interface BackupFile {
  app: typeof APP;
  version: 1;
  exportedAt: string;
  data: Partial<Record<(typeof KEYS)[number], unknown>>;
}

export function downloadBackup() {
  const data: BackupFile['data'] = {};
  for (const k of KEYS) {
    try {
      const raw = localStorage.getItem(k);
      if (raw) data[k] = JSON.parse(raw);
    } catch {
      /* skip unreadable key */
    }
  }
  const file: BackupFile = { app: APP, version: 1, exportedAt: new Date().toISOString(), data };
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `shinjii-hq-backup-${dayKey()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Reads and checks a backup file. Throws a readable message if it isn't one. */
export async function readBackup(file: File): Promise<BackupFile> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    throw new Error('That file isn’t a SHINJII HQ backup (not valid JSON).');
  }
  const b = parsed as Partial<BackupFile>;
  if (!b || b.app !== APP || typeof b.data !== 'object' || !b.data) throw new Error('That file isn’t a SHINJII HQ backup.');
  return b as BackupFile;
}

/** Replaces this device's data with the backup and reloads. */
export function restoreBackup(b: BackupFile) {
  for (const k of KEYS) {
    if (b.data[k] !== undefined) localStorage.setItem(k, JSON.stringify(b.data[k]));
    else localStorage.removeItem(k);
  }
  window.location.reload();
}

export function resetEverything() {
  for (const k of KEYS) localStorage.removeItem(k);
  window.location.reload();
}

export const describeBackup = (b: BackupFile) => new Date(b.exportedAt).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' });
