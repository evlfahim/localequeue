import { parseLocaleDir } from '../parsers/index.js';
import { scanSources } from '../scanner/index.js';
import { buildKeyMap, detectStale, loadState } from '../map/index.js';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import { buildQueue } from '../queue/index.js';
import { diffAll } from '../diff/index.js';
import { buildGridRows } from '../actions/index.js';
import type { KeyEntry } from '../map/index.js';

export interface ExportOptions {
  localesDir?: string;
  sourceDir?: string;
  sourceLocale?: string;
  actionableOnly?: boolean;
}

export interface ExportReport {
  version: string;
  generatedAt: string;
  root: string;
  sourceLocale: string | undefined;
  locales: { locale: string; format: string; path: string; keys: number }[];
  totals: { keys: number; references: number; stale: number; neverTranslated: number; missing: number; fresh: number };
  queue: ReturnType<typeof buildQueue>;
  diffs: ReturnType<typeof diffAll>;
  grid: ReturnType<typeof buildGridRows>;
}

/** Build a CI-friendly JSON report for a project root. */
function scanWithMapLocal(root: string, opts: ExportOptions) {
  const localesDir = opts.localesDir ?? join(root, 'locales');
  const sourceDir = opts.sourceDir ?? root;
  const locales = existsSync(localesDir) ? parseLocaleDir(localesDir) : [];
  const references = scanSources(sourceDir);
  const map = buildKeyMap(locales, references, opts.sourceLocale);
  const state = loadState(root);
  detectStale(map.entries, state);
  return { locales, references, map };
}

export function buildExport(root: string, opts: ExportOptions = {}): ExportReport {
  const { locales, references, map } = scanWithMapLocal(root, opts);
  const q = buildQueue(map.entries, { actionableOnly: opts.actionableOnly ?? false });
  const diffs = diffAll(map.entries, map.sourceLocale);
  const grid = buildGridRows(map.entries);
  const totals = {
    keys: map.entries.length,
    references: references.length,
    stale: q.totals.stale,
    neverTranslated: q.totals.neverTranslated,
    missing: q.totals.missing,
    fresh: q.totals.fresh,
  };
  return {
    version: '1',
    generatedAt: new Date().toISOString(),
    root,
    sourceLocale: map.sourceLocale,
    locales: locales.map((l) => ({ locale: l.locale, format: l.format, path: l.path, keys: Object.keys(l.entries).length })),
    totals,
    queue: q,
    diffs,
    grid,
  };
}

export function exportToJSON(root: string, opts: ExportOptions = {}): string {
  return JSON.stringify(buildExport(root, opts), null, 2) + '\n';
}

/** Fail-fast CI gate: returns non-zero exit code (0 = pass). */
export function exportCheck(root: string, opts: ExportOptions & { maxStale?: number; maxMissing?: number; maxNeverTranslated?: number } = {}): { code: number; report: ExportReport; failures: string[] } {
  const report = buildExport(root, opts);
  const failures: string[] = [];
  if (opts.maxStale !== undefined && report.totals.stale > opts.maxStale) failures.push(`stale keys ${report.totals.stale} > max ${opts.maxStale}`);
  if (opts.maxMissing !== undefined && report.totals.missing > opts.maxMissing) failures.push(`missing keys ${report.totals.missing} > max ${opts.maxMissing}`);
  if (opts.maxNeverTranslated !== undefined && report.totals.neverTranslated > opts.maxNeverTranslated) failures.push(`never-translated keys ${report.totals.neverTranslated} > max ${opts.maxNeverTranslated}`);
  return { code: failures.length ? 1 : 0, report, failures };
}

export type { KeyEntry };
