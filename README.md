# LocaleQueue

**Local-first i18n queue: every translation key tied to its implementation.**

LocaleQueue scans your locale files and source code, builds a key→code-reference map, detects stale keys, diffs locales, and ranks everything into a prioritized action queue — with one-click copy and edit actions. No paid services, no network.

![LocaleQueue desktop](docs/screenshots/desktop.png)

![LocaleQueue mobile](docs/screenshots/mobile.png)

## Why LocaleQueue?

| Tool | Code-reference mapping | Stale-key queue | Locale diffs | One-click copy/edit | Local-first |
| --- | --- | --- | --- | --- | --- |
| Sherlock | — | — | — | — | ✓ |
| translate-i18n-vscode | — | — | — | — | ✓ |
| i18ntk-vscode | partial | — | partial | — | ✓ |
| vscode-extension-i18n-helper | — | — | — | — | ✓ |
| **LocaleQueue** | ✓ | ✓ | ✓ | ✓ | ✓ |

- **Sherlock** — inline decorations and hover only; no code-reference map or stale-key queue.
- **translate-i18n-vscode** — AI-translation focused; no local-first queue tying keys to code.
- **i18ntk-vscode** — broad diagnostics, but no prioritized action queue or one-click copy/edit workflow.
- **vscode-extension-i18n-helper** — hover-only; no queue, no diffs, no edit actions.

## Features

- **Locale parsers** — JSON, JSONC/JSON5, YAML, PO, XLIFF
- **Reference scanner** — finds `t('key')`, `i18n.t('key')`, `$t('key')`, `_('key')`, `translate('key')`, `__('key')` in TS/JS/Vue/Svelte/HTML/MD
- **Key→code-reference map** — usage counts, per-locale values, source hash, missing flag
- **Stale-key detection** — source hash vs stored translation hash in `.localequeue/state.json`
- **Locale diff engine** — missing locales, placeholder mismatch (`{name}`, `%{name}`, `{{name}}`, `%s`/`%d`), expansion-risk ratio vs source
- **Prioritized queue** — stale / never-translated / missing keys ranked by usage frequency + staleness weights
- **One-click actions** — copy source/target/all-locale values to clipboard, open key in file, inline grid edit
- **CI export** — single JSON report + `--check` gate with `--max-stale` / `--max-missing` / `--max-never-translated` thresholds
- **Local web UI** — queue, diffs, inline-editable grid
- **CLI** — `scan`, `queue`, `diff`, `copy`, `mark`, `export`, `version`

## Install

```sh
npm install
npm run build        # tsc → dist/
```

Requires Node.js ≥ 20.

## Run

```sh
# CLI
npm run cli -- scan                 # locale/reference counts
npm run cli -- queue --json         # machine-readable queue
npm run cli -- diff --key greeting
npm run cli -- copy --key greeting --mode target --locale de
npm run cli -- mark                 # mark current keys as translated
npm run cli -- export               # CI-friendly JSON report
npm run cli -- export --check --max-stale 0 --max-missing 0

# Web UI
npm run build:web
npm run serve                       # http://localhost:4173 (PORT env to change)
```

Global options: `-C/--root <dir>`, `--json`, `--locales-dir`, `--source-dir`, `--source-locale`, `--no-clipboard`, `--open`, `--all`.

## Tests

```sh
npm test            # vitest
npm run typecheck   # tsc --noEmit
```

## Layout

- `src/core/` — UI-agnostic engine (parsers, scanner, map, diff, queue, actions, export)
- `src/cli/` — CLI entry (`localequeue`)
- `src/server/` — local web server (node:http, serves built UI + `/api/data`)
- `web/` — Vite + vanilla TS frontend
- `test/` — vitest unit tests
- `examples/sample-project/` — fixture project for docs and smoke tests

## CI export

`localequeue export` emits a single JSON report (version, totals, queue, diffs, grid, locales) suitable for CI. `localequeue export --check --max-stale N --max-missing M --max-never-translated K` exits non-zero when any threshold is exceeded.

## VS Code plugin

The core engine is UI-agnostic TypeScript — the VS Code extension is a thin wrapper, not a rewrite.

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

Steps: scaffold the extension (`yo code`), depend on the built core (`"localequeue": "file:../"` or bundle with esbuild), then wire a tree view, hover provider, code action provider and status bar item to the core functions above. Keep the core free of `vscode` imports so it stays testable via CLI and the web UI.

## License

MIT
