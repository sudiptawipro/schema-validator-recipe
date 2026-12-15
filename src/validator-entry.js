// Wraps the build-time standalone validator. No Ajv at runtime, no eval —
// safe under the MV3 extension CSP. Regenerate with `npm run build`.
import validate from './_generated-validate.mjs';

export function validateRecipe(value) {
  const ok = validate(value);
  return {
    ok,
    errors: ok ? [] : (validate.errors ?? []).map((e) => `${e.instancePath || '/'} ${e.message}`)
  };
}
