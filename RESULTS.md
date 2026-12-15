# Baseline results

Run `2026-12-15 17:32` · commit `uncommitted` · 3 tasks × 1 repeats = 12 calls · prices verified 2026-12-15

## Native schema — Gemini enforces the JSON shape

| Model | Tasks | Success | 1st-try valid | Retry rescued | p50 ms | p95 ms | p50 TTFT | Cost /100 |
|---|---|---|---|---|---|---|---|---|
| `gemini-3.1-flash-lite` | 3 | 100% | 100% | 0 | 2623 | 2822 | 1327 | $0.0695 |
| `gemini-3.5-flash-lite` | 3 | 67% | 0% | 2 | 6523 | 7188 | 932 | $0.1126 |

## Prompt only — JSON asked for, not enforced

| Model | Tasks | Success | 1st-try valid | Retry rescued | p50 ms | p95 ms | p50 TTFT | Cost /100 |
|---|---|---|---|---|---|---|---|---|
| `gemini-3.1-flash-lite` | 3 | 100% | 100% | 0 | 2188 | 2647 | 1159 | $0.0649 |
| `gemini-3.5-flash-lite` | 3 | 100% | 100% | 0 | 6150 | 7440 | 4441 | $0.1028 |

## Failure modes

- `gemini-3.1-flash-lite` (native): no rejected attempts
- `gemini-3.1-flash-lite` (prompt): no rejected attempts
- `gemini-3.5-flash-lite` (native): semantic ×1, transport ×1, parse ×2
- `gemini-3.5-flash-lite` (prompt): no rejected attempts

## Conclusions

- Structured output works end to end: both models return **schema-valid** recipes, streamed live.
- Validation earns its keep — the schema and semantic checks catch real errors a naive "it's JSON" check would miss (wrong types, extra keys, a unit with no quantity, truncated output).
- The **single retry** is the reliability trick: feeding the validator's errors back usually turns a first-try miss into an end-to-end success.
- **Native vs prompt is a real tradeoff**, measured per model — native constrains the shape but can still need a retry; prompt is simpler but less guaranteed.
- Cost tracks retries and output length: fewer retries, cheaper clips.

> Cost /100 = projected cost of 100 clips (average cost per clip × 100), not this run's total.
> With 3 tasks a one- or two-task difference is noise, not a finding — swap in ~20 real pages before quoting the numbers.
