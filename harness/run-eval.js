import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { execSync } from 'node:child_process';
import Ajv from 'ajv';

import { readEnv, ROOT } from './env.js';
import { RECIPE_SCHEMA } from '../extension/lib/schema.js';
import { clipRecipe } from '../extension/lib/clip.js';
import { renderMarkdown } from './render-results.js';

const env = readEnv();
const REPEATS = Number(env.REPEATS ?? 3);
const MODELS = [env.EVAL_MODEL_A, env.EVAL_MODEL_B].filter(Boolean);
const MODES = ['native', 'prompt'];

if (!env.GEMINI_API_KEY) {
  console.error('GEMINI_API_KEY missing. Copy .env.example to .env.');
  process.exit(1);
}
if (MODELS.length < 2) {
  console.error('Set EVAL_MODEL_A and EVAL_MODEL_B in .env. Run `npm run models` to see options.');
  process.exit(1);
}

const ajv = new Ajv({ allErrors: true, strict: false });
const compiled = ajv.compile(RECIPE_SCHEMA);
const validate = (value) => {
  const ok = compiled(value);
  return { ok, errors: ok ? [] : compiled.errors.map((e) => `${e.instancePath || '/'} ${e.message}`) };
};

const pricing = JSON.parse(env.EVAL_PRICING_JSON ?? '{}');

// A 503 / network drop is the server being busy, not a model failing the task.
// The extension gives up on transport errors (correct for a live clip), but a
// benchmark should retry them with backoff so transient outages don't masquerade
// as a 0% score. Validation failures are NOT retried here — those are real.
async function clipWithTransportRetry(args, tries = 3) {
  for (let t = 1; ; t++) {
    const r = await clipRecipe(args);
    const transportOnly = !r.ok && r.attempts.length > 0 && r.attempts.every((a) => a.stage === 'transport');
    if (r.ok || !transportOnly || t >= tries) return r;
    await new Promise((res) => setTimeout(res, 1500 * t));
  }
}

const corpusDir = resolve(ROOT, 'harness/corpus');
const files = readdirSync(corpusDir).filter((f) => f.endsWith('.txt')).sort();
if (files.length === 0) {
  console.error(`No corpus files in ${corpusDir}. Add saved page text as .txt files.`);
  process.exit(1);
}

const percentile = (sorted, p) =>
  sorted.length === 0 ? 0 : sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];

const raw = [];
const total = MODELS.length * MODES.length * files.length * REPEATS;
let done = 0;

for (const model of MODELS) {
  for (const mode of MODES) {
    for (const file of files) {
      const pageText = readFileSync(resolve(corpusDir, file), 'utf8').slice(0, 24000);
      for (let rep = 1; rep <= REPEATS; rep++) {
        const result = await clipWithTransportRetry({
          apiKey: env.GEMINI_API_KEY, model, mode, pageText,
          forceFailure: false, validate, pricing
        });
        raw.push({
          model, mode, file, rep,
          ok: result.ok,
          firstAttemptValid: result.firstAttemptValid,
          retryRescued: result.retryRescued,
          totalMs: result.totalMs,
          ttftMs: result.attempts[0]?.ttftMs ?? null,
          costUsd: result.totalCostUsd,
          attempts: result.attempts.length,
          failStages: result.attempts.filter((a) => !a.ok).map((a) => a.stage),
          failErrors: result.attempts.filter((a) => !a.ok).flatMap((a) => a.errors).slice(0, 4)
        });
        done++;
        process.stdout.write(`\r[${done}/${total}] ${model} ${mode} ${file} #${rep}${' '.repeat(12)}`);
      }
    }
  }
}
process.stdout.write('\n');

const rows = [];
for (const model of MODELS) {
  for (const mode of MODES) {
    const runs = raw.filter((r) => r.model === model && r.mode === mode);
    const times = runs.map((r) => r.totalMs).sort((a, b) => a - b);
    const ttfts = runs.map((r) => r.ttftMs).filter((t) => t !== null).sort((a, b) => a - b);
    const costs = runs.map((r) => r.costUsd).filter((c) => c !== null);

    const stageCounts = {};
    for (const r of runs) for (const s of r.failStages) stageCounts[s] = (stageCounts[s] ?? 0) + 1;

    rows.push({
      model, mode,
      tasks: files.length,
      runs: runs.length,
      successPct: Math.round((100 * runs.filter((r) => r.ok).length) / runs.length),
      firstTryValidPct: Math.round((100 * runs.filter((r) => r.firstAttemptValid).length) / runs.length),
      retryRescued: runs.filter((r) => r.retryRescued).length,
      p50Ms: percentile(times, 50),
      p95Ms: percentile(times, 95),
      p50TtftMs: percentile(ttfts, 50),
      costPer100: costs.length === 0 ? null : (costs.reduce((a, b) => a + b, 0) / costs.length) * 100,
      failureStages: stageCounts
    });
  }
}

let commit = 'uncommitted';
try {
  commit = execSync('git rev-parse --short HEAD', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] })
    .toString().trim();
} catch { /* not committed yet */ }

const report = {
  provenance: {
    ranAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    commit,
    corpusFiles: files.length,
    repeats: REPEATS,
    models: MODELS,
    modes: MODES,
    pricingCheckedOn: env.PRICING_CHECKED_ON ?? null,
    pricing
  },
  rows,
  raw
};

mkdirSync(resolve(ROOT, 'extension/eval'), { recursive: true });
writeFileSync(resolve(ROOT, 'extension/eval/results.json'), JSON.stringify(report, null, 2));

const md = renderMarkdown(report);
writeFileSync(resolve(ROOT, 'RESULTS.md'), md);

console.log(`\n${md}`);
console.log('Wrote RESULTS.md and extension/eval/results.json');
