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
`localequeue <scan|queue|diff|copy|version>` — see `localequeue help`.
