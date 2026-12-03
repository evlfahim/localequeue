# LocaleQueue

Local-first i18n queue: maps stale keys, locale diffs and code references into one-click copy/edit actions.

## Layout
- `src/core/` — UI-agnostic engine (parsers, scanner, diff/queue)
- `src/cli/` — CLI entry (`localequeue`)
- `test/` — vitest unit tests

## Develop
```sh
npm install
npm run build
npm test
npm run cli -- help
```

## CLI
`localequeue <scan|queue|diff|copy|mark|version>` — see `localequeue help`.

```sh
npm run cli -- scan                 # locale/reference counts
npm run cli -- queue --json         # machine-readable queue
npm run cli -- diff --key greeting
npm run cli -- copy --key greeting --mode target --locale de
npm run cli -- mark                 # mark current keys as translated
```

Global options: `-C/--root <dir>`, `--json`, `--locales-dir`, `--source-dir`, `--source-locale`, `--no-clipboard`, `--open`, `--all`.

## Web UI

```sh
npm run build:web   # build Vite bundle into web/dist
npm run serve       # serve UI + API on http://localhost:4173 (PORT env to change)
```

Open the UI, enter the project root path (or leave blank for cwd), and click Refresh.
The UI shows the stale-key queue, locale diffs (missing / placeholder mismatch / expansion risk), and an inline-editable grid.

`npm run dev` runs the Vite dev server (frontend only).
