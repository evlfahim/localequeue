import { describe, it, expect } from 'vitest';
import { buildQueue, queueToJSON } from '../src/core/index.js';
import type { KeyEntry } from '../src/core/index.js';

const entry = (over: Partial<KeyEntry>): KeyEntry => ({
  key: 'k', references: [], usageCount: 0, values: {}, sourceHash: 'h', storedHash: 'h', stale: false, missing: false, ...over,
});

describe('buildQueue', () => {
  it('ranks stale + high-usage keys first', () => {
    const entries = [
      entry({ key: 'low', usageCount: 1, stale: true, storedHash: 'old' }),
      entry({ key: 'high', usageCount: 10, stale: true, storedHash: 'old' }),
      entry({ key: 'fresh', usageCount: 5 }),
    ];
    const q = buildQueue(entries);
    expect(q.items.map(i => i.key)).toEqual(['high', 'low']);
    expect(q.totals.stale).toBe(2);
  });

  it('marks never-translated and missing', () => {
    const entries = [
      entry({ key: 'never', storedHash: undefined, stale: false }),
      entry({ key: 'gone', missing: true, storedHash: undefined }),
    ];
    const q = buildQueue(entries);
    const byKey = Object.fromEntries(q.items.map(i => [i.key, i]));
    expect(byKey.never.status).toBe('never-translated');
    expect(byKey.gone.status).toBe('missing');
    expect(q.totals.neverTranslated).toBe(1);
    expect(q.totals.missing).toBe(1);
  });

  it('includes fresh keys when actionableOnly=false', () => {
    const q = buildQueue([entry({ key: 'ok', usageCount: 2 })], { actionableOnly: false });
    expect(q.items).toHaveLength(1);
    expect(q.items[0].status).toBe('fresh');
  });

  it('serializes to JSON', () => {
    const q = buildQueue([entry({ key: 'a', stale: true, storedHash: 'x' })]);
    const parsed = JSON.parse(queueToJSON(q));
    expect(parsed.items[0].key).toBe('a');
    expect(parsed.generatedAt).toBeTruthy();
  });
});
