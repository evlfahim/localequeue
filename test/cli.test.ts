import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let root: string;
const CLI = ['tsx', 'src/cli/index.ts'];

function run(args: string[]): string {
  return execFileSync('npx', [...CLI, ...args, '-C', root], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'lq-cli-'));
  mkdirSync(join(root, 'locales'));
  mkdirSync(join(root, 'src'));
  writeFileSync(join(root, 'locales', 'en.json'), JSON.stringify({ greeting: 'Hello {name}', farewell: 'Goodbye' }));
  writeFileSync(join(root, 'locales', 'de.json'), JSON.stringify({ greeting: 'Hallo {name}' }));
  writeFileSync(join(root, 'src', 'app.ts'), "const a = t('greeting');\nconst b = t('farewell');\n");
});

afterAll(() => rmSync(root, { recursive: true, force: true }));

describe('CLI', () => {
  it('scan prints locale and reference counts', () => {
    const out = run(['scan']);
    expect(out).toContain('Locales: 2');
    expect(out).toContain('References: 2');
  });

  it('queue prints actionable items', () => {
    const out = run(['queue']);
    expect(out).toContain('never-translated');
  });

  it('queue --json emits parseable JSON', () => {
    const out = run(['queue', '--json']);
    const parsed = JSON.parse(out);
    expect(parsed.totals).toBeDefined();
    expect(Array.isArray(parsed.items)).toBe(true);
  });

  it('diff reports missing locale', () => {
    const out = run(['diff']);
    expect(out).toContain('farewell');
    expect(out).toContain('missing: de');
  });

  it('copy prints source text with --no-clipboard', () => {
    const out = run(['copy', '--key', 'greeting', '--mode', 'source', '--no-clipboard']);
    expect(out.trim()).toBe('Hello {name}');
  });

  it('mark then queue shows fresh', () => {
    run(['mark']);
    const out = run(['queue']);
    expect(out).not.toMatch(/^\[never-translated\]/m);
  });

  it('version prints version', () => {
    const out = run(['version']);
    expect(out.trim()).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
