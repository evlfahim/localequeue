import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import type { KeyReference } from '../index.js';

const SOURCE_EXTS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.vue', '.svelte', '.html', '.md']);
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'out', '.next', 'coverage']);

// Matches t('key'), i18n.t("key"), $t('key'), _('key'), t(`key`)
const CALL_RE = /(?:^|[^\w$])(?:t|i18n\.t|\$t|_|translate|__)\s*\(\s*(['"`])([^'"`]+)\1/gm;

export function extractReferences(src: string, file: string): KeyReference[] {
  const refs: KeyReference[] = [];
  const lines = src.split('\n');
  let offset = 0;
  const lineStarts: number[] = [];
  for (const line of lines) { lineStarts.push(offset); offset += line.length + 1; }
  CALL_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = CALL_RE.exec(src)) !== null) {
    const key = m[2];
    if (!key || key.includes('${')) continue;
    const pos = m.index + 1;
    let line = 0;
    for (let i = 0; i < lineStarts.length; i++) { if (lineStarts[i] <= pos) line = i; else break; }
    const col = pos - lineStarts[line];
    refs.push({ key, file, line: line + 1, column: col + 1, snippet: lines[line].trim() });
  }
  return refs;
}

function walk(dir: string, out: string[]): void {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const p = join(dir, entry);
    let st;
    try { st = statSync(p); } catch { continue; }
    if (st.isDirectory()) { try { walk(p, out); } catch { /* skip unreadable dir */ } }
    else if (SOURCE_EXTS.has(extname(entry).toLowerCase())) out.push(p);
  }
}

export function scanSources(root: string): KeyReference[] {
  const files: string[] = [];
  walk(root, files);
  const refs: KeyReference[] = [];
  for (const f of files) {
    let src: string;
    try { src = readFileSync(f, 'utf8'); } catch { continue; }
    const rel = relative(root, f);
    for (const r of extractReferences(src, rel)) refs.push(r);
  }
  return refs;
}
