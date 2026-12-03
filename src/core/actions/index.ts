import { execFile } from 'node:child_process';
import { platform } from 'node:os';
import type { KeyEntry } from '../map/index.js';

export type CopyMode = 'source' | 'target' | 'all';

export interface CopyOptions {
  sourceLocale?: string;
  targetLocale?: string;
}

/** Pure formatter: build the text to copy for a key. */
export function formatCopyText(entry: KeyEntry, mode: CopyMode, opts: CopyOptions = {}): string {
  const sourceLocale = opts.sourceLocale ?? Object.keys(entry.values)[0];
  if (mode === 'source') {
    return entry.values[sourceLocale] ?? '';
  }
  if (mode === 'target') {
    const target = opts.targetLocale ?? Object.keys(entry.values).find((l) => l !== sourceLocale);
    return target ? (entry.values[target] ?? '') : '';
  }
  const lines: string[] = [];
  for (const [locale, value] of Object.entries(entry.values)) {
    lines.push(`${locale}: ${value ?? '(missing)'}`);
  }
  return lines.join('\n');
}

export interface GridRow {
  key: string;
  usageCount: number;
  stale: boolean;
  missing: boolean;
  values: Record<string, string | undefined>;
}

export function buildGridRows(entries: KeyEntry[]): GridRow[] {
  return entries.map((e) => ({
    key: e.key,
    usageCount: e.usageCount,
    stale: e.stale,
    missing: e.missing,
    values: { ...e.values },
  }));
}

/** Pure: return a new entries array with one cell edited. */
export function applyGridEdit(entries: KeyEntry[], key: string, locale: string, value: string): KeyEntry[] {
  return entries.map((e) => {
    if (e.key !== key) return e;
    return { ...e, values: { ...e.values, [locale]: value } };
  });
}

export interface OpenTarget {
  file: string;
  line: number;
  column: number;
}

/** Pure: where to open the key (first reference, else first locale file). */
export function openTargets(entry: KeyEntry): OpenTarget[] {
  return entry.references.map((r) => ({ file: r.file, line: r.line, column: r.column }));
}

export type ClipboardRunner = (cmd: string, args: string[], input: string) => Promise<void>;

function defaultRunner(): ClipboardRunner {
  const plat = platform();
  if (plat === 'darwin') return (cmd, args, input) => run(cmd, args, input);
  if (plat === 'win32') return (cmd, args, input) => run(cmd, args, input);
  return (cmd, args, input) => run(cmd, args, input);
}

function run(cmd: string, args: string[], input: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = execFile(cmd, args, (err) => (err ? reject(err) : resolve()));
    child.stdin?.write(input);
    child.stdin?.end();
  });
}

/** Copy text to the system clipboard. Returns true on success. */
export async function copyToClipboard(text: string, runner?: ClipboardRunner): Promise<boolean> {
  const plat = platform();
  const r = runner ?? defaultRunner();
  try {
    if (plat === 'darwin') await r('pbcopy', [], text);
    else if (plat === 'win32') await r('clip', [], text);
    else await r('xclip', ['-selection', 'clipboard'], text);
    return true;
  } catch {
    // Fallback: try xsel
    try {
      if (plat !== 'darwin' && plat !== 'win32') await r('xsel', ['--clipboard', '--input'], text);
      return true;
    } catch {
      return false;
    }
  }
}

export type OpenRunner = (target: OpenTarget) => Promise<void>;

/** Open a file location with the OS default opener. */
export async function openInFile(target: OpenTarget, runner?: OpenRunner): Promise<boolean> {
  const plat = platform();
  const r = runner ?? (async (t: OpenTarget) => {
    const cmd = plat === 'darwin' ? 'open' : plat === 'win32' ? 'cmd' : 'xdg-open';
    const args = plat === 'win32' ? ['/c', 'start', '', t.file] : [t.file];
    await run(cmd, args, '');
  });
  try {
    await r(target);
    return true;
  } catch {
    return false;
  }
}
