interface QueueItem { key: string; status: string; usageCount: number; score: number; reasons: string[]; stale: boolean; missing: boolean; }
interface Diff { key: string; sourceValue?: string; missing: string[]; placeholderMismatch: { locale: string; missing: string[]; extra: string[] }[]; expansionRisk: { locale: string; ratio: number }[]; flags: string[]; }
interface GridRow { key: string; usageCount: number; stale: boolean; missing: boolean; values: Record<string, string | undefined>; }
interface Entry { key: string; references: { file: string; line: number; column: number; snippet: string }[]; usageCount: number; values: Record<string, string | undefined>; stale: boolean; missing: boolean; }
interface Data { root: string; sourceLocale?: string; locales: string[]; queue: { items: QueueItem[]; totals: Record<string, number> }; diffs: Diff[]; grid: GridRow[]; entries: Entry[]; }

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

async function load() {
  const root = ($('root') as HTMLInputElement).value.trim();
  const qs = root ? `?root=${encodeURIComponent(root)}` : '';
  const res = await fetch(`/api/data${qs}`);
  const data: Data = await res.json();
  if ((data as any).error) { $('queue-summary').textContent = 'Error: ' + (data as any).error; return; }
  render(data);
}

function render(d: Data) {
  const t = d.queue.totals;
  $('queue-summary').innerHTML = `<span>total ${t.total}</span><span class="stale">stale ${t.stale}</span><span class="never">never ${t.neverTranslated}</span><span class="missing">missing ${t.missing}</span><span class="fresh">fresh ${t.fresh}</span>`;
  const list = $('queue-list');
  list.innerHTML = '';
  for (const item of d.queue.items) {
    const li = document.createElement('li');
    li.className = `item ${item.status}`;
    li.innerHTML = `<div class="item-head"><code>${esc(item.key)}</code><span class="badge">${item.status}</span></div>
      <div class="meta">score ${item.score.toFixed(1)} · used ${item.usageCount}x · ${item.reasons.map(esc).join(', ')}</div>`;
    li.addEventListener('click', () => showDiff(item.key, d));
    list.appendChild(li);
  }
  renderDiffs(d);
  renderGrid(d);
}

function renderDiffs(d: Data) {
  const wrap = $('diff-list');
  wrap.innerHTML = '';
  const withFlags = d.diffs.filter((x) => x.flags.length);
  if (!withFlags.length) { wrap.innerHTML = '<p class="empty">No diffs — all locales look consistent.</p>'; return; }
  for (const diff of withFlags) {
    const div = document.createElement('div');
    div.className = 'diff-item';
    const flags = diff.flags.map((f) => `<span class="flag">${esc(f)}</span>`).join(' ');
    const missing = diff.missing.length ? `<div>missing: ${diff.missing.map(esc).join(', ')}</div>` : '';
    const pm = diff.placeholderMismatch.map((m) => `<div>${esc(m.locale)}: missing ${m.missing.join(',') || '—'} / extra ${m.extra.join(',') || '—'}</div>`).join('');
    const er = diff.expansionRisk.map((r) => `<div>${esc(r.locale)}: ${r.ratio.toFixed(2)}x expansion</div>`).join('');
    div.innerHTML = `<div class="diff-head"><code>${esc(diff.key)}</code> ${flags}</div>${missing}${pm}${er}`;
    wrap.appendChild(div);
  }
}

function renderGrid(d: Data) {
  const wrap = $('grid-wrap');
  const locales = d.locales;
  const table = document.createElement('table');
  table.innerHTML = `<thead><tr><th>key</th><th>usage</th>${locales.map((l) => `<th>${esc(l)}</th>`).join('')}</tr></thead>`;
  const tbody = document.createElement('tbody');
  for (const row of d.grid) {
    const tr = document.createElement('tr');
    if (row.stale) tr.classList.add('stale');
    if (row.missing) tr.classList.add('missing');
    tr.innerHTML = `<td><code>${esc(row.key)}</code></td><td>${row.usageCount}</td>${locales.map((l) => `<td><input data-key="${esc(row.key)}" data-locale="${esc(l)}" value="${esc(row.values[l] ?? '')}" /></td>`).join('')}`;
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  wrap.innerHTML = '';
  wrap.appendChild(table);
  wrap.querySelectorAll<HTMLInputElement>('input').forEach((inp) => {
    inp.addEventListener('change', () => {
      // local-only edit; core applyGridEdit is used by CLI/tests
      inp.closest('tr')?.classList.add('edited');
    });
  });
}

function showDiff(key: string, d: Data) {
  const diff = d.diffs.find((x) => x.key === key);
  const entry = d.entries.find((e) => e.key === key);
  if (!diff || !entry) return;
  const refs = entry.references.slice(0, 5).map((r) => `${r.file}:${r.line}`).join(', ');
  alert(`${key}\n\nreferences: ${refs || '(none)'}\n\n${diff.flags.join(', ') || 'no flags'}`);
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
}

$('refresh').addEventListener('click', load);
($('root') as HTMLInputElement).addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Enter') load(); });
($('root') as HTMLInputElement).value = localStorage.getItem('lq-root') ?? '';
$('refresh').addEventListener('click', () => localStorage.setItem('lq-root', ($('root') as HTMLInputElement).value));
load();
