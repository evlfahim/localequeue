import { readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { load as yamlLoad } from 'js-yaml';

export type LocaleFormat = 'json' | 'jsonc' | 'yaml' | 'po' | 'xliff';

export interface ParsedLocale {
  path: string;
  locale: string;
  format: LocaleFormat;
  entries: Record<string, string>;
}

export function detectFormat(path: string): LocaleFormat {
  const ext = extname(path).toLowerCase();
  if (ext === '.json') return 'json';
  if (ext === '.jsonc' || ext === '.json5') return 'jsonc';
  if (ext === '.yaml' || ext === '.yml') return 'yaml';
  if (ext === '.po') return 'po';
  if (ext === '.xliff' || ext === '.xlf') return 'xliff';
  throw new Error(`Unsupported locale file extension: ${ext}`);
}

export function localeFromPath(path: string): string {
  const base = basename(path).replace(/\.(json|jsonc|json5|ya?ml|po|xliff|xlf)$/i, '');
  return base;
}

function stripJsonComments(src: string): string {
  let out = '';
  let i = 0;
  let inString = false;
  let escape = false;
  while (i < src.length) {
    const c = src[i];
    const next = src[i + 1];
    if (inString) {
      out += c;
      if (escape) escape = false;
      else if (c === '\\') escape = true;
      else if (c === '"') inString = false;
      i++;
      continue;
    }
    if (c === '"') { inString = true; out += c; i++; continue; }
    if (c === '/' && next === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '/' && next === '*') { i += 2; while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; continue; }
    out += c;
    i++;
  }
  return out;
}

function stripTrailingCommas(src: string): string {
  return src.replace(/,(\s*[}\]])/g, '$1');
}

function flatten(obj: unknown, prefix: string, out: Record<string, string>): void {
  if (obj === null || obj === undefined) return;
  if (typeof obj === 'object' && !Array.isArray(obj)) {
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      const key = prefix ? `${prefix}.${k}` : k;
      flatten(v, key, out);
    }
  } else if (typeof obj === 'string') {
    out[prefix] = obj;
  } else if (typeof obj === 'number' || typeof obj === 'boolean') {
    out[prefix] = String(obj);
  } else if (Array.isArray(obj)) {
    out[prefix] = obj.map((v) => (typeof v === 'string' ? v : JSON.stringify(v))).join('\n');
  }
}

export function parseJsonc(src: string): Record<string, string> {
  const cleaned = stripTrailingCommas(stripJsonComments(src));
  const data = JSON.parse(cleaned);
  const out: Record<string, string> = {};
  flatten(data, '', out);
  return out;
}

export function parseYaml(src: string): Record<string, string> {
  const data = yamlLoad(src);
  const out: Record<string, string> = {};
  flatten(data, '', out);
  return out;
}

export function parseLocaleFile(path: string, format?: LocaleFormat): ParsedLocale {
  const fmt = format ?? detectFormat(path);
  const src = readFileSync(path, 'utf8');
  let entries: Record<string, string>;
  if (fmt === 'json' || fmt === 'jsonc') entries = parseJsonc(src);
  else if (fmt === 'yaml') entries = parseYaml(src);
  else throw new Error(`Parser for format '${fmt}' not implemented yet`);
  return { path, locale: localeFromPath(path), format: fmt, entries };
}

export function parseLocaleDir(dir: string): ParsedLocale[] {
  const files = readdirSync(dir).filter((f) => {
    try { detectFormat(f); return statSync(join(dir, f)).isFile(); } catch { return false; }
  });
  const out: ParsedLocale[] = [];
  for (const f of files) {
    const fmt = detectFormat(f);
    if (fmt === 'po' || fmt === 'xliff') continue;
    out.push(parseLocaleFile(join(dir, f), fmt));
  }
  return out;
}
