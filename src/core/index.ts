export * from './parsers/index.js';
export * from './scanner/index.js';
export * from './map/index.js';

export const CORE_VERSION = '0.1.0';

export interface LocaleFile {
  path: string;
  locale: string;
  format: 'json' | 'jsonc' | 'yaml' | 'po' | 'xliff';
  entries: Record<string, string>;
}

export interface KeyReference {
  key: string;
  file: string;
  line: number;
  column: number;
  snippet: string;
}

export interface ScanResult {
  locales: LocaleFile[];
  references: KeyReference[];
}

import { parseLocaleDir } from './parsers/index.js';
import { scanSources } from './scanner/index.js';
import { buildKeyMap, detectStale, loadState } from './map/index.js';
import { buildQueue } from './queue/index.js';
import { join } from 'node:path';
import { existsSync } from 'node:fs';

export function scan(root: string, opts: { localesDir?: string; sourceDir?: string } = {}): ScanResult {
  const localesDir = opts.localesDir ?? join(root, 'locales');
  const sourceDir = opts.sourceDir ?? root;
  const locales = existsSync(localesDir) ? parseLocaleDir(localesDir) : [];
  const references = scanSources(sourceDir);
  return { locales, references };
}

export function scanWithMap(root: string, opts: { localesDir?: string; sourceDir?: string; sourceLocale?: string } = {}) {
  const { locales, references } = scan(root, opts);
  const map = buildKeyMap(locales, references, opts.sourceLocale);
  const state = loadState(root);
  detectStale(map.entries, state);
  return { locales, references, map };
}
export * from './diff/index.js';
export * from './queue/index.js';

export function queue(root: string, opts: { localesDir?: string; sourceDir?: string; sourceLocale?: string; actionableOnly?: boolean } = {}) {
  const { map } = scanWithMap(root, opts);
  return buildQueue(map.entries, { actionableOnly: opts.actionableOnly });
}
export * from './actions/index.js';
export * from './export/index.js';
