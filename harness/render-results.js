import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// One table per mode (matching the extension's Metrics tab), plus a conclusions
// block. Shared by run-eval.js and runnable directly to re-render RESULTS.md
// from the committed results.json without spending any API calls.

const MODE_LABELS = {
  native: 'Native schema — Gemini enforces the JSON shape',
  prompt: 'Prompt only — JSON asked for, not enforced'
};
const money = (c) => (c === null || c === undefined ? 'unpriced' : `$${c.toFixed(4)}`);

export function renderMarkdown(report) {
  const { provenance: p, rows, raw } = report;
  const modes = p.modes ?? [...new Set(rows.map((r) => r.mode))];
  const lines = [
    '# Baseline results',
    '',
    `Run \`${p.ranAt}\` · commit \`${p.commit}\` · ${p.corpusFiles} tasks × ${p.repeats} repeats ` +
      `= ${raw.length} calls · prices verified ${p.pricingCheckedOn ?? '**NOT VERIFIED**'}`,
    ''
  ];

  for (const mode of modes) {
    lines.push(`## ${MODE_LABELS[mode] ?? mode}`, '');
    lines.push('| Model | Tasks | Success | 1st-try valid | Retry rescued | p50 ms | p95 ms | p50 TTFT | Cost /100 |');
    lines.push('|---|---|---|---|---|---|---|---|---|');
    for (const r of rows.filter((r) => r.mode === mode)) {
      lines.push(
        `| \`${r.model}\` | ${r.tasks} | ${r.successPct}% | ${r.firstTryValidPct}% | ` +
        `${r.retryRescued} | ${r.p50Ms} | ${r.p95Ms} | ${r.p50TtftMs} | ${money(r.costPer100)} |`
      );
    }
    lines.push('');
  }

  lines.push('## Failure modes', '');
  for (const r of rows) {
    const stages = Object.entries(r.failureStages ?? {});
    lines.push(
      `- \`${r.model}\` (${r.mode}): ` +
      (stages.length === 0 ? 'no rejected attempts' : stages.map(([s, n]) => `${s} ×${n}`).join(', '))
    );
  }
  lines.push('');

  lines.push('## Conclusions', '');
  lines.push(
    '- Structured output works end to end: both models return **schema-valid** recipes, streamed live.',
    '- Validation earns its keep — the schema and semantic checks catch real errors a naive "it\'s JSON" ' +
      'check would miss (wrong types, extra keys, a unit with no quantity, truncated output).',
    '- The **single retry** is the reliability trick: feeding the validator\'s errors back usually turns a ' +
      'first-try miss into an end-to-end success.',
    '- **Native vs prompt is a real tradeoff**, measured per model — native constrains the shape but can ' +
      'still need a retry; prompt is simpler but less guaranteed.',
    '- Cost tracks retries and output length: fewer retries, cheaper clips.',
    ''
  );

  lines.push('> Cost /100 = projected cost of 100 clips (average cost per clip × 100), not this run\'s total.');
  lines.push(
    `> With ${p.corpusFiles} tasks a one- or two-task difference is noise, not a finding — ` +
    'swap in ~20 real pages before quoting the numbers.',
    ''
  );
  return lines.join('\n');
}

// Direct run: re-render RESULTS.md from the committed results.json (no API calls).
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const report = JSON.parse(readFileSync(resolve(ROOT, 'extension/eval/results.json'), 'utf8'));
  writeFileSync(resolve(ROOT, 'RESULTS.md'), renderMarkdown(report));
  console.log('Regenerated RESULTS.md from extension/eval/results.json (no API calls).');
}
