# Changelog

## 0.1.0

Initial release.

- Locale parsers: JSON, JSONC/JSON5, YAML, PO, XLIFF
- Source-code reference scanner: `t('key')`, `i18n.t('key')`, `$t('key')`, `_('key')`, `translate('key')`, `__('key')` in TS/JS/Vue/Svelte/HTML/MD
- Key→code-reference map with usage counts, per-locale values, source hash and missing flag
- Stale-key detection via source hash vs stored translation hash (`.localequeue/state.json`)
- Locale diff engine: missing locales, placeholder mismatch, expansion-risk ratio
- Prioritized stale-key queue ranked by usage frequency and staleness
- One-click copy (source/target/all-locale), open-in-file, inline grid edit
- Local web UI (Vite + vanilla TS) with queue, diffs and inline-editable grid
- CLI: `scan`, `queue`, `diff`, `copy`, `mark`, `export`, `version`
- CI-friendly JSON export with `--check` gate (`--max-stale`, `--max-missing`, `--max-never-translated`)
- Sample fixture project under `examples/sample-project/`
