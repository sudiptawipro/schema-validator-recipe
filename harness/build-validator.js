// Precompiles the schema into a standalone validator with NO runtime code
// generation. MV3 extension pages forbid eval / new Function under their CSP,
// and Ajv's default compile() uses new Function — so the validator must be
// generated here, at build time, not in the browser.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Ajv from 'ajv';
import standaloneCode from 'ajv/dist/standalone/index.js';
import { ROOT } from './env.js';
import { RECIPE_SCHEMA } from '../extension/lib/schema.js';

const ajv = new Ajv({
  allErrors: true,
  strict: false,
  code: { source: true, esm: true } // emit ES-module source, no eval
});

const validate = ajv.compile(RECIPE_SCHEMA);
const source = standaloneCode(ajv, validate);

const out = resolve(ROOT, 'src/_generated-validate.mjs');
writeFileSync(out, source);
console.log(`Generated standalone validator -> ${out} (${source.length} bytes)`);
