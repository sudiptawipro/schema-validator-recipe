// Layer 3. Schema-valid JSON that is quietly wrong is the most instructive
// failure mode, and schema validation cannot see any of it.
export function semanticCheck(recipe) {
  const errors = [];

  const numbers = recipe.steps.map((s) => s.n);
  const expected = numbers.map((_, i) => i + 1);
  if (numbers.join(',') !== expected.join(',')) {
    errors.push(
      `/steps step numbers must run 1..${numbers.length} in order, got [${numbers.join(', ')}]`
    );
  }

  const seen = new Set();
  recipe.ingredients.forEach((ing, i) => {
    const key = ing.item.trim().toLowerCase();
    if (seen.has(key)) errors.push(`/ingredients/${i}/item duplicate ingredient "${ing.item}"`);
    seen.add(key);
  });

  recipe.ingredients.forEach((ing, i) => {
    if (ing.unit !== 'none' && ing.quantity === null) {
      errors.push(`/ingredients/${i} unit "${ing.unit}" requires a quantity, got null`);
    }
  });

  if (/^(recipe|untitled|unknown)$/i.test(recipe.title.trim())) {
    errors.push(`/title "${recipe.title}" is a placeholder, not a recipe name`);
  }

  return errors;
}

// Models wrap JSON in markdown fences or prose even when told not to.
// Recovering here would hide a real failure, so we only strip fences —
// anything else counts against the parse rate.
export function extractJson(raw) {
  const text = raw.trim();
  const fenced = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  return fenced ? fenced[1].trim() : text;
}
