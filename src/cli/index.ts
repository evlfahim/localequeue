#!/usr/bin/env node
import {
  CORE_VERSION, scan, scanWithMap, queue, queueToJSON, diffAll,
  formatCopyText, copyToClipboard, openTargets, openInFile, markTranslated,
  exportToJSON, exportCheck,
} from '../core/index.js';
import type { KeyEntry } from '../core/index.js';

interface CliArgs {
  cmd: string;
  root: string;
  json: boolean;
  localesDir?: string;
  sourceDir?: string;
  sourceLocale?: string;
  key?: string;
  mode?: 'source' | 'target' | 'all';
  locale?: string;
  noClipboard?: boolean;
  open?: boolean;
  mark?: boolean;
  actionableOnly?: boolean;
  check?: boolean;
  maxStale?: number;
  maxMissing?: number;
  maxNeverTranslated?: number;
}

function parseArgs(argv: string[]): CliArgs {
  const out: CliArgs = { cmd: argv[0] ?? 'help', root: process.cwd(), json: false };
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === '--json') out.json = true;
    else if (a === '--root' || a === '-C') out.root = next() ?? out.root;
    else if (a === '--locales-dir') out.localesDir = next();
    else if (a === '--source-dir') out.sourceDir = next();
    else if (a === '--source-locale') out.sourceLocale = next();
    else if (a === '--key' || a === '-k') out.key = next();
    else if (a === '--mode' || a === '-m') {
      const v = next();
      if (v !== 'source' && v !== 'target' && v !== 'all') throw new Error(`Invalid --mode: ${v}`);
      out.mode = v;
    } else if (a === '--locale' || a === '-l') out.locale = next();
    else if (a === '--no-clipboard') out.noClipboard = true;
    else if (a === '--open') out.open = true;
    else if (a === '--mark') out.mark = true;
    else if (a === '--all') out.actionableOnly = false;
    else if (a === '--check') out.check = true;
    else if (a === '--max-stale') out.maxStale = Number(next());
    else if (a === '--max-missing') out.maxMissing = Number(next());
    else if (a === '--max-never-translated') out.maxNeverTranslated = Number(next());
    else if (a === '--help' || a === '-h') out.cmd = 'help';
    else throw new Error(`Unknown option: ${a}`);
  }
  return out;
}

const HELP = `localequeue ${CORE_VERSION}
Usage: localequeue <command> [options]
Commands:
  scan    Scan locale files and source code
  queue   Show stale-key queue (ranked by usage)
  diff    Show per-key locale diffs
  copy    Copy a key value to clipboard (or print)
  mark    Mark current keys as translated (updates .localequeue/state.json)
  export  CI-friendly JSON export (or --check gate)
  version Print version
Options:
  -C, --root <dir>        Project root (default: cwd)
  --json                  Machine-readable JSON output
  --locales-dir <dir>     Locale files directory (default: <root>/locales)
  --source-dir <dir>      Source directory (default: root)
  --source-locale <l>     Source locale (default: first locale)
  --key <key>             Key for copy/mark
  --mode <m>              copy mode: source|target|all (default: target)
  --locale <l>            Target locale for copy
  --no-clipboard          Print instead of copying to clipboard
  --open                  Open first code reference in editor
  --all                   queue: include fresh keys
  --check                 export: run CI gate instead of printing JSON
  --max-stale <n>         export --check: fail if stale keys exceed n
  --max-missing <n>       export --check: fail if missing keys exceed n
  --max-never-translated <n>  export --check: fail if never-translated keys exceed n
  --mark                  mark current keys as translated
`;

function findEntry(entries: KeyEntry[], key: string): KeyEntry | undefined {
  return entries.find((e) => e.key === key);
}

async function main() {
  let cli: CliArgs;
  try {
    cli = parseArgs(process.argv.slice(2));
  } catch (e) {
    console.error((e as Error).message);
    process.exit(2);
  }

  if (cli.cmd === 'help') { console.log(HELP); return; }
  if (cli.cmd === 'version' || cli.cmd === '--version' || cli.cmd === '-v') { console.log(CORE_VERSION); return; }

  const { existsSync, statSync } = await import('node:fs');
  if (!existsSync(cli.root)) { console.error(`Error: root path does not exist: ${cli.root}`); process.exit(1); }
  if (!statSync(cli.root).isDirectory()) { console.error(`Error: root path is not a directory: ${cli.root}`); process.exit(1); }

  const opts = { localesDir: cli.localesDir, sourceDir: cli.sourceDir, sourceLocale: cli.sourceLocale };
  // Default source locale: 'en' if present, else first locale (core default)
  if (!cli.sourceLocale) {
    const { locales } = scan(cli.root, opts);
    if (locales.some((l) => l.locale === 'en')) opts.sourceLocale = 'en';
  }

  if (cli.cmd === 'scan') {
    const result = scan(cli.root, opts);
    const map = scanWithMap(cli.root, opts).map;
    if (cli.json) {
      console.log(JSON.stringify({ locales: result.locales.map((l) => ({ path: l.path, locale: l.locale, format: l.format, keys: Object.keys(l.entries).length })), references: result.references.length, keys: map.entries.length }, null, 2));
    } else {
      console.log(`Locales: ${result.locales.length}`);
      for (const l of result.locales) console.log(`  ${l.locale} (${l.format}): ${Object.keys(l.entries).length} keys  ${l.path}`);
      console.log(`References: ${result.references.length}`);
      console.log(`Unique keys: ${map.entries.length}`);
    }
    return;
  }

  if (cli.cmd === 'queue') {
    const result = queue(cli.root, { ...opts, actionableOnly: cli.actionableOnly });
    if (cli.json) { console.log(queueToJSON(result)); return; }
    console.log(`Queue: ${result.totals.stale} stale, ${result.totals.neverTranslated} never-translated, ${result.totals.missing} missing (${result.totals.total} total)`);
    for (const item of result.items) {
      console.log(`[${item.status}] ${item.key}  usage=${item.usageCount} score=${item.score.toFixed(1)}  ${item.reasons.join(',')}`);
    }
    return;
  }

  if (cli.cmd === 'diff') {
    const { map } = scanWithMap(cli.root, opts);
    const diffs = diffAll(map.entries, map.sourceLocale);
    const filtered = cli.key ? diffs.filter((d) => d.key === cli.key) : diffs;
    if (cli.json) { console.log(JSON.stringify(filtered, null, 2)); return; }
    for (const d of filtered) {
      const flagStr = d.flags.length ? d.flags.join(',') : 'ok';
      console.log(`${d.key}  [${flagStr}]`);
      if (d.missing.length) console.log(`  missing: ${d.missing.join(', ')}`);
      for (const p of d.placeholderMismatch) console.log(`  placeholder mismatch (${p.locale}): missing=${p.missing.join(',')} extra=${p.extra.join(',')}`);
      for (const e of d.expansionRisk) console.log(`  expansion risk (${e.locale}): ${e.ratio.toFixed(2)}x (${e.sourceLen}→${e.targetLen})`);
    }
    return;
  }

  if (cli.cmd === 'copy') {
    if (!cli.key) { console.error('copy requires --key <key>'); process.exit(2); }
    const { map } = scanWithMap(cli.root, opts);
    const entry = findEntry(map.entries, cli.key);
    if (!entry) { console.error(`Key not found: ${cli.key}`); process.exit(1); }
    const mode = cli.mode ?? 'target';
    const text = formatCopyText(entry, mode, { sourceLocale: map.sourceLocale, targetLocale: cli.locale });
    if (cli.open) {
      const targets = openTargets(entry);
      if (targets.length) await openInFile(targets[0]);
    }
    if (cli.noClipboard) { console.log(text); return; }
    const ok = await copyToClipboard(text);
    if (ok) console.log(`Copied ${mode} for "${cli.key}" to clipboard`);
    else { console.error('Clipboard unavailable; printing instead:'); console.log(text); }
    return;
  }

  if (cli.cmd === 'mark') {
    const { map } = scanWithMap(cli.root, opts);
    const entries = cli.key ? map.entries.filter((e) => e.key === cli.key) : map.entries;
    if (!entries.length) { console.error('No matching keys'); process.exit(1); }
    markTranslated(cli.root, entries);
    console.log(`Marked ${entries.length} key(s) as translated`);
    return;
  }

  if (cli.cmd === 'export') {
    if (cli.check) {
      const { code, report, failures } = exportCheck(cli.root, { ...opts, maxStale: cli.maxStale, maxMissing: cli.maxMissing, maxNeverTranslated: cli.maxNeverTranslated });
      if (cli.json) { console.log(JSON.stringify({ code, failures, report }, null, 2)); }
      else {
        if (failures.length) console.error('FAIL: ' + failures.join('; '));
        else console.log('OK: within thresholds');
        console.log(`stale=${report.totals.stale} missing=${report.totals.missing} never-translated=${report.totals.neverTranslated} keys=${report.totals.keys}`);
      }
      process.exit(code);
    }
    console.log(exportToJSON(cli.root, opts));
    return;
  }

  console.error(`Unknown command: ${cli.cmd}`);
  process.exit(1);
}

main().catch((e) => {
  const msg = (e as Error).message ?? String(e);
  console.error(`Error: ${msg}`);
  process.exit(1);
});
