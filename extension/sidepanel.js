import { clipRecipe } from './lib/clip.js';
import { validateRecipe } from './lib/validate.bundle.js';
import { formatCost } from './lib/pricing.js';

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
  transport: 'network error',   // 503 / timeout / no response from the API
  parse: 'invalid JSON',        // reply wasn't parseable JSON (truncated/empty)
  schema: 'schema mismatch',    // valid JSON, but wrong types / fields / values
  semantic: 'logic error'       // valid shape, but broke a rule (step order, duplicates)
};
// { parse: 2, transport: 1 } -> "invalid JSON ×2, network error ×1"; empty -> "—"
const fmtStages = (counts) => {
  const parts = Object.entries(counts ?? {}).map(([s, n]) => `${STAGE_LABELS[s] ?? s} ×${n}`);
  return parts.length ? parts.join(', ') : '—';
};

const PANELS = ['compare', 'metrics'];
const PRACTICE_PAGES = [
  { file: '00-synthetic-clean.txt', label: 'Clean recipe' },
  { file: '00-synthetic-ranges.txt', label: 'Ranges & fractions' },
  { file: '00-synthetic-not-a-recipe.txt', label: 'Not a recipe' }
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

// Recipe quick-links: open the site in a new tab so the user can pick a
// recipe there, then come back and clip it. Saves Googling mid-demo.
for (const link of document.querySelectorAll('.qlink')) {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: link.dataset.url });
  });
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
  line.replaceChildren(el('span', null, 'Comparing  '));
  models.forEach((m, i) => {
    if (i > 0) line.append(el('span', 'vs', '  vs  '));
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
    // innerText only — deliberately NOT the page's schema.org JSON-LD, which
    // would hand us the answer and make the extraction trivially easy.
    func: () => document.body.innerText.replace(/\n{3,}/g, '\n\n').trim().slice(0, 24000)
  });
  const text = result?.result ?? '';
  if (text.length < 80) throw new Error('Page has too little text to clip.');
  return { text, url: tab.url ?? '', title: tab.title ?? '' };
}

function recipeCard(recipe) {
  const card = el('div', 'card');
  card.append(el('h2', null, recipe.title));

  const meta = el('div', 'meta');
  meta.append(el('span', 'chip', `Serves ${recipe.servings}`));
  if (recipe.prep_minutes != null) meta.append(el('span', 'chip', `Prep ${recipe.prep_minutes} min`));
  if (recipe.cook_minutes != null) meta.append(el('span', 'chip', `Cook ${recipe.cook_minutes} min`));
  if (recipe.difficulty) meta.append(el('span', 'chip', recipe.difficulty));
  card.append(meta);

  card.append(el('h3', null, `Ingredients · ${recipe.ingredients.length}`));
  const ul = el('ul', 'ingredients');
  for (const ing of recipe.ingredients) {
    const li = el('li');
    const amount = ing.quantity === null ? '—'
      : ing.unit === 'none' ? String(ing.quantity)
      : `${ing.quantity} ${ing.unit}`;
    li.append(el('span', 'qty', amount));
    const body = el('span');
    body.append(document.createTextNode(ing.item));
    if (ing.notes) body.append(el('span', 'note', ` — ${ing.notes}`));
    li.append(body);
    ul.append(li);
  }
  card.append(ul);

  card.append(el('h3', null, `Method · ${recipe.steps.length} steps`));
  const ol = el('ol', 'steps');
  for (const step of recipe.steps) {
    const li = el('li');
    li.append(document.createTextNode(step.instruction));
    if (step.minutes != null) li.append(el('span', 'mins', ` (${step.minutes} min)`));
    ol.append(li);
  }
  card.append(ol);
  return card;
}

function attemptsBlock(attempts) {
  const wrap = el('div', 'attempts');
  for (const a of attempts) {
    const box = el('div', 'attempt');
    const head = el('div', 'attempt-head');
    head.append(el('span', 'n', `Attempt ${a.n}`));
    head.append(el('span', null, a.stage));
    head.append(el('span', `pill ${a.ok ? 'good' : 'fail'}`, a.ok ? 'valid' : 'rejected'));
    box.append(head);

    if (a.errors.length > 0) {
      const ul = el('ul', 'errors');
      for (const err of a.errors) ul.append(el('li', null, err));
      box.append(ul);
    }

    const stats = el('div', 'attempt-stats');
    if (a.ttftMs != null) stats.append(el('span', null, `TTFT ${a.ttftMs} ms`));
    if (a.totalMs != null) stats.append(el('span', null, `total ${a.totalMs} ms`));
    stats.append(el('span', null, `${a.inputTokens} in / ${a.outputTokens} out`));
    stats.append(el('span', null, formatCost(a.costUsd)));
    box.append(stats);
    wrap.append(box);
  }
  return wrap;
}

// Builds the empty shell for one model's column and returns handles to fill in.
function makeModelBlock(index, model) {
  const block = el('div', `model-block m${index}`);
  const head = el('div', 'model-head');
  head.append(el('span', 'model-id', model));
  const pill = el('span', 'pill', 'running…');
  head.append(pill);
  block.append(head);

  const pre = el('pre', 'json streaming');
  pre.append(el('span', 'body'), el('span', 'caret'));
  block.append(pre);

  const detail = el('div', 'model-detail');
  block.append(detail);

  return { block, pill, pre, detail };
}

function summaryTable(results) {
  const table = el('table');
  const thead = el('thead');
  const hr = el('tr');
  for (const h of ['Model', 'Valid', '1st-try', 'Retry', 'Total ms', 'Cost']) hr.append(el('th', null, h));
  thead.append(hr);
  table.append(thead);

  const body = el('tbody');
  for (const r of results) {
    const tr = el('tr');
    tr.append(el('td', null, r.model));
    tr.append(el('td', `cell ${r.ok ? 'good' : 'bad'}`, tick(r.ok)));
    tr.append(el('td', `cell ${r.firstAttemptValid ? 'good' : 'bad'}`, tick(r.firstAttemptValid)));
    tr.append(el('td', null, r.retryRescued ? 'yes' : '—'));
    tr.append(el('td', null, String(r.totalMs)));
    tr.append(el('td', null, formatCost(r.totalCostUsd)));
    body.append(tr);
  }
  table.append(body);
  return table;
}

function renderSessionMetrics() {
  const slot = clear($('session-slot'));
  if (session.length === 0) {
    slot.append(el('p', 'empty', 'No clips yet this session.'));
    return;
  }
  const byModel = new Map();
  for (const r of session) {
    const key = `${r.model} · ${r.mode}`;
    if (!byModel.has(key)) byModel.set(key, []);
    byModel.get(key).push(r);
  }

  const table = el('table');
  const thead = el('thead');
  const hr = el('tr');
  for (const h of ['Model · mode', 'N', 'Success', '1st-try valid', 'p50 ms', 'Cost', 'Failures']) hr.append(el('th', null, h));
  thead.append(hr);
  table.append(thead);

  const body = el('tbody');
  for (const [key, runs] of byModel) {
    const times = runs.map((r) => r.totalMs).sort((a, b) => a - b);
    const p50 = times[Math.floor(times.length / 2)];
    const costs = runs.map((r) => r.totalCostUsd).filter((c) => c !== null);
    // Count the stage of every failed attempt across this model·mode's runs.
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
    body.append(row);
  }
  table.append(body);
  slot.append(table);
}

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

  // One table per mode, so the two models sit side by side within an approach.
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

$('clip').addEventListener('click', async () => {
  const { apiKey, models, pricing } = await settings();
  if (!apiKey) { setStatus('fail', 'No API key. Open Settings.'); return; }
  if (models.length === 0) { setStatus('fail', 'No models. Open Settings → Discover models.'); return; }

  const mode = $('native').checked ? 'native' : 'prompt';
  const forceFailure = $('sabotage').checked;

  $('clip').disabled = true;
  $('copy').disabled = true;
  $('download').disabled = true;
  currentRecipe = null;
  clear($('summary-slot'));
  showTab('compare');

  // Build one empty column per model up front, then stream into each.
  const slot = clear($('models-slot'));
  const blocks = models.map((m, i) => {
    const b = makeModelBlock(i, m.id);
    slot.append(b.block);
    return b;
  });

  try {
    setStatus('work', 'Reading page…');
    const page = await readPageText();
    setStatus('work', `Streaming from ${models.length} models…`);

    // Run both models together; one failing does not stop the other.
    const results = await Promise.all(models.map((m, i) => {
      const b = blocks[i];
      return clipRecipe({
        apiKey, model: m.id, mode, pageText: page.text, forceFailure,
        validate: validateRecipe, pricing,
        onDelta: (_n, text) => { b.pre.querySelector('.body').append(document.createTextNode(text)); }
      }).then((result) => {
        // finalize this column
        b.pre.classList.remove('streaming');
        b.pre.querySelector('.caret')?.remove();
        b.pill.textContent = result.ok ? (result.retryRescued ? 'valid after retry' : 'valid') : 'failed';
        b.pill.className = `pill ${result.ok ? 'good' : 'fail'}`;
        clear(b.detail);
        if (result.ok) b.detail.append(recipeCard(result.recipe));
        b.detail.append(attemptsBlock(result.attempts));
        session.push({ model: m.id, mode, ...result, url: page.url });
        return { model: m.id, ...result };
      }).catch((err) => {
        b.pre.classList.remove('streaming');
        b.pre.querySelector('.caret')?.remove();
        b.pill.textContent = 'error';
        b.pill.className = 'pill fail';
        clear(b.detail).append(el('p', 'err-line', err.message));
        return { model: m.id, ok: false, firstAttemptValid: false, retryRescued: false, totalMs: 0, totalCostUsd: null, attempts: [] };
      });
    }));

    $('summary-slot').append(summaryTable(results));
    renderSessionMetrics();

    const firstValid = results.find((r) => r.ok);
    if (firstValid) {
      currentRecipe = firstValid.recipe;
      $('copy').disabled = false;
      $('download').disabled = false;
      setStatus('good', `Done · ${results.filter((r) => r.ok).length}/${results.length} models produced valid JSON`);
    } else {
      setStatus('fail', 'Neither model produced valid JSON. See each column for the validator errors.');
    }
  } catch (err) {
    setStatus('fail', err.message);
  } finally {
    $('clip').disabled = false;
  }
});

$('copy').addEventListener('click', () => {
  if (currentRecipe) navigator.clipboard.writeText(JSON.stringify(currentRecipe, null, 2));
});

$('download').addEventListener('click', () => {
  if (!currentRecipe) return;
  const blob = new Blob([JSON.stringify(currentRecipe, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${currentRecipe.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

chrome.storage.onChanged.addListener(loadModels);
loadModels();
renderBaseline();
renderPracticeLinks();
