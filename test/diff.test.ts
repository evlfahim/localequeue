import { describe, it, expect } from 'vitest';
import { extractPlaceholders, placeholderDiff, diffKey, diffAll } from '../src/core/diff/index.js';
import type { KeyEntry } from '../src/core/map/index.js';

function entry(values: Record<string, string | undefined>): KeyEntry {
  return { key: 'k', references: [], usageCount: 0, values, sourceHash: 'h', storedHash: 'h', stale: false, missing: false };
}

describe('extractPlaceholders', () => {
  it('extracts {name}, %{name}, %s, {{name}}', () => {
    expect(extractPlaceholders('Hello {name}, you have %{count} items')).toEqual(['count', 'name']);
    expect(extractPlaceholders('100%s')).toContain('%s');
    expect(extractPlaceholders('{{user}}')).toContain('user');
  });
});

describe('placeholderDiff', () => {
  it('reports missing and extra', () => {
    const r = placeholderDiff('Hi {name}', 'Hi {user}');
    expect(r.missing).toEqual(['name']);
    expect(r.extra).toEqual(['user']);
  });
});

describe('diffKey', () => {
  it('flags missing locales', () => {
    const d = diffKey(entry({ en: 'Hello', fr: undefined }), 'en');
    expect(d.missing).toEqual(['fr']);
    expect(d.flags).toContain('missing');
  });
  it('flags placeholder mismatch', () => {
    const d = diffKey(entry({ en: 'Hi {name}', fr: 'Salut' }), 'en');
    expect(d.placeholderMismatch).toHaveLength(1);
    expect(d.flags).toContain('placeholder-mismatch');
  });
  it('flags expansion risk', () => {
    const d = diffKey(entry({ en: 'Hi', fr: 'Bonjour et bienvenue dans notre application' }), 'en');
    expect(d.expansionRisk.length).toBe(1);
    expect(d.flags).toContain('expansion-risk');
  });
  it('diffAll returns one diff per entry', () => {
    const d = diffAll([entry({ en: 'a' }), entry({ en: 'b' })], 'en');
    expect(d).toHaveLength(2);
  });
});
