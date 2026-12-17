// The validation contract. Deliberately strict: `additionalProperties: false`,
// numeric bounds and the `unit` enum are the constraints models actually break.
// A schema of optional strings would pass every time and measure nothing.
export const UNITS = [
  'g', 'kg', 'ml', 'l', 'tsp', 'tbsp', 'cup',
  'piece', 'pinch', 'clove', 'slice', 'none'
];

export const RECIPE_SCHEMA = {
  $schema: 'http://json-schema.org/draft-07/schema#',
  type: 'object',
  required: ['title', 'servings', 'ingredients', 'steps'],
  additionalProperties: false,
  properties: {
    title: { type: 'string', minLength: 1, maxLength: 200 },
    servings: { type: 'integer', minimum: 1, maximum: 100 },
    prep_minutes: { type: ['integer', 'null'], minimum: 0, maximum: 1440 },
    cook_minutes: { type: ['integer', 'null'], minimum: 0, maximum: 1440 },
    difficulty: { type: 'string', enum: ['easy', 'medium', 'hard'] },
    ingredients: {
      type: 'array',
      minItems: 1,
      maxItems: 60,
      items: {
        type: 'object',
        required: ['item', 'quantity', 'unit'],
        additionalProperties: false,
        properties: {
          item: { type: 'string', minLength: 1, maxLength: 120 },
          quantity: { type: ['number', 'null'], minimum: 0 },
          unit: { type: 'string', enum: UNITS },
          notes: { type: ['string', 'null'], maxLength: 200 }
        }
      }
    },
    steps: {
      type: 'array',
      minItems: 1,
      maxItems: 40,
      items: {
        type: 'object',
        required: ['n', 'instruction'],
        additionalProperties: false,
        properties: {
          n: { type: 'integer', minimum: 1, maximum: 40 },
          instruction: { type: 'string', minLength: 1, maxLength: 1000 },
          minutes: { type: ['integer', 'null'], minimum: 0, maximum: 1440 }
        }
      }
    }
  }
};

// Gemini's responseSchema accepts only a subset of JSON Schema. Stripping the
// keywords it rejects is what keeps Ajv strictly stronger than the API-level
// constraint: native structured output guarantees shape, not bounds. That gap
// is where the retry path stays alive.
export const GEMINI_DROPS = new Set([
  '$schema', 'additionalProperties', 'minLength', 'maxLength',
  'minimum', 'maximum', 'minItems', 'maxItems'
]);

export function toGeminiSchema(node) {
  if (Array.isArray(node)) return node.map(toGeminiSchema);
  if (node === null || typeof node !== 'object') return node;

  const out = {};
  for (const [key, value] of Object.entries(node)) {
    if (GEMINI_DROPS.has(key)) continue;

    if (key === 'type' && Array.isArray(value)) {
      const concrete = value.filter((t) => t !== 'null');
      out.type = concrete[0] ?? 'string';
      if (value.includes('null')) out.nullable = true;
      continue;
    }
    out[key] = toGeminiSchema(value);
  }
  return out;
}
