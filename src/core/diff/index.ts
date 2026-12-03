import type { KeyEntry } from '../map/index.js';

export interface PlaceholderMismatch {
  locale: string;
  missing: string[];
  extra: string[];
}

export interface LocaleDiff {
  key: string;
  sourceLocale: string | undefined;
  sourceValue: string | undefined;
  missing: string[];
  placeholderMismatch: PlaceholderMismatch[];
  expansionRisk: { locale: string; ratio: number; sourceLen: number; targetLen: number }[];
  flags: string[];
}

const PLACEHOLDER_RE = /\{\{([^}]+)\}\}|%\{([^}]+)\}|\{([^}]+)\}|%[sd]/g;

export function extractPlaceholders(text: string): string[] {
  const out = new Set<string>();
  let m: RegExpExecArray | null;
  PLACEHOLDER_RE.lastIndex = 0;
  while ((m = PLACEHOLDER_RE.exec(text)) !== null) {
    const p = m[1] ?? m[2] ?? m[3] ?? m[0];
    out.add(p.trim());
  }
  return [...out].sort();
}

export function placeholderDiff(source: string, target: string): { missing: string[]; extra: string[] } {
  const s = new Set(extractPlaceholders(source));
  const t = new Set(extractPlaceholders(target));
  const missing = [...s].filter((p) => !t.has(p));
  const extra = [...t].filter((p) => !s.has(p));
  return { missing, extra };
}

export interface DiffOptions {
  expansionThreshold?: number;
}

export function diffKey(entry: KeyEntry, sourceLocale: string | undefined, opts: DiffOptions = {}): LocaleDiff {
  const threshold = opts.expansionThreshold ?? 1.5;
  const sourceValue = sourceLocale ? entry.values[sourceLocale] : undefined;
  const missing: string[] = [];
  const placeholderMismatch: PlaceholderMismatch[] = [];
  const expansionRisk: LocaleDiff['expansionRisk'] = [];
  const flags: string[] = [];

  for (const [locale, value] of Object.entries(entry.values)) {
    if (value === undefined || value === '') {
      if (locale !== sourceLocale) missing.push(locale);
      continue;
    }
    if (sourceValue !== undefined && locale !== sourceLocale) {
      const pd = placeholderDiff(sourceValue, value);
      if (pd.missing.length || pd.extra.length) placeholderMismatch.push({ locale, ...pd });
      const sLen = sourceValue.length;
      const tLen = value.length;
      if (sLen > 0 && tLen / sLen > threshold) {
        expansionRisk.push({ locale, ratio: tLen / sLen, sourceLen: sLen, targetLen: tLen });
      }
    }
  }

  if (missing.length) flags.push('missing');
  if (placeholderMismatch.length) flags.push('placeholder-mismatch');
  if (expansionRisk.length) flags.push('expansion-risk');
  if (sourceValue === undefined) flags.push('no-source');

  return { key: entry.key, sourceLocale, sourceValue, missing, placeholderMismatch, expansionRisk, flags };
}

export function diffAll(entries: KeyEntry[], sourceLocale: string | undefined, opts: DiffOptions = {}): LocaleDiff[] {
  return entries.map((e) => diffKey(e, sourceLocale, opts));
}
