# LocaleQueue

Local-first i18n queue: maps stale keys, locale diffs and code references into one-click copy/edit actions.

Every translation key is tied to its implementation: LocaleQueue scans your locale files and source code, builds a key→code-reference map, detects stale keys (source text changed since last translation), diffs locales (missing / placeholder mismatch / expansion risk), and ranks everything into a prioritized action queue — with one-click copy and edit actions. No paid services, no network.

## Features

- **Locale parsers** — JSON, JSONC/JSON5, YAML, PO, XLIFF (`src/core/parsers/`)
- **Reference scanner** — finds `t('key')`, `i18n.t('key')`, `$t('key')`, `_('key')`, `translate('key')`, `__('key')` in TS/JS/Vue/Svelte/HTML/MD (`src/core/scanner/`)
- **Key→code-reference map** — usage counts, per-locale values, source hash, missing flag (`src/core/map/`)
- **Stale-key detection** — source hash vs stored translation hash in `.localequeue/state.json`
- **Locale diff engine** — missing locales, placeholder mismatch (`{name}`, `%{name}`, `{{name}}`, `%s`/`%d`), expansion-risk ratio vs source (`src/core/diff/`)
- **Prioritized queue** — stale / never-translated / missing keys ranked by usage frequency + staleness weights (`src/core/queue/`)
- **One-click actions** — copy source/target/all-locale values to clipboard, open key in file, inline grid edit (`src/core/actions/`)
- **CI export** — single JSON report + `--check` gate with `--max-stale` / `--max-missing` / `--max-never-translated` thresholds (`src/core/export/`)
- **Local web UI** — queue, diffs, inline-editable grid (`web/` + `src/server/`)
- **CLI** — `scan`, `queue`, `diff`, `copy`, `mark`, `export`, `version`

## Layout

- `src/core/` — UI-agnostic engine (parsers, scanner, map, diff, queue, actions, export)
- `src/cli/` — CLI entry (`localequeue`)
- `src/server/` — local web server (node:http, serves built UI + `/api/data`)
- `web/` — Vite + vanilla TS frontend
- `test/` — vitest unit tests
- `examples/sample-project/` — fixture project for docs and smoke tests

## Develop

```sh
npm install
npm run build       # tsc → dist/
npm test            # vitest (50 tests)
npm run typecheck
npm run cli -- help
```

## CLI

`localequeue <scan|queue|diff|copy|mark|export|version>` — see `localequeue help`.

```sh
npm run cli -- scan                 # locale/reference counts
npm run cli -- queue --json         # machine-readable queue
npm run cli -- diff --key greeting
npm run cli -- copy --key greeting --mode target --locale de
npm run cli -- mark                 # mark current keys as translated (persists .localequeue/state.json)
npm run cli -- export               # CI-friendly JSON report
npm run cli -- export --check --max-stale 0 --max-missing 0   # CI gate (exit 1 on failure)
```

Global options: `-C/--root <dir>`, `--json`, `--locales-dir`, `--source-dir`, `--source-locale`, `--no-clipboard`, `--open`, `--all`.

## CI export

`localequeue export` emits a single JSON report (version, totals, queue, diffs, grid, locales) suitable for CI. `localequeue export --check --max-stale N --max-missing M --max-never-translated K` exits non-zero when any threshold is exceeded.

## Web UI

```sh
npm run build:web   # build Vite bundle into web/dist
npm run serve       # serve UI + API on http://localhost:4173 (PORT env to change)
```

Open the UI, enter the project root path (or leave blank for cwd), and click Refresh.
The UI shows the stale-key queue, locale diffs (missing / placeholder mismatch / expansion risk), and an inline-editable grid.

`npm run dev` runs the Vite dev server (frontend only).

## Sample project

`examples/sample-project/` is a tiny fixture (en/de/fr locales + a source file) used for docs and smoke tests. See its README for example commands.

## VS Code plugin wrapping guide

The core engine is UI-agnostic TypeScript — the VS Code extension is a thin wrapper around it, not a rewrite.

### Architecture

```
VS Code extension (thin host)
  ├── Tree view      → queue items (stale / never-translated / missing)
  ├── Hover          → translation status + code references for a key
  ├── Code actions   → copy source/target, open in file, mark translated
  └── Status bar     → stale/missing counts
        ↓ imports
src/core (UI-agnostic)
  ├── scanWithMap()  → locales + references + key map (stale detection)
  ├── buildQueue()   → ranked queue
  ├── diffAll()      → per-key locale diffs
  ├── buildGridRows()/applyGridEdit() → grid model
  ├── formatCopyText()/copyToClipboard() → one-click copy
  └── openTargets()/openInFile() → open-in-file
```

### Steps to wrap

1. **Scaffold the extension** — `yo code` (or a minimal `package.json` with `contributes` for a tree view, hover provider, code action provider and status bar item).
2. **Depend on the core** — either import the built `dist/core/index.js` from the extension (`"localequeue": "file:../"` or a published package), or bundle it with esbuild/webpack into the extension's `dist/`.
3. **Tree view** — on activation, run `scanWithMap(workspaceRoot)` + `buildQueue(map.entries)` and render items; refresh on file-watcher events (`locales/**`, source files).
4. **Hover** — register a `HoverProvider` for `t('key')`-style references (or a custom language feature); call `scanWithMap`, find the key entry, and render status (stale/fresh/missing), usage count and the first few code references.
5. **Code actions** — register a `CodeActionProvider`; for a key reference offer: *Copy source*, *Copy target*, *Open in file*, *Mark translated* (`markTranslated` + persist state).
6. **Status bar** — show `⚠ N stale · M missing` from the queue totals; click to focus the tree view.
7. **Keep the core pure** — the extension owns all VS Code APIs (`vscode.window`, `vscode.workspace`, `vscode.commands`); the core stays free of `vscode` imports so it remains testable via CLI and the web UI.

### Example extension skeleton

```ts
import * as vscode from 'vscode';
import { scanWithMap, buildQueue, diffAll, formatCopyText, copyToClipboard, markTranslated } from 'localequeue';

export function activate(context: vscode.ExtensionContext) {
  const tree = vscode.window.createTreeView('localequeue.queue', { treeDataProvider: new QueueProvider() });
  context.subscriptions.push(tree);

  context.subscriptions.push(vscode.languages.registerHoverProvider('*', new LocaleHoverProvider()));
  context.subscriptions.push(vscode.languages.registerCodeActionsProvider({ scheme: 'file' }, new LocaleCodeActionProvider()));
}
```

### What the plugin adds beyond the CLI/web UI

- Inline decorations and hover directly on `t('key')` call sites
- One-click copy/edit from the editor without leaving the file
- Tree view + status bar for a persistent, glanceable queue
- The same core engine means CLI, web UI and the plugin always agree on stale/diff/queue results

## License

MIT
