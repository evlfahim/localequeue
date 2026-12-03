# Sample project

A tiny fixture used by LocaleQueue docs and tests.

- `locales/en.json` — source locale
- `locales/de.json` — missing `settings.title` and `errors.notFound`
- `locales/fr.json` — missing `errors.notFound`
- `src/app.ts` — references every key

Try:

```sh
npm run cli -- scan -C examples/sample-project
npm run cli -- queue -C examples/sample-project
npm run cli -- diff -C examples/sample-project
npm run cli -- export -C examples/sample-project
npm run cli -- export --check -C examples/sample-project --max-stale 5
```
