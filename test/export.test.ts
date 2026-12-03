import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildExport, exportToJSON, exportCheck } from '../src/core/index.js';

let root: string;

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'lq-export-'));
  mkdirSync(join(root, 'locales'));
  mkdirSync(join(root, 'src'));
  writeFileSync(join(root, 'locales', 'en.json'), JSON.stringify({ greeting: 'Hello {name}', farewell: 'Bye' }));
  writeFileSync(join(root, 'locales', 'de.json'), JSON.stringify({ greeting: 'Hallo {name}' }));
  writeFileSync(join(root, 'src', 'app.ts'), "t('greeting');\nt('farewell');\n");
});

afterAll(() => rmSync(root, { recursive: true, force: true }));

describe('export', () => {
  it('buildExport returns a complete report', () => {
    const r = buildExport(root, { sourceLocale: 'en' });
    expect(r.version).toBe('1');
    expect(r.totals.keys).toBe(2);
    expect(r.totals.references).toBe(2);
    expect(r.locales.length).toBe(2);
    expect(r.queue.items.length).toBeGreaterThan(0);
    expect(r.diffs.length).toBe(2);
    expect(r.grid.length).toBe(2);
  });

  it('exportToJSON emits parseable JSON', () => {
    const parsed = JSON.parse(exportToJSON(root, { sourceLocale: 'en' }));
    expect(parsed.totals.keys).toBe(2);
  });

  it('exportCheck fails when stale exceeds threshold', () => {
    // Write a state file with a stale hash so detectStale marks keys stale
    mkdirSync(join(root, '.localequeue'), { recursive: true });
    writeFileSync(join(root, '.localequeue', 'state.json'), JSON.stringify({ version: 1, entries: { greeting: { sourceHash: 'old-hash', translatedAt: new Date().toISOString() } } }));
    const fail = exportCheck(root, { sourceLocale: 'en', maxStale: 0 });
    expect(fail.code).toBe(1);
    expect(fail.failures.length).toBeGreaterThan(0);
    const pass = exportCheck(root, { sourceLocale: 'en', maxStale: 10 });
    expect(pass.code).toBe(0);
  });
});

describe('exportCheck never-translated gate', () => {
  it('fails when never-translated exceeds threshold', () => {
    const r = exportCheck(root, { sourceLocale: 'en', maxNeverTranslated: 0 });
    expect(r.code).toBe(1);
    expect(r.failures.some((f) => f.includes('never-translated'))).toBe(true);
    const pass = exportCheck(root, { sourceLocale: 'en', maxNeverTranslated: 100 });
    expect(pass.code).toBe(0);
  });
});
