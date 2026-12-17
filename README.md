# Recipe Clipper — Structured Output Demo

A Chrome extension that turns any recipe web page into **clean, schema-validated JSON**.
It streams the model's answer as it arrives, checks every reply against a strict schema,
and retries once (feeding the errors back) when a reply is wrong. It runs **two Gemini
models side by side** so you can compare their structured-output quality.

Runs on the **Gemini API**. The warm editorial look is a style choice only — not
affiliated with or endorsed by Anthropic.

---

## What it shows

1. **Streaming** — the raw output fills in live as it arrives.
2. **Structured output** — every reply must satisfy a strict JSON Schema.
3. **Validate + retry once** — if a reply fails, the validator's errors are sent back and
   the model gets one more try.
4. **Two-model comparison** — both models run on one click; a table compares valid rate,
   retries, speed, and cost.

---

## 1. Install (one time)

```bash
npm install
npm run build
```

Then load it into Chrome:

1. Go to `chrome://extensions`
2. Turn on **Developer mode** (top right)
3. Click **Load unpacked** and pick the `extension/` folder

---

## 2. Add your API key

1. Click the extension, then **Settings**.
2. Paste your Gemini key (get one at `aistudio.google.com/apikey`) and press
   **Discover models**. You'll see the two demo models.
3. Enter prices (USD per 1M tokens) so the Benchmark tab can show cost:
   - `gemini-3.1-flash-lite` → input **0.25**, output **1.50**
   - `gemini-3.5-flash-lite` → input **0.30**, output **2.50**
4. Press **Save**, then **Done**.

> On the free tier your real cost is $0. These prices just let the demo show a realistic
> "list-price-equivalent" number, stamped with the date you checked.

---

## 3. Use it

The panel has three tabs:

- **Clip & insights** — where you clip and read the results.
- **Under the hood** — a plain-language explainer of the three validation checks, plus the exact schema.
- **Benchmark** — the frozen baseline numbers (see §4).

To clip:

1. Open any recipe page (there are quick-links to a few recipe sites in the panel).
2. Click **Clip this page**.
3. Watch both models stream their JSON, then see them side by side:
   - a **model comparison** (valid? / first-try? / retry? / time / cost),
   - each model's **clipped recipe**, its **JSON**, and its **attempts** (including what the retry fixed).
   - When a reply fails, the offending JSON fields are highlighted **in red** with a plain-language reason.

**Two toggles:**
- **Native schema** — asks Gemini to enforce the JSON shape itself (usually valid first try).
- **Force failure** — injects a bad instruction to force a validation error, so you can
  watch the retry rescue it. *Turn Native schema OFF* for this to actually trigger
  (native mode overrides the sabotage).

---

## 4. Baseline numbers (Benchmark tab)

The headline numbers come from a repeatable test, not from live clicking. To (re)run it:

```bash
cp .env.example .env     # then paste your GEMINI_API_KEY into .env
npm run eval             # runs both models over the practice pages
```

- Default run = 36 calls. For a quick run: `REPEATS=1 npm run eval` (12 calls).
- It writes `RESULTS.md` and `extension/eval/results.json`.
- **Reload the extension** afterward to see the new table on the Benchmark tab.
- The three practice pages behind the numbers are linked on that tab, so you can show them.

**The four metrics, in plain words:**
| Metric | Means |
|---|---|
| Success | Share that ended up valid (first try *or* after the retry). |
| 1st-try valid | Share valid on the first attempt — the model's raw ability. |
| Latency | How long it took (p50 = typical, p95 = slowest). |
| Cost /100 | Tokens × your prices, per 100 clips. "unpriced" if no price entered. |

> With only 3 practice pages, a one-page difference is noise. For real numbers, replace the
> fixtures in `harness/corpus/` with ~20 saved pages.

---

## Verify (no API calls)

```bash
node harness/selftest.js     # 21 offline checks: schema, retry loop, semantic rules
```

---

## Layout

```
extension/      the Chrome extension (side panel, settings, lib/)
  lib/          schema, prompt, Gemini streaming, the clip+retry loop, pricing
  eval/         committed baseline results + the practice pages
src/            validator bundled by esbuild (avoids eval, required by Chrome's CSP)
harness/        Node tools: list-models, run-eval, selftest, corpus/
```
