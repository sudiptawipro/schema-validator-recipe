// Logic verification with no network: mocks the Gemini stream module so the
// retry loop, validator, schema downgrade and semantic checks all run offline.
import { RECIPE_SCHEMA, toGeminiSchema } from '../extension/lib/schema.js';
import { semanticCheck, extractJson } from '../extension/lib/semantic.js';
import Ajv from 'ajv';

let pass = 0, fail = 0;
const ok = (name, cond) => { cond ? pass++ : fail++; console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`); };

// 1. Gemini schema downgrade strips unsupported keywords, keeps shape
const g = toGeminiSchema(RECIPE_SCHEMA);
ok('downgrade drops additionalProperties', g.additionalProperties === undefined);
ok('downgrade drops minimum/maximum', g.properties.servings.minimum === undefined);
ok('downgrade keeps enum', JSON.stringify(g.properties.ingredients.items.properties.unit.enum).includes('tbsp'));
ok('downgrade converts [type,null] to nullable', g.properties.prep_minutes.nullable === true && g.properties.prep_minutes.type === 'integer');
ok('downgrade keeps required', Array.isArray(g.required) && g.required.includes('title'));

// 2. Ajv validator
const ajv = new Ajv({ allErrors: true, strict: false });
const validate = ajv.compile(RECIPE_SCHEMA);
const good = {
  title: 'Test', servings: 2,
  ingredients: [{ item: 'salt', quantity: 1, unit: 'tsp', notes: null }],
  steps: [{ n: 1, instruction: 'Do it', minutes: null }]
};
ok('valid recipe passes', validate(good) === true);
ok('string quantity rejected', validate({ ...good, ingredients: [{ item: 'salt', quantity: '1 tsp', unit: 'tsp', notes: null }] }) === false);
ok('bad unit rejected', validate({ ...good, ingredients: [{ item: 'x', quantity: 1, unit: 'handful', notes: null }] }) === false);
ok('extra key rejected', validate({ ...good, chef_notes: 'hi' }) === false);
ok('servings over max rejected', validate({ ...good, servings: 500 }) === false);

// 3. Semantic layer catches schema-valid-but-wrong
ok('contiguous steps pass', semanticCheck(good).length === 0);
ok('step renumber caught', semanticCheck({ ...good, steps: [{ n: 0, instruction: 'x', minutes: null }, { n: 1, instruction: 'y', minutes: null }] }).length > 0);
ok('duplicate ingredient caught', semanticCheck({ ...good, ingredients: [{ item: 'salt', quantity: 1, unit: 'tsp', notes: null }, { item: 'Salt', quantity: 2, unit: 'tsp', notes: null }] }).length > 0);

// 4. JSON extraction from fences
ok('strips json fence', extractJson('```json\n{"a":1}\n```') === '{"a":1}');
ok('strips bare fence', extractJson('```\n{"a":1}\n```') === '{"a":1}');
ok('passes through plain', extractJson('{"a":1}') === '{"a":1}');

// 5. Full retry loop with a mocked stream module
const scripted = [];
await import('../extension/lib/gemini.js'); // ensure resolvable
const { clipRecipe } = await import('../extension/lib/clip.js');
// Monkeypatch via a fake: re-run clip logic by injecting through a wrapper is
// not possible without DI, so we test clip against a stubbed global fetch.
globalThis.performance = globalThis.performance ?? { now: () => Date.now() };

function mockFetchSequence(bodies) {
  let call = 0;
  globalThis.fetch = async () => {
    const text = bodies[Math.min(call++, bodies.length - 1)];
    const sse = `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 50 } })}\n\n`;
    return {
      ok: true,
      body: { getReader: () => { let sent = false; return { read: async () => sent ? { done: true } : (sent = true, { value: new TextEncoder().encode(sse), done: false }) }; } }
    };
  };
}

const vr = (v) => { const good = validate(v); return { ok: good, errors: good ? [] : validate.errors.map(e => `${e.instancePath || '/'} ${e.message}`) }; };

// 5a. first attempt valid
mockFetchSequence([JSON.stringify(good)]);
let r = await clipRecipe({ apiKey: 'x', model: 'm', mode: 'prompt', pageText: 'p', validate: vr, pricing: {} });
ok('loop: first-attempt success', r.ok && r.firstAttemptValid && !r.retryRescued);

// 5b. invalid then valid -> retry rescues
const bad = JSON.stringify({ ...good, ingredients: [{ item: 'salt', quantity: '1 tsp', unit: 'tsp', notes: null }] });
mockFetchSequence([bad, JSON.stringify(good)]);
r = await clipRecipe({ apiKey: 'x', model: 'm', mode: 'prompt', pageText: 'p', validate: vr, pricing: {} });
ok('loop: retry rescues', r.ok && !r.firstAttemptValid && r.retryRescued && r.attempts.length === 2);

// 5c. invalid twice -> fail
mockFetchSequence([bad, bad]);
r = await clipRecipe({ apiKey: 'x', model: 'm', mode: 'prompt', pageText: 'p', validate: vr, pricing: {} });
ok('loop: two failures -> not ok', !r.ok && r.attempts.length === 2);

// 5d. cost null when unpriced, number when priced
ok('loop: unpriced cost is null', r.totalCostUsd === null);
mockFetchSequence([JSON.stringify(good)]);
r = await clipRecipe({ apiKey: 'x', model: 'm', mode: 'prompt', pageText: 'p', validate: vr, pricing: { m: { input: 1, output: 2 } } });
ok('loop: priced cost computed', typeof r.totalCostUsd === 'number' && r.totalCostUsd > 0);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);
