import { buildPrompt } from './prompt.js';
import { extractJson, semanticCheck } from './semantic.js';
import { streamGenerate } from './gemini.js';
import { costUsd } from './pricing.js';

export const MAX_ATTEMPTS = 2; // one initial try plus one retry carrying the errors

/**
 * Runs the full attempt/validate/retry cycle for one page.
 * `validate` is injected so the extension (bundled Ajv) and the harness
 * (node Ajv) exercise byte-identical control flow.
 */
export async function clipRecipe({
  apiKey, model, mode, pageText, forceFailure = false,
  validate, pricing, signal, onAttemptStart, onDelta
}) {
  const attempts = [];
  let priorError = null;

  for (let i = 1; i <= MAX_ATTEMPTS; i++) {
    onAttemptStart?.(i);
    const prompt = buildPrompt({ pageText, forceFailure: forceFailure && i === 1, priorError });

    let stream;
    try {
      stream = await streamGenerate({
        apiKey, model, prompt, mode, signal,
        onDelta: (t) => onDelta?.(i, t)
      });
    } catch (err) {
      attempts.push({
        n: i, stage: 'transport', ok: false, errors: [err.message],
        raw: '', ttftMs: null, totalMs: null, inputTokens: 0, outputTokens: 0, costUsd: null
      });
      break; // a transport failure will not be fixed by resending
    }

    const attempt = {
      n: i,
      raw: stream.text,
      ttftMs: stream.ttftMs,
      totalMs: stream.totalMs,
      inputTokens: stream.inputTokens,
      outputTokens: stream.outputTokens,
      finishReason: stream.finishReason,
      costUsd: costUsd({
        model, inputTokens: stream.inputTokens, outputTokens: stream.outputTokens, pricing
      })
    };

    let parsed;
    try {
      parsed = JSON.parse(extractJson(stream.text));
    } catch (err) {
      attempts.push({ ...attempt, stage: 'parse', ok: false, errors: [`JSON.parse failed: ${err.message}`] });
      priorError = `Output was not parseable JSON: ${err.message}`;
      continue;
    }

    const schemaResult = validate(parsed);
    if (!schemaResult.ok) {
      attempts.push({ ...attempt, stage: 'schema', ok: false, errors: schemaResult.errors });
      priorError = schemaResult.errors.join('\n');
      continue;
    }

    const semanticErrors = semanticCheck(parsed);
    if (semanticErrors.length > 0) {
      attempts.push({ ...attempt, stage: 'semantic', ok: false, errors: semanticErrors, value: parsed });
      priorError = semanticErrors.join('\n');
      continue;
    }

    attempts.push({ ...attempt, stage: 'valid', ok: true, errors: [], value: parsed });
    break;
  }

  const last = attempts[attempts.length - 1];
  return {
    ok: Boolean(last?.ok),
    recipe: last?.ok ? last.value : null,
    attempts,
    // The headline split: did it work, and did it work without a retry?
    firstAttemptValid: Boolean(attempts[0]?.ok),
    retryRescued: Boolean(!attempts[0]?.ok && last?.ok),
    totalMs: attempts.reduce((sum, a) => sum + (a.totalMs ?? 0), 0),
    totalCostUsd: attempts.every((a) => a.costUsd === null)
      ? null
      : attempts.reduce((sum, a) => sum + (a.costUsd ?? 0), 0)
  };
}
