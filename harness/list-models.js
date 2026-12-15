import { readEnv } from './env.js';
import { listModels } from '../extension/lib/gemini.js';

const { GEMINI_API_KEY } = readEnv();
if (!GEMINI_API_KEY) {
  console.error('GEMINI_API_KEY missing. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

try {
  const models = await listModels(GEMINI_API_KEY);
  console.log(`${models.length} models support streamGenerateContent:\n`);
  for (const m of models) {
    console.log(`  ${m.id.padEnd(42)} ${m.label}`);
  }
  console.log('\nPick two with a real capability gap and set EVAL_MODEL_A / EVAL_MODEL_B in .env');
} catch (err) {
  console.error(`Failed: ${err.message}`);
  process.exit(1);
}
