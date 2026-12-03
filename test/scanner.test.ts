import { describe, it, expect } from 'vitest';
import { extractReferences } from '../src/core/scanner/index.js';

describe('extractReferences', () => {
  it('finds t(), i18n.t(), $t(), _()', () => {
    const src = `
const a = t('greeting');
const b = i18n.t("farewell");
const c = $t('welcome');
const d = _('bye');
`;
    const refs = extractReferences(src, 'app.ts');
    expect(refs.map(r => r.key)).toEqual(['greeting', 'farewell', 'welcome', 'bye']);
    expect(refs[0].line).toBe(2);
    expect(refs[0].file).toBe('app.ts');
  });
  it('finds backtick keys and skips template placeholders', () => {
    const src = "t(`static.key`)\nt(`dynamic.${x}`)";
    const refs = extractReferences(src, 'f.ts');
    expect(refs.map(r => r.key)).toEqual(['static.key']);
  });
  it('reports line and column', () => {
    const src = "const x = 1;\nconst y = t('key.one');";
    const refs = extractReferences(src, 'f.ts');
    expect(refs[0].line).toBe(2);
    expect(refs[0].column).toBeGreaterThan(1);
    expect(refs[0].snippet).toContain("t('key.one')");
  });
  it('ignores non-call identifiers', () => {
    const src = "const text = 'not a call';\nconst t = 1;";
    expect(extractReferences(src, 'f.ts')).toEqual([]);
  });
});
