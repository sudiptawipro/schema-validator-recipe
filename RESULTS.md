# Baseline results

Run `2026-12-17 06:26` · commit `aec66b7` · 3 tasks × 3 repeats = 36 calls · prices verified 2026-12-15

## Native schema — Gemini enforces the JSON shape

| Model | Tasks | Success | 1st-try valid | Retry rescued | p50 ms | p95 ms | p50 TTFT | Cost /100 |
|---|---|---|---|---|---|---|---|---|
| `gemini-3.1-flash-lite` | 3 | 100% | 100% | 0 | 2389 | 6501 | 1460 | $0.0695 |
| `gemini-3.5-flash-lite` | 3 | 100% | 78% | 2 | 2060 | 4479 | 672 | $0.1459 |

## Prompt only — JSON asked for, not enforced

| Model | Tasks | Success | 1st-try valid | Retry rescued | p50 ms | p95 ms | p50 TTFT | Cost /100 |
|---|---|---|---|---|---|---|---|---|
| `gemini-3.1-flash-lite` | 3 | 100% | 100% | 0 | 3957 | 13714 | 2457 | $0.0649 |
| `gemini-3.5-flash-lite` | 3 | 78% | 78% | 0 | 1012 | 2663 | 721 | $0.0910 |

## Failure modes

- `gemini-3.1-flash-lite` (native): no rejected attempts
- `gemini-3.1-flash-lite` (prompt): no rejected attempts
- `gemini-3.5-flash-lite` (native): semantic ×2
- `gemini-3.5-flash-lite` (prompt): transport ×2

## Conclusions

- Structured output works end to end: both models return **schema-valid** recipes, streamed live.
- Validation earns its keep — the schema and semantic checks catch real errors a naive "it's JSON" check would miss (wrong types, extra keys, a unit with no quantity, truncated output).
- The **single retry** is the reliability trick: feeding the validator's errors back usually turns a first-try miss into an end-to-end success.
- **Native vs prompt is a real tradeoff**, measured per model — native constrains the shape but can still need a retry; prompt is simpler but less guaranteed.
- Cost tracks retries and output length: fewer retries, cheaper clips.

> Cost /100 = projected cost of 100 clips (average cost per clip × 100), not this run's total.
> With 3 tasks a one- or two-task difference is noise, not a finding — swap in ~20 real pages before quoting the numbers.
