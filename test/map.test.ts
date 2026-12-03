import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildKeyMap, detectStale, loadState, saveState, markTranslated, hashText, statePath } from '../src/core/index.js';
import type { LocaleFile, KeyReference } from '../src/core/index.js';

const mkLocale = (locale: string, entries: Record<string, string>): LocaleFile => ({ path: `${locale}.json`, locale, format: 'json', entries });
const ref = (key: string, file = 'a.ts'): KeyReference => ({ key, file, line: 1, column: 1, snippet: `t('${key}')` });

describe('buildKeyMap', () => {
  it('maps keys with references and usage counts', () => {
    const locales = [mkLocale('en', { greeting: 'Hello', farewell: 'Bye' })];
    const refs = [ref('greeting'), ref('greeting', 'b.ts'), ref('farewell')];
    const map = buildKeyMap(locales, refs);
    const g = map.entries.find((e) => e.key === 'greeting')!;
    expect(g.usageCount).toBe(2);
    expect(g.values.en).toBe('Hello');
    expect(g.sourceHash).toBe(hashText('Hello'));
    expect(map.entries[0].key).toBe('greeting'); // sorted by usage
  });

  it('flags keys missing from all locales', () => {
    const map = buildKeyMap([mkLocale('en', {})], [ref('ghost')]);
    expect(map.entries[0].missing).toBe(true);
  });

  it('includes keys present only in references', () => {
    const map = buildKeyMap([mkLocale('en', { a: 'x' })], [ref('b')]);
    expect(map.entries.map((e) => e.key).sort()).toEqual(['a', 'b']);
  });
});

describe('stale detection', () => {
  let dir: string;
  beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'lq-map-')); });
  afterEach(() => { rmSync(dir, { recursive: true, force: true }); });

  it('marks keys stale when source hash differs from stored', () => {
    const locales = [mkLocale('en', { k: 'v1' })];
    const map = buildKeyMap(locales, [ref('k')]);
    saveState(dir, { version: 1, entries: { k: { sourceHash: hashText('old'), translatedAt: '2026-01-01' } } });
    const state = loadState(dir);
    detectStale(map.entries, state);
    expect(map.entries[0].stale).toBe(true);
    expect(map.entries[0].storedHash).toBe(hashText('old'));
  });

  it('marks keys fresh when hashes match', () => {
    const locales = [mkLocale('en', { k: 'v1' })];
    const map = buildKeyMap(locales, [ref('k')]);
    saveState(dir, { version: 1, entries: { k: { sourceHash: hashText('v1'), translatedAt: '2026-01-01' } } });
    detectStale(map.entries, loadState(dir));
    expect(map.entries[0].stale).toBe(false);
  });

  it('markTranslated writes state and clears staleness', () => {
    const locales = [mkLocale('en', { k: 'v1' })];
    const map = buildKeyMap(locales, [ref('k')]);
    markTranslated(dir, map.entries);
    const state = loadState(dir);
    expect(state.entries.k.sourceHash).toBe(hashText('v1'));
    detectStale(map.entries, state);
    expect(map.entries[0].stale).toBe(false);
    expect(statePath(dir)).toContain('.localequeue');
  });
});
