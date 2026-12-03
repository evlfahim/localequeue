import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import type { KeyReference, LocaleFile } from '../index.js';

export function hashText(s: string): string {
  return createHash('sha256').update(s, 'utf8').digest('hex').slice(0, 16);
}

export interface KeyEntry {
  key: string;
  references: KeyReference[];
  usageCount: number;
  values: Record<string, string | undefined>;
  sourceHash: string | undefined;
  storedHash: string | undefined;
  stale: boolean;
  missing: boolean;
}

export interface KeyMapResult {
  entries: KeyEntry[];
  sourceLocale: string | undefined;
}

export function buildKeyMap(locales: LocaleFile[], references: KeyReference[], sourceLocale?: string): KeyMapResult {
  const source = sourceLocale ?? locales[0]?.locale;
  const sourceFile = locales.find((l) => l.locale === source);
  const keys = new Set<string>();
  for (const l of locales) for (const k of Object.keys(l.entries)) keys.add(k);
  for (const r of references) keys.add(r.key);

  const refsByKey = new Map<string, KeyReference[]>();
  for (const r of references) {
    const arr = refsByKey.get(r.key) ?? [];
    arr.push(r);
    refsByKey.set(r.key, arr);
  }

  const entries: KeyEntry[] = [];
  for (const key of keys) {
    const refs = refsByKey.get(key) ?? [];
    const values: Record<string, string | undefined> = {};
    for (const l of locales) values[l.locale] = l.entries[key];
    const sourceValue = sourceFile?.entries[key];
    const sourceHash = sourceValue !== undefined ? hashText(sourceValue) : undefined;
    const missing = locales.length === 0 || locales.every((l) => l.entries[key] === undefined);
    entries.push({
      key,
      references: refs,
      usageCount: refs.length,
      values,
      sourceHash,
      storedHash: undefined,
      stale: false,
      missing,
    });
  }
  entries.sort((a, b) => b.usageCount - a.usageCount || a.key.localeCompare(b.key));
  return { entries, sourceLocale: source };
}

export interface StateFile {
  version: 1;
  entries: Record<string, { sourceHash: string; translatedAt: string }>;
}

export const STATE_REL = join('.localequeue', 'state.json');

export function statePath(root: string): string {
  return join(root, STATE_REL);
}

export function loadState(root: string): StateFile {
  const p = statePath(root);
  if (!existsSync(p)) return { version: 1, entries: {} };
  try {
    const data = JSON.parse(readFileSync(p, 'utf8'));
    if (data && data.version === 1 && data.entries) return data as StateFile;
  } catch { /* ignore */ }
  return { version: 1, entries: {} };
}

export function saveState(root: string, state: StateFile): void {
  const p = statePath(root);
  mkdirSync(join(root, '.localequeue'), { recursive: true });
  writeFileSync(p, JSON.stringify(state, null, 2) + '\n');
}

export function detectStale(entries: KeyEntry[], state: StateFile): KeyEntry[] {
  for (const e of entries) {
    const stored = state.entries[e.key];
    e.storedHash = stored?.sourceHash;
    e.stale = e.sourceHash !== undefined && stored?.sourceHash !== e.sourceHash;
  }
  return entries;
}

export function markTranslated(root: string, entries: KeyEntry[], now = new Date()): StateFile {
  const state = loadState(root);
  for (const e of entries) {
    if (e.sourceHash) {
      state.entries[e.key] = { sourceHash: e.sourceHash, translatedAt: now.toISOString() };
    }
  }
  saveState(root, state);
  return state;
}
