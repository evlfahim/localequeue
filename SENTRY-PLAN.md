# LocaleQueue

> A local-first i18n queue that maps stale keys, locale diffs and code references into one-click copy/edit actions, so every translation is tied to its implementation.

Task: LocaleQueue: local-first i18n queue that maps stale keys, locale diffs and code references into one-click copy/edit actions; better than localization tools by tying every key to implementation, later a VS Code plugin #i18n #vscode #web _(idea from Jarvis)_

## Why it is better than what exists
- Sherlock: no code-reference mapping or queue of stale keys, only inline decorations and hover
- translate-i18n-vscode: AI-translation focused, no local-first queue tying keys to code
- i18ntk-vscode: broad diagnostics but no prioritized action queue or one-click copy/edit workflow
- vscode-extension-i18n-helper: hover-only, no queue, no diffs, no edit actions

## Features
- Scan locale files (JSON/JSONC/YAML/PO/XLIFF) and source code to build a key→code-reference map
- Stale-key queue: keys whose source text changed since last translation, ranked by usage frequency
- Locale diff view: per-key diffs across locales with missing/placeholder/expansion flags
- One-click copy: copy source, target, or all-locale values for a key to clipboard
- One-click edit: open key in locale file or inline-edit in a grid view
- Hover/inline decorations showing translation status and code references
- CLI + local web UI (no paid services) with JSON export for CI
- VS Code plugin wrapper around the same core engine

## Stack
TypeScript/Node core engine (locale parser, reference scanner, diff/queue logic) with a local web UI (Vite + vanilla TS or React); no paid services

## Becoming a plugin
VS Code extension wraps the same TypeScript core via a thin extension host (tree view, hover, code actions); core stays UI-agnostic and testable via CLI

## Steps
- [x] 1. Scaffold npm project with TypeScript, vitest, and a src/core + src/cli layout
- [x] 2. Implement locale file parsers (JSON/JSONC/YAML) with unit tests
- [x] 3. Implement source-code reference scanner (t('key'), i18n.t, $t, _()) with unit tests
- [x] 4. Build key→code-reference map and stale-key detection (source hash vs stored translation hash)
- [x] 5. Implement locale diff engine (missing, placeholder mismatch, expansion risk) with unit tests
- [x] 6. Build the queue: rank stale keys by usage frequency and staleness, output JSON
- [x] 7. Implement one-click copy/edit actions (clipboard copy, open-in-file, inline grid edit)
- [x] 8. Build local web UI (Vite) showing queue, diffs, and grid; wire to core engine
- [x] 9. Add CLI commands: scan, queue, diff, copy
- [x] 10. Add CI-friendly JSON export and a sample fixture project
- [x] 11. Write README with run instructions and VS Code plugin wrapping guide
- [x] 12. Implement PO and XLIFF parsers (or drop the promise) and make parseLocaleDir include .po/.xlf/.xliff
- [x] 13. Make the server pass the same sourceLocale default (e.g. 'en' when present) as the CLI
- [x] 14. Handle EADDRINUSE and invalid root with clean error messages and non-500 responses
- [x] 15. Extend export --check to gate on never-translated keys (or document the gap)
