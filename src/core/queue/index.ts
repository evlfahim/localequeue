import type { KeyEntry } from '../map/index.js';

export type QueueStatus = 'stale' | 'never-translated' | 'missing' | 'fresh';

export interface QueueItem {
  key: string;
  status: QueueStatus;
  usageCount: number;
  stale: boolean;
  missing: boolean;
  score: number;
  reasons: string[];
  sourceHash: string | undefined;
  storedHash: string | undefined;
  references: number;
}

export interface QueueResult {
  items: QueueItem[];
  totals: { total: number; stale: number; neverTranslated: number; missing: number; fresh: number };
  generatedAt: string;
}

export interface QueueOptions {
  /** Only include keys that need action (stale / never-translated / missing). Default true. */
  actionableOnly?: boolean;
  /** Weight for usage frequency in the score. Default 1. */
  usageWeight?: number;
  /** Weight for staleness in the score. Default 2. */
  stalenessWeight?: number;
  /** Weight for missing-from-all-locales. Default 3. */
  missingWeight?: number;
}

function statusOf(e: KeyEntry): QueueStatus {
  if (e.missing) return 'missing';
  if (e.storedHash === undefined) return 'never-translated';
  if (e.stale) return 'stale';
  return 'fresh';
}

export function buildQueue(entries: KeyEntry[], opts: QueueOptions = {}): QueueResult {
  const actionableOnly = opts.actionableOnly ?? true;
  const usageWeight = opts.usageWeight ?? 1;
  const stalenessWeight = opts.stalenessWeight ?? 2;
  const missingWeight = opts.missingWeight ?? 3;

  const items: QueueItem[] = [];
  for (const e of entries) {
    const status = statusOf(e);
    if (actionableOnly && status === 'fresh') continue;
    const reasons: string[] = [];
    let score = e.usageCount * usageWeight;
    if (status === 'stale') { score += stalenessWeight; reasons.push('source-changed'); }
    if (status === 'never-translated') { score += stalenessWeight; reasons.push('never-translated'); }
    if (status === 'missing') { score += missingWeight; reasons.push('missing-from-all-locales'); }
    if (e.usageCount > 0) reasons.push(`used-${e.usageCount}x`);
    items.push({
      key: e.key,
      status,
      usageCount: e.usageCount,
      stale: e.stale,
      missing: e.missing,
      score,
      reasons,
      sourceHash: e.sourceHash,
      storedHash: e.storedHash,
      references: e.references.length,
    });
  }
  items.sort((a, b) => b.score - a.score || b.usageCount - a.usageCount || a.key.localeCompare(b.key));

  const totals = { total: items.length, stale: 0, neverTranslated: 0, missing: 0, fresh: 0 };
  for (const i of items) {
    if (i.status === 'stale') totals.stale++;
    else if (i.status === 'never-translated') totals.neverTranslated++;
    else if (i.status === 'missing') totals.missing++;
    else totals.fresh++;
  }
  return { items, totals, generatedAt: new Date().toISOString() };
}

export function queueToJSON(result: QueueResult): string {
  return JSON.stringify(result, null, 2) + '\n';
}
