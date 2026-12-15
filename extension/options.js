import { listModels } from './lib/gemini.js';

const $ = (id) => document.getElementById(id);

async function load() {
  const s = await chrome.storage.local.get({
    apiKey: '', models: [], pricing: {}, pricingCheckedOn: ''
  });
  $('key').value = s.apiKey;
  $('checked-on').value = s.pricingCheckedOn;
  renderModels(s.models, s.pricing);
}

function renderModels(models, pricing) {
  const slot = $('models');
  slot.replaceChildren();
  if (models.length === 0) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = 'None yet — enter a key and press Discover models.';
    slot.append(p);
    return;
  }

  for (const m of models) {
    const row = document.createElement('div');
    row.className = 'model-row';

    const code = document.createElement('code');
    code.textContent = m.id;
    row.append(code);

    for (const kind of ['input', 'output']) {
      const input = document.createElement('input');
      input.type = 'text';
      input.placeholder = kind;
      input.dataset.model = m.id;
      input.dataset.kind = kind;
      const val = pricing?.[m.id]?.[kind];
      if (val !== undefined) input.value = String(val);
      row.append(input);
    }
    slot.append(row);
  }
}

$('discover').addEventListener('click', async () => {
  const apiKey = $('key').value.trim();
  const status = $('discover-status');
  if (!apiKey) {
    status.textContent = 'Enter a key first.';
    return;
  }
  status.textContent = 'Querying…';
  try {
    const models = await listModels(apiKey);
    const { pricing } = await chrome.storage.local.get({ pricing: {} });
    await chrome.storage.local.set({ apiKey, models });
    renderModels(models, pricing);
    status.textContent = `${models.length} streaming-capable models found.`;
  } catch (err) {
    status.textContent = err.message;
  }
});

$('save').addEventListener('click', async () => {
  const pricing = {};
  for (const input of document.querySelectorAll('#models input')) {
    const value = parseFloat(input.value);
    if (Number.isNaN(value)) continue;
    const id = input.dataset.model;
    pricing[id] = pricing[id] ?? {};
    pricing[id][input.dataset.kind] = value;
  }
  // Half-priced models would produce a wrong cost column, so drop them.
  for (const [id, rate] of Object.entries(pricing)) {
    if (rate.input === undefined || rate.output === undefined) delete pricing[id];
  }

  await chrome.storage.local.set({
    apiKey: $('key').value.trim(),
    pricing,
    pricingCheckedOn: $('checked-on').value.trim()
  });
  $('save-status').textContent = `Saved · ${Object.keys(pricing).length} models priced.`;
});

// Settings opens as its own tab; give an explicit way to close it.
$('done').addEventListener('click', () => window.close());

load();
