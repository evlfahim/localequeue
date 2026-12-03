import { describe, it, expect } from 'vitest';
import { formatCopyText, buildGridRows, applyGridEdit, openTargets, copyToClipboard, openInFile } from '../src/core/index.js';
import type { KeyEntry } from '../src/core/index.js';

const entry: KeyEntry = {
  key: 'greeting',
  references: [{ key: 'greeting', file: 'src/a.ts', line: 3, column: 5, snippet: "t('greeting')" }],
  usageCount: 1,
  values: { en: 'Hello', de: 'Hallo' },
  sourceHash: 'abc',
  storedHash: 'abc',
  stale: false,
  missing: false,
};

describe('formatCopyText', () => {
  it('copies source value', () => {
    expect(formatCopyText(entry, 'source', { sourceLocale: 'en' })).toBe('Hello');
  });
  it('copies target value', () => {
    expect(formatCopyText(entry, 'target', { sourceLocale: 'en', targetLocale: 'de' })).toBe('Hallo');
  });
  it('copies all locales', () => {
    expect(formatCopyText(entry, 'all')).toBe('en: Hello\nde: Hallo');
  });
});

describe('grid', () => {
  it('builds rows', () => {
    const rows = buildGridRows([entry]);
    expect(rows[0].key).toBe('greeting');
    expect(rows[0].values.de).toBe('Hallo');
  });
  it('applies edit', () => {
    const out = applyGridEdit([entry], 'greeting', 'de', 'Hallo Welt');
    expect(out[0].values.de).toBe('Hallo Welt');
    expect(out[0].values.en).toBe('Hello');
  });
});

describe('openTargets', () => {
  it('returns reference targets', () => {
    expect(openTargets(entry)).toEqual([{ file: 'src/a.ts', line: 3, column: 5 }]);
  });
});

describe('clipboard/open runners', () => {
  it('copyToClipboard uses runner', async () => {
    let got = '';
    const ok = await copyToClipboard('x', async (_c, _a, input) => { got = input; });
    expect(ok).toBe(true);
    expect(got).toBe('x');
  });
  it('openInFile uses runner', async () => {
    let got = '';
    const ok = await openInFile({ file: 'f.ts', line: 1, column: 1 }, async (t) => { got = t.file; });
    expect(ok).toBe(true);
    expect(got).toBe('f.ts');
  });
});
