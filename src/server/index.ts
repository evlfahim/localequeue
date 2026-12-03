import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scan, scanWithMap, buildQueue, diffAll, buildGridRows, formatCopyText } from '../core/index.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const ROOT = join(__dirname, '..', '..');
const WEB_DIST = join(ROOT, 'web', 'dist');
const PORT = Number(process.env.PORT ?? 4173);

const MIME: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
};

function send(res: import('node:http').ServerResponse, status: number, body: string, type = 'application/json') {
  res.writeHead(status, { 'content-type': type, 'access-control-allow-origin': '*' });
  res.end(body);
}

async function handleApi(url: URL, res: import('node:http').ServerResponse) {
  const root = url.searchParams.get('root') ?? process.cwd();
  let sourceLocale = url.searchParams.get('sourceLocale') ?? undefined;
  try {
    if (!sourceLocale) {
      const { locales } = scan(root, {});
      if (locales.some((l) => l.locale === 'en')) sourceLocale = 'en';
    }
    const { map } = scanWithMap(root, { sourceLocale });
    const queue = buildQueue(map.entries, { actionableOnly: false });
    const diffs = diffAll(map.entries, map.sourceLocale);
    const grid = buildGridRows(map.entries);
    const locales = [...new Set(map.entries.flatMap((e) => Object.keys(e.values)))];
    send(res, 200, JSON.stringify({
      root,
      sourceLocale: map.sourceLocale,
      locales,
      queue,
      diffs,
      grid,
      entries: map.entries,
    }));
  } catch (err) {
    send(res, 500, JSON.stringify({ error: String(err) }));
  }
}

async function handleStatic(pathname: string, res: import('node:http').ServerResponse) {
  let p = normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  if (p === '/' || p === '\\') p = '/index.html';
  const file = join(WEB_DIST, p);
  try {
    const data = await readFile(file);
    send(res, 200, data.toString('utf8'), MIME[extname(file)] ?? 'application/octet-stream');
  } catch {
    // SPA fallback
    try {
      const data = await readFile(join(WEB_DIST, 'index.html'));
      send(res, 200, data.toString('utf8'), 'text/html');
    } catch {
      send(res, 404, 'Not found (run `npm run build:web` first)', 'text/plain');
    }
  }
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  if (url.pathname.startsWith('/api/')) return handleApi(url, res);
  return handleStatic(url.pathname, res);
}).listen(PORT, () => {
  console.log(`LocaleQueue web UI on http://localhost:${PORT}`);
});
