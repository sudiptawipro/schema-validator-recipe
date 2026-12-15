// USD per 1,000,000 tokens. These are NOT baked-in truth: read them off
// https://ai.google.dev/gemini-api/docs/pricing and record the date you did.
// Override per-model in the options page; the value used is stamped into every
// eval run so a cost column is always reproducible.
export const PRICING_SOURCE = 'https://ai.google.dev/gemini-api/docs/pricing';
export const PRICING_CHECKED_ON = null; // set to 'YYYY-MM-DD' once verified

export const DEFAULT_PRICING = {}; // { '<model-id>': { input: 0.00, output: 0.00 } }

export function costUsd({ model, inputTokens, outputTokens, pricing }) {
  const rate = pricing?.[model];
  if (!rate) return null; // unpriced is honest; 0.00 is a lie
  return (inputTokens * rate.input + outputTokens * rate.output) / 1_000_000;
}

export function formatCost(usd) {
  if (usd === null || usd === undefined) return 'unpriced';
  if (usd === 0) return '$0';
  return usd < 0.01 ? `$${usd.toFixed(6)}` : `$${usd.toFixed(4)}`;
}
