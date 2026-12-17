# Baseline results

Run `2026-12-17 06:31` · commit `9293cc3` · 3 tasks × 3 repeats = 36 calls · prices verified 2026-12-15

## Native schema — Gemini enforces the JSON shape

| Model | Tasks | Success | 1st-try valid | Retry rescued | p50 ms | p95 ms | p50 TTFT | Cost /100 |
|---|---|---|---|---|---|---|---|---|
| `gemini-3.1-flash-lite` | 3 | 100% | 100% | 0 | 2862 | 7016 | 1288 | $0.0695 |
| `gemini-3.5-flash-lite` | 3 | 100% | 67% | 3 | 3476 | 5684 | 857 | $0.1626 |

## Prompt only — JSON asked for, not enforced

| Model | Tasks | Success | 1st-try valid | Retry rescued | p50 ms | p95 ms | p50 TTFT | Cost /100 |
|---|---|---|---|---|---|---|---|---|
| `gemini-3.1-flash-lite` | 3 | 100% | 100% | 0 | 3185 | 12018 | 1822 | $0.0649 |
| `gemini-3.5-flash-lite` | 3 | 89% | 89% | 0 | 1819 | 4002 | 447 | $0.1197 |

## Failure modes

- `gemini-3.1-flash-lite` (native): no rejected attempts
- `gemini-3.1-flash-lite` (prompt): no rejected attempts
- `gemini-3.5-flash-lite` (native): semantic ×2, parse ×1
- `gemini-3.5-flash-lite` (prompt): schema ×2

## Conclusions

- Structured output works end to end: both models return **schema-valid** recipes, streamed live.
- Validation earns its keep — the schema and semantic checks catch real errors a naive "it's JSON" check would miss (wrong types, extra keys, a unit with no quantity, truncated output).
- The **single retry** is the reliability trick: feeding the validator's errors back usually turns a first-try miss into an end-to-end success.
- **Native vs prompt is a real tradeoff**, measured per model — native constrains the shape but can still need a retry; prompt is simpler but less guaranteed.
- Cost tracks retries and output length: fewer retries, cheaper clips.

> Cost /100 = projected cost of 100 clips (average cost per clip × 100), not this run's total.
> With 3 tasks a one- or two-task difference is noise, not a finding — swap in ~20 real pages before quoting the numbers.
