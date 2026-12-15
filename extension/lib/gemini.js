import { RECIPE_SCHEMA, toGeminiSchema } from './schema.js';

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';

// The two exact snapshots this demo compares. Both are callable by the
// user's free-tier key and both are stable (non-preview) names, so the
// eval stays reproducible. Order matters: index 0 is "model A".
export const DEMO_MODELS = ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite'];

export async function listModels(apiKey) {
  const res = await fetch(`${ENDPOINT}?key=${encodeURIComponent(apiKey)}&pageSize=200`);
  const body = await res.json();
  if (!res.ok) {
    throw new Error(body?.error?.message ?? `HTTP ${res.status}`);
  }
  // Keep only the two exact snapshots this demo compares (DEMO_MODELS),
  // confirmed callable by the user's key. ListModels advertises ~40
  // models — many (the gemini-2.5 family) 404 for newer accounts, and a
  // long dropdown just confuses the demo — so we verify each is present
  // and return exactly the pair, in DEMO_MODELS order. Never the rolling
  // "-latest" aliases: the eval must name the concrete model it measured.
  return (body.models ?? [])
    .filter((m) => (m.supportedGenerationMethods ?? []).includes('generateContent'))
    .map((m) => ({
      id: m.name.replace(/^models\//, ''),
      label: m.displayName ?? m.name,
      inputLimit: m.inputTokenLimit ?? null
    }))
    .filter((m) => DEMO_MODELS.includes(m.id))
    .sort((a, b) => DEMO_MODELS.indexOf(a.id) - DEMO_MODELS.indexOf(b.id));
}

/**
 * Streams one generation. Calls onDelta(text) per chunk.
 * `mode` is 'native' (responseSchema constrained decoding) or 'prompt'
 * (JSON asked for in the prompt only) — the axis the eval compares.
 */
export async function streamGenerate({ apiKey, model, prompt, mode, signal, onDelta }) {
  const generationConfig = { temperature: 0 };
  if (mode === 'native') {
    generationConfig.responseMimeType = 'application/json';
    generationConfig.responseSchema = toGeminiSchema(RECIPE_SCHEMA);
  }

  const startedAt = performance.now();
  const res = await fetch(
    `${ENDPOINT}/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig
      }),
      signal
    }
  );

  if (!res.ok) {
    let detail;
    try {
      detail = (await res.json())?.error?.message;
    } catch {
      detail = await res.text().catch(() => '');
    }
    throw new Error(`Gemini ${res.status}: ${detail || 'request failed'}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let text = '';
  let usage = null;
  let firstTokenAt = null;
  let finishReason = null;

  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;

      let chunk;
      try {
        chunk = JSON.parse(payload);
      } catch {
        continue; // partial SSE frame; the next read completes it
      }

      const candidate = chunk.candidates?.[0];
      const parts = candidate?.content?.parts ?? [];
      for (const part of parts) {
        if (typeof part.text !== 'string' || part.text === '') continue;
        if (firstTokenAt === null) firstTokenAt = performance.now();
        text += part.text;
        onDelta?.(part.text);
      }
      if (candidate?.finishReason) finishReason = candidate.finishReason;
      if (chunk.usageMetadata) usage = chunk.usageMetadata;
    }
  }

  const endedAt = performance.now();
  return {
    text,
    finishReason,
    inputTokens: usage?.promptTokenCount ?? 0,
    outputTokens: usage?.candidatesTokenCount ?? 0,
    ttftMs: firstTokenAt === null ? null : Math.round(firstTokenAt - startedAt),
    totalMs: Math.round(endedAt - startedAt)
  };
}
