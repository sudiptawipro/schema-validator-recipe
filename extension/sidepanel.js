import { clipRecipe } from './lib/clip.js';
import { validateRecipe } from './lib/validate.bundle.js';
import { formatCost } from './lib/pricing.js';
import { RECIPE_SCHEMA, UNITS, GEMINI_DROPS } from './lib/schema.js';
import { extractJson } from './lib/semantic.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};
const clear = (node) => { node.replaceChildren(); return node; };
const tick = (b) => (b ? '✓' : '✗');

// Plain-language names for the internal validation stages.
const STAGE_LABELS = {
  transport: 'network error',
  parse: 'invalid JSON',
  schema: 'schema mismatch',
  semantic: 'logic error'
};
const fmtStages = (counts) => {
  const parts = Object.entries(counts ?? {}).map(([s, n]) => `${STAGE_LABELS[s] ?? s} ×${n}`);
  return parts.length ? parts.join(', ') : '—';
};

const PANELS = ['clip', 'hood', 'benchmark'];
const PRACTICE_PAGES = [
  { file: '00-synthetic-clean.txt', label: 'Clean recipe' },
  { file: '00-synthetic-ranges.txt', label: 'Ranges & fractions' },
  { file: '00-synthetic-not-a-recipe.txt', label: 'Not a recipe' }
];

// The four-stage path every reply walks. Mirrors clip.js's attempt stages.
const PIPELINE = [
  { key: 'transport', label: 'Response' },
  { key: 'parse', label: 'Parse JSON' },
  { key: 'schema', label: 'Schema' },
  { key: 'semantic', label: 'Semantics' }
];

let session = [];
let currentRecipe = null; // first valid recipe of the last clip, for Copy/Download

function showTab(name) {
  for (const p of PANELS) {
    $(`panel-${p}`).hidden = p !== name;
    $(`tab-${p}`).setAttribute('aria-selected', String(p === name));
  }
}
PANELS.forEach((p) => $(`tab-${p}`).addEventListener('click', () => showTab(p)));

$('open-options').addEventListener('click', (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

for (const link of document.querySelectorAll('.qlink')) {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: link.dataset.url });
  });
}

// Copy / Download live inside the (dynamically built) result hero.
document.addEventListener('click', (e) => {
  const act = e.target?.dataset?.act;
  if (!act || !currentRecipe) return;
  if (act === 'copy') {
    navigator.clipboard.writeText(JSON.stringify(currentRecipe, null, 2));
    e.target.textContent = 'Copied ✓';
    setTimeout(() => { e.target.textContent = 'Copy JSON'; }, 1200);
  }
  if (act === 'download') downloadRecipe();
});

function downloadRecipe() {
  const blob = new Blob([JSON.stringify(currentRecipe, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${currentRecipe.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

async function settings() {
  return chrome.storage.local.get({ apiKey: '', models: [], pricing: {} });
}

async function loadModels() {
  const { models } = await settings();
  const line = $('compare-line');
  if (models.length === 0) {
    line.textContent = 'No models yet — open Settings and press Discover models.';
    $('clip').disabled = true;
    return;
  }
  line.replaceChildren(el('span', null, 'Comparing '));
  models.forEach((m, i) => {
    if (i > 0) line.append(el('span', 'vs', ' vs '));
    line.append(el('span', `model-tag m${i}`, m.id));
  });
  $('clip').disabled = false;
}

function setStatus(kind, text) {
  const slot = clear($('status-slot'));
  if (!kind) return;
  const box = el('div', `status ${kind}`);
  if (kind === 'work') box.append(el('span', 'dot'));
  box.append(el('span', null, text));
  slot.append(box);
}

async function readPageText() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) throw new Error('No active tab.');
  const [result] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => document.body.innerText.replace(/\n{3,}/g, '\n\n').trim().slice(0, 24000)
  });
  const text = result?.result ?? '';
  if (text.length < 80) throw new Error('Page has too little text to clip.');
  return { text, url: tab.url ?? '', title: tab.title ?? '' };
}

/* ---------- JSON syntax tint (our own data, HTML-escaped) ---------- */
const escapeHtml = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const JSON_RE = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
function highlightJson(value) {
  return escapeHtml(JSON.stringify(value, null, 2)).replace(JSON_RE, (m, dq, colon, lit, num) => {
    if (dq !== undefined) {
      return colon
        ? `<span class="jkey">${dq}</span><span class="jpunc">:</span>`
        : `<span class="jstr">${dq}</span>`;
    }
    if (lit !== undefined) return `<span class="j${lit === 'null' ? 'null' : 'bool'}">${lit}</span>`;
    if (num !== undefined) return `<span class="jnum">${num}</span>`;
    return m;
  });
}

/* ---------- failure explain: plain words + red field marking ---------- */
const SCHEMA_KEYS = new Set(Object.keys(RECIPE_SCHEMA.properties));

// One raw validator error -> one short, plain sentence.
function friendlyError(raw) {
  const s = String(raw).toLowerCase();
  if (s.includes('additional propert')) return 'Has an extra field the schema doesn’t allow (e.g. chef_notes).';
  if (s.includes('number,null') || s.includes('must be number')) return 'A quantity is written as text (like "2 cups") instead of a number.';
  if (s.includes('step numbers')) return 'The steps are numbered wrong — they must start at 1 with no gaps.';
  if (s.includes('/steps/') && s.includes('>= 1')) return 'A step is numbered 0 — step numbers must start at 1.';
  if (s.includes('duplicate ingredient')) return 'The same ingredient is listed more than once.';
  if (s.includes('requires a quantity')) return 'An ingredient has a unit but no amount.';
  if (s.includes('placeholder')) return 'The title is a placeholder, not a real recipe name.';
  if (s.includes('enum') || s.includes('equal to one of')) return 'A value is outside the allowed set (e.g. an unknown unit).';
  return String(raw).replace(/^\/\S*\s*/, '') || String(raw);
}

// The plain-language reasons a reply was rejected (deduped).
function friendlyReasons(attempt) {
  if (!attempt) return ['The model didn’t return a usable reply.'];
  if (attempt.stage === 'transport') return ['The request to the model failed (network error or server busy).'];
  if (attempt.stage === 'parse') return ['The reply wasn’t valid JSON — it may have been cut off or wrapped in extra text.'];
  const seen = new Set();
  const out = [];
  for (const e of attempt.errors ?? []) {
    const f = friendlyError(e);
    if (!seen.has(f)) { seen.add(f); out.push(f); }
  }
  return out.length ? out : ['The reply didn’t pass validation.'];
}

// JSON-pointer spots to mark red: each error's path, plus any extra top-level keys.
function errorPointers(attempt, parsed) {
  const bad = new Set();
  for (const e of attempt?.errors ?? []) {
    const p = String(e).split(/\s/)[0];
    if (p.startsWith('/') && p !== '/') bad.add(p);
  }
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    for (const k of Object.keys(parsed)) if (!SCHEMA_KEYS.has(k)) bad.add(`/${k}`);
  }
  return bad;
}

// Pretty-print JSON as HTML, wrapping any node whose path is flagged in <span class="jerr">.
function jsonErrHtml(value, bad) {
  const prim = (v) => {
    if (v === null) return '<span class="jnull">null</span>';
    if (typeof v === 'string') return `<span class="jstr">"${escapeHtml(v)}"</span>`;
    if (typeof v === 'number') return `<span class="jnum">${v}</span>`;
    if (typeof v === 'boolean') return `<span class="jbool">${v}</span>`;
    return escapeHtml(String(v));
  };
  const walk = (v, path, depth) => {
    const pad = '  '.repeat(depth);
    const padIn = '  '.repeat(depth + 1);
    if (Array.isArray(v)) {
      if (v.length === 0) return '[]';
      const rows = v.map((item, i) => {
        const p = `${path}/${i}`;
        const line = padIn + walk(item, p, depth + 1);
        return bad.has(p) ? `<span class="jerr">${line}</span>` : line;
      });
      return `[\n${rows.join(',\n')}\n${pad}]`;
    }
    if (v && typeof v === 'object') {
      const keys = Object.keys(v);
      if (keys.length === 0) return '{}';
      const rows = keys.map((k) => {
        const p = `${path}/${k}`;
        const kv = `<span class="jkey">"${escapeHtml(k)}"</span><span class="jpunc">: </span>` + walk(v[k], p, depth + 1);
        const line = padIn + kv;
        return bad.has(p) ? `<span class="jerr">${line}</span>` : line;
      });
      return `{\n${rows.join(',\n')}\n${pad}}`;
    }
    return prim(v);
  };
  return walk(value, '', 0);
}

// Fill a model's JSON column: clean highlight when valid; reasons + red fields when not.
function fillJson(c, result) {
  const bodySpan = c.pre.querySelector('.body');
  if (result.ok) { bodySpan.innerHTML = highlightJson(result.recipe); return; }

  const last = result.attempts[result.attempts.length - 1];
  const banner = el('div', 'json-err');
  banner.append(el('div', 'json-err-head', 'Why it failed'));
  const ul = el('ul');
  for (const msg of friendlyReasons(last)) ul.append(el('li', null, msg));
  banner.append(ul);
  c.jsonCell.insertBefore(banner, c.pre);

  let parsed = null;
  try { parsed = JSON.parse(extractJson(last?.raw ?? '')); } catch { /* unparseable: keep raw text */ }
  if (parsed && typeof parsed === 'object') {
    bodySpan.innerHTML = jsonErrHtml(parsed, errorPointers(last, parsed));
  }
}

function insightHead(title, hint) {
  const head = el('div', 'insight-head');
  head.append(el('h2', null, title));
  if (hint) head.append(el('span', 'hint', hint));
  return head;
}

/* ---------- recipe card (the useful artifact, one per model) ---------- */
function recipeCard(recipe) {
  const card = el('div', 'clip-card');
  const body = el('div', 'recipe-body');
  body.append(el('h2', null, recipe.title));

  const meta = el('div', 'meta');
  meta.append(el('span', 'chip', `Serves ${recipe.servings}`));
  if (recipe.prep_minutes != null) meta.append(el('span', 'chip', `Prep ${recipe.prep_minutes} min`));
  if (recipe.cook_minutes != null) meta.append(el('span', 'chip', `Cook ${recipe.cook_minutes} min`));
  if (recipe.difficulty) meta.append(el('span', 'chip', recipe.difficulty));
  body.append(meta);

  body.append(el('h3', null, `Ingredients · ${recipe.ingredients.length}`));
  const ul = el('ul', 'ingredients');
  for (const ing of recipe.ingredients) {
    const li = el('li');
    const amount = ing.quantity === null ? '—'
      : ing.unit === 'none' ? String(ing.quantity)
      : `${ing.quantity} ${ing.unit}`;
    li.append(el('span', 'qty', amount));
    const line = el('span');
    line.append(document.createTextNode(ing.item));
    if (ing.notes) line.append(el('span', 'note', ` — ${ing.notes}`));
    li.append(line);
    ul.append(li);
  }
  body.append(ul);

  body.append(el('h3', null, `Method · ${recipe.steps.length} steps`));
  const ol = el('ol', 'steps');
  for (const step of recipe.steps) {
    const li = el('li');
    li.append(document.createTextNode(step.instruction));
    if (step.minutes != null) li.append(el('span', 'mins', ` (${step.minutes} min)`));
    ol.append(li);
  }
  body.append(ol);

  card.append(body);
  return card;
}

/* ---------- validation pipeline viz ---------- */
function pipelineFor(result) {
  const last = result.attempts?.[result.attempts.length - 1];
  const stageIdx = { transport: 0, parse: 1, schema: 2, semantic: 3 };
  const allPass = Boolean(last?.ok);
  const failAt = last && !last.ok ? (stageIdx[last.stage] ?? -1) : -1;

  const wrap = el('div', 'pipeline');
  PIPELINE.forEach((s, i) => {
    const st = el('div', 'stage');
    let glyph = String(i + 1);
    if (allPass || (failAt >= 0 && i < failAt)) { st.classList.add('pass'); glyph = '✓'; }
    else if (failAt === i) { st.classList.add('failhere'); glyph = '✕'; }
    st.append(el('div', 'node', glyph));
    st.append(el('div', 'label', s.label));
    wrap.append(st);
  });
  return wrap;
}

function attemptsBlock(attempts) {
  const wrap = el('div', 'attempts');
  for (const a of attempts) {
    const box = el('div', 'attempt');
    const head = el('div', 'attempt-head');
    head.append(el('span', 'n', `Attempt ${a.n}`));
    head.append(el('span', 'stage-name', a.ok ? 'passed all checks' : (STAGE_LABELS[a.stage] ?? a.stage)));
    head.append(el('span', `pill ${a.ok ? 'good' : 'fail'}`, a.ok ? 'valid' : 'rejected'));
    box.append(head);

    if (a.errors.length > 0) {
      const ul = el('ul', 'errors');
      for (const err of a.errors) ul.append(el('li', null, err));
      box.append(ul);
    }

    const stats = el('div', 'attempt-stats');
    const stat = (label, val) => {
      const span = el('span');
      span.append(document.createTextNode(`${label} `), el('b', null, val));
      return span;
    };
    if (a.ttftMs != null) stats.append(stat('TTFT', `${a.ttftMs} ms`));
    if (a.totalMs != null) stats.append(stat('total', `${a.totalMs} ms`));
    stats.append(stat('tokens', `${a.inputTokens} in / ${a.outputTokens} out`));
    stats.append(stat('cost', formatCost(a.costUsd)));
    box.append(stats);
    wrap.append(box);
  }
  return wrap;
}

/* ---------- comparison cards ---------- */
function compareGrid(results, winnerModel) {
  const grid = el('div', 'compare-grid');
  for (const r of results) {
    const card = el('div', 'cmp-card');
    if (r.model === winnerModel) card.classList.add('winner');
    card.append(el('div', 'cmp-model', r.model));
    if (r.model === winnerModel) card.append(el('div', 'cmp-crown', '✦ first valid'));

    const verdict = el('div', 'cmp-verdict');
    const label = r.ok ? (r.retryRescued ? 'valid · retried' : 'valid first try') : 'failed';
    verdict.append(el('span', `pill ${r.ok ? 'good' : 'fail'}`, label));
    card.append(verdict);

    const stats = el('div', 'cmp-stats');
    const stat = (k, v) => {
      const s = el('div', 'cmp-stat');
      s.append(el('div', 'k', k), el('div', 'v', v));
      return s;
    };
    stats.append(stat('1st-try', tick(r.firstAttemptValid)));
    stats.append(stat('Retry', r.retryRescued ? 'rescued' : '—'));
    stats.append(stat('Time', `${r.totalMs} ms`));
    stats.append(stat('Cost', formatCost(r.totalCostUsd)));
    card.append(stats);
    grid.append(card);
  }
  return grid;
}

/* ---------- session summary (live, accumulates across clips) ---------- */
function renderSessionSummary(slot) {
  clear(slot);
  if (session.length === 0) return;

  const byModel = new Map();
  for (const r of session) {
    const key = `${r.model} · ${r.mode}`;
    if (!byModel.has(key)) byModel.set(key, []);
    byModel.get(key).push(r);
  }

  const details = el('details', 'session');
  const summary = el('summary');
  summary.append(el('span', null, `Session so far · ${session.length} clip${session.length === 1 ? '' : 's'}`));
  summary.append(el('span', 'caret-tri', '▸'));
  details.append(summary);

  const body = el('div', 'session-body');
  const table = el('table');
  const thead = el('thead');
  const hr = el('tr');
  for (const h of ['Model · mode', 'N', 'Success', '1st-try', 'p50 ms', 'Cost', 'Failures']) hr.append(el('th', null, h));
  thead.append(hr);
  table.append(thead);

  const tbody = el('tbody');
  for (const [key, runs] of byModel) {
    const times = runs.map((r) => r.totalMs).sort((a, b) => a - b);
    const p50 = times[Math.floor(times.length / 2)];
    const costs = runs.map((r) => r.totalCostUsd).filter((c) => c !== null);
    const stages = {};
    for (const r of runs) for (const a of (r.attempts ?? [])) if (!a.ok) stages[a.stage] = (stages[a.stage] ?? 0) + 1;
    const row = el('tr');
    row.append(el('td', null, key));
    row.append(el('td', null, String(runs.length)));
    row.append(el('td', null, `${Math.round(100 * runs.filter((r) => r.ok).length / runs.length)}%`));
    row.append(el('td', null, `${Math.round(100 * runs.filter((r) => r.firstAttemptValid).length / runs.length)}%`));
    row.append(el('td', null, String(p50)));
    row.append(el('td', null, costs.length ? formatCost(costs.reduce((a, b) => a + b, 0)) : 'unpriced'));
    row.append(el('td', 'fail-cell', fmtStages(stages)));
    tbody.append(row);
  }
  table.append(tbody);
  body.append(table);
  details.append(body);
  slot.append(details);
}

/* ---------- under the hood: plain-language validation + the live schema ---------- */
function renderHood() {
  const body = clear($('hood-body'));

  const intro = el('p', 'hood-intro');
  intro.innerHTML = 'The model replies with plain text. Before we trust it as a recipe, that text '
    + 'has to pass <strong>three checks, in order</strong>. If any one fails, we send the model '
    + '<strong>one more try</strong> &mdash; this time including the exact error. That single retry is '
    + 'the whole reliability trick.';
  body.append(intro);

  // One check: number, the plain question, the tool, a lead line, then bullets.
  const check = (num, question, tool, lead, items) => {
    const box = el('div', 'layer');
    const top = el('div', 'layer-top');
    top.append(el('span', 'layer-num', num));
    top.append(el('span', 'layer-name', question));
    if (tool) top.append(el('span', 'layer-tool', tool));
    box.append(top);
    if (lead) { const p = el('p', 'layer-lead'); p.textContent = lead; box.append(p); }
    const ul = el('ul');
    for (const html of items) { const li = el('li'); li.innerHTML = html; ul.append(li); }
    box.append(ul);
    return box;
  };

  body.append(check('1', 'Is it valid JSON?', 'JSON.parse',
    'First we simply try to read the reply as JSON.', [
      'Passes when the text parses cleanly into an object.',
      'Fails when the reply is cut off, empty, or wrapped in stray words &mdash; shown as <code>invalid JSON</code>.'
    ]));

  body.append(check('2', 'Does it match the schema?', 'JSON Schema (Ajv)',
    'Next we check the shape against a strict schema.', [
      'Has the required keys: <code>title</code>, <code>servings</code>, <code>ingredients</code>, <code>steps</code>.',
      'Right types &mdash; <code>servings</code> a whole number; <code>quantity</code> a number or <code>null</code>, never a string like <code>"2"</code>.',
      '<code>unit</code> is one of ' + UNITS.length + ' allowed values: ' + UNITS.join(', ') + '.',
      'Numbers stay in range &mdash; servings 1 to 100, any minutes 0 to 1440.',
      'Lists are sane sizes &mdash; 1 to 60 ingredients, 1 to 40 steps.',
      'No extra keys sneak in (<code>additionalProperties: false</code>).',
      'A miss here is shown as <code>schema mismatch</code>.'
    ]));

  body.append(check('3', 'Do the values make sense?', 'custom checks',
    "Finally, the rules a schema can't express.", [
      'Steps are numbered <code>1, 2, 3...</code> in order, with no gaps.',
      'No ingredient is listed twice.',
      'If an ingredient has a unit, it also has a quantity.',
      "The title isn't a placeholder like <code>recipe</code> or <code>untitled</code>.",
      'A miss here is shown as <code>logic error</code>.'
    ]));

  const retry = el('div', 'hood-retry');
  retry.innerHTML = '<strong>The retry.</strong> When any check fails, we call the model once more and '
    + 'hand it the exact error message. That one extra attempt rescues most first-try misses &mdash; you '
    + 'can watch it happen under <em>Validation &amp; attempts</em> on the Clip tab.';
  body.append(retry);

  const gap = el('div', 'layer gap');
  const gtop = el('div', 'layer-top');
  gtop.append(el('span', 'layer-name', 'Why "Native schema" can still fail'));
  gap.append(gtop);
  const gul = el('ul');
  const g1 = el('li');
  g1.innerHTML = 'Native mode asks Gemini to enforce the schema itself, but its <code>responseSchema</code> '
    + 'understands only part of JSON Schema. These parts are stripped before Gemini sees them: '
    + '<code>' + Array.from(GEMINI_DROPS).join('</code>, <code>') + '</code>.';
  const g2 = el('li');
  g2.innerHTML = 'So native output has the right <em>shape</em>, yet Check 2 can still catch out-of-range '
    + 'numbers, extra keys or oversized lists &mdash; which is exactly when a native clip needs the retry.';
  gul.append(g1, g2);
  gap.append(gul);
  body.append(gap);

  body.append(el('div', 'schema-label', 'The schema, verbatim'));
  const pre = el('pre', 'schema-box');
  pre.innerHTML = highlightJson(RECIPE_SCHEMA);
  body.append(pre);
}

/* ---------- benchmark tab ---------- */
async function renderBaseline() {
  const slot = clear($('baseline-slot'));
  let data;
  try {
    const res = await fetch(chrome.runtime.getURL('eval/results.json'));
    if (!res.ok) throw new Error('missing');
    data = await res.json();
  } catch {
    slot.append(el('p', 'empty', 'No baseline results committed yet. Run: npm run eval'));
    return;
  }

  const rows = data.rows ?? [];
  const makeTable = (mode) => {
    const table = el('table');
    const thead = el('thead');
    const hr = el('tr');
    for (const h of ['Model', 'Success', '1st-try valid', 'Retry rescued', 'p50 ms', 'p95 ms', 'Cost /100', 'Failures'])
      hr.append(el('th', null, h));
    thead.append(hr);
    table.append(thead);

    const body = el('tbody');
    for (const row of rows.filter((r) => r.mode === mode)) {
      const tr = el('tr');
      tr.append(el('td', null, row.model));
      tr.append(el('td', null, `${row.successPct}%`));
      tr.append(el('td', null, `${row.firstTryValidPct}%`));
      tr.append(el('td', null, String(row.retryRescued)));
      tr.append(el('td', null, String(row.p50Ms)));
      tr.append(el('td', null, String(row.p95Ms)));
      tr.append(el('td', null, row.costPer100 === null ? 'unpriced' : formatCost(row.costPer100)));
      tr.append(el('td', 'fail-cell', fmtStages(row.failureStages)));
      body.append(tr);
    }
    table.append(body);
    return table;
  };

  slot.append(el('h3', 'mode-label', 'Native schema — Gemini enforces the JSON shape'));
  slot.append(makeTable('native'));
  slot.append(el('h3', 'mode-label', 'Prompt only — JSON asked for, not enforced'));
  slot.append(makeTable('prompt'));

  const legend = el('div', 'fail-legend');
  legend.innerHTML =
    'The <b>Failures</b> column counts <em>rejected attempts</em> before the retry — most are '
    + 'rescued by the one retry, so <b>Success</b> can still be 100%. A failure here does not mean '
    + 'native "broke":'
    + '<ul>'
    + '<li><b>network error</b> — Gemini’s server was busy (a 503). Nothing to do with the output; '
    + 'a retry usually clears it.</li>'
    + '<li><b>invalid JSON</b> — the stream was <b>cut off mid-reply</b>, so the JSON never finished. '
    + 'Native guarantees the <em>shape</em> of what arrives, not that the server finishes sending it — '
    + 'the retry re-asks and usually completes.</li>'
    + '<li><b>schema mismatch</b> — wrong type or an extra field. Only happens in prompt mode; native prevents it.</li>'
    + '<li><b>logic error</b> — shape is valid but a <em>value</em> is wrong (e.g. a unit with no quantity). '
    + 'Native guarantees shape, not values — so this is caught by our own checks.</li>'
    + '</ul>';
  slot.append(legend);

  const p = data.provenance ?? {};
  slot.append(el('div', 'provenance',
    `run ${p.ranAt ?? '?'} · commit ${p.commit ?? '?'} · corpus ${p.corpusFiles ?? '?'} files` +
    ` × ${p.repeats ?? '?'} repeats · prices checked ${p.pricingCheckedOn ?? 'NOT VERIFIED'}`
  ));
}

function renderPracticeLinks() {
  const slot = clear($('pages-slot'));
  for (const page of PRACTICE_PAGES) {
    const a = el('a', 'page-link', page.label);
    a.href = '#';
    a.addEventListener('click', (e) => {
      e.preventDefault();
      chrome.tabs.create({ url: chrome.runtime.getURL(`eval/pages/${page.file}`) });
    });
    slot.append(a);
  }
}

/* ---------- the clip run ---------- */
$('clip').addEventListener('click', async () => {
  const { apiKey, models, pricing } = await settings();
  if (!apiKey) { setStatus('fail', 'No API key. Open Settings.'); return; }
  if (models.length === 0) { setStatus('fail', 'No models. Open Settings, then Discover models.'); return; }

  const mode = $('native').checked ? 'native' : 'prompt';
  const forceFailure = $('sabotage').checked;

  $('clip').disabled = true;
  currentRecipe = null;
  showTab('clip');
  clear($('result-slot'));

  // Build the insight sections top to bottom:
  // Model comparison -> Clipped -> JSON (live) -> Validation & attempts -> Session so far.
  const ins = clear($('insights-slot'));

  const cmpWrap = el('div', 'section');
  cmpWrap.append(insightHead('Model comparison', 'both models, one click'));
  const cmpSlot = el('div');
  cmpWrap.append(cmpSlot);
  ins.append(cmpWrap);

  const clippedWrap = el('div', 'section');
  const clippedHead = insightHead('Clipped', 'the recipe each model returned');
  const acts = el('div', 'head-actions');
  const copyBtn = el('button', 'ghost', 'Copy JSON'); copyBtn.dataset.act = 'copy';
  const dlBtn = el('button', 'ghost', 'Download'); dlBtn.dataset.act = 'download';
  acts.append(copyBtn, dlBtn);
  clippedHead.append(acts);
  clippedWrap.append(clippedHead);
  const clippedGrid = el('div', 'duo');
  clippedWrap.append(clippedGrid);
  ins.append(clippedWrap);

  const jsonWrap = el('div', 'section');
  jsonWrap.append(insightHead('JSON', 'streaming live from each model'));
  const jsonGrid = el('div', 'duo');
  jsonWrap.append(jsonGrid);
  ins.append(jsonWrap);

  const attWrap = el('div', 'section');
  attWrap.append(insightHead('Validation & attempts', 'the pipeline and every try'));
  const attGrid = el('div', 'duo');
  attWrap.append(attGrid);
  ins.append(attWrap);

  const sessionWrap = el('div', 'session-wrap');
  ins.append(sessionWrap);

  // One column per model in each section.
  const cols = models.map((m) => {
    const clippedCell = el('div', 'duo-cell');
    clippedCell.append(el('div', 'duo-model', m.id));
    const clippedBody = el('div', 'duo-body');
    clippedCell.append(clippedBody);
    clippedGrid.append(clippedCell);

    const jsonCell = el('div', 'duo-cell');
    const jhead = el('div', 'duo-model');
    jhead.append(el('span', 'duo-model-id', m.id));
    const pill = el('span', 'pill run', 'running...');
    jhead.append(pill);
    jsonCell.append(jhead);
    const pre = el('pre', 'json streaming');
    pre.append(el('span', 'body'), el('span', 'caret'));
    jsonCell.append(pre);
    jsonGrid.append(jsonCell);

    const attCell = el('div', 'duo-cell');
    attCell.append(el('div', 'duo-model', m.id));
    const attBody = el('div', 'duo-body');
    attCell.append(attBody);
    attGrid.append(attCell);

    return { clippedBody, pre, pill, attBody, jsonCell };
  });

  try {
    setStatus('work', 'Reading page...');
    const page = await readPageText();
    setStatus('work', `Streaming from ${models.length} models (${mode} mode)...`);

    const results = await Promise.all(models.map((m, i) => {
      const c = cols[i];
      return clipRecipe({
        apiKey, model: m.id, mode, pageText: page.text, forceFailure,
        validate: validateRecipe, pricing,
        onDelta: (_n, text) => { c.pre.querySelector('.body').append(document.createTextNode(text)); }
      }).then((result) => {
        c.pre.classList.remove('streaming');
        c.pre.querySelector('.caret')?.remove();
        fillJson(c, result);
        c.pill.textContent = result.ok ? (result.retryRescued ? 'valid - retried' : 'valid') : 'failed';
        c.pill.className = `pill ${result.ok ? 'good' : 'fail'}`;

        clear(c.clippedBody);
        if (result.ok) c.clippedBody.append(recipeCard(result.recipe));
        else c.clippedBody.append(el('p', 'empty-sub', 'No valid recipe - see attempts.'));

        clear(c.attBody);
        c.attBody.append(pipelineFor(result));
        c.attBody.append(attemptsBlock(result.attempts));

        session.push({ model: m.id, mode, ...result, url: page.url });
        return { model: m.id, ...result };
      }).catch((err) => {
        c.pre.classList.remove('streaming');
        c.pre.querySelector('.caret')?.remove();
        c.pill.textContent = 'error';
        c.pill.className = 'pill fail';
        clear(c.clippedBody).append(el('p', 'empty-sub', 'Request failed.'));
        clear(c.attBody).append(el('p', 'err-line', err.message));
        return { model: m.id, ok: false, firstAttemptValid: false, retryRescued: false, totalMs: 0, totalCostUsd: null, attempts: [] };
      });
    }));

    const firstValid = results.find((r) => r.ok);
    if (firstValid) currentRecipe = firstValid.recipe;

    cmpSlot.append(compareGrid(results, firstValid?.model));
    renderSessionSummary(sessionWrap);

    if (firstValid) {
      setStatus('good', `Done - ${results.filter((r) => r.ok).length}/${results.length} models produced valid JSON`);
    } else {
      setStatus('fail', 'Neither model produced valid JSON. See the attempts for why.');
    }
  } catch (err) {
    setStatus('fail', err.message);
  } finally {
    $('clip').disabled = false;
  }
});

chrome.storage.onChanged.addListener(loadModels);
loadModels();
renderHood();
renderBaseline();
renderPracticeLinks();
