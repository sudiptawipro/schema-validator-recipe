# Demo video script — Recipe Clipper

A ~2.5-minute screen recording. Read the **Say** lines aloud while doing the **Do** actions.
Keep it to one or two takes; small stumbles are fine.

## Before you hit record
- Reload the extension at `chrome://extensions` (↻) so it's the latest build.
- Open **Settings** once and confirm: API key saved, both models discovered, prices entered
  (`gemini-3.1-flash-lite` 0.25 / 1.50, `gemini-3.5-flash-lite` 0.30 / 2.50).
- Have a real recipe page open in a tab (e.g. from BBC Good Food) and the side panel open.
- Recording: press **⌘⇧5 → Options → pick your microphone → Record Entire Screen**.

---

## 1 · What it is  (0:00–0:15)
**Do:** Show the side panel next to the recipe page.
**Say:** "This is a Chrome extension that turns any recipe web page into clean,
schema-validated JSON — using two Gemini models so I can compare them side by side."

## 2 · Clip this page  (0:15–1:00)
**Do:** Click **Clip this page**. Let both columns stream.
**Say:** "I press Clip this page. Both models stream their output live. Every reply is
checked against a strict JSON schema, and this table compares them — did it produce valid
JSON, on the first try, how fast, and the cost. The newer, cheaper model here is also the
more reliable one."

## 3 · The validation + retry  (1:00–1:45)
**Do:** Turn **Native schema OFF**, turn **Force failure ON**, click **Clip this page**.
Point at Attempt 1's red errors, then Attempt 2.
**Say:** "The core idea is: validate every reply, and retry once. To show that, I'll force a
bad response. Attempt one is rejected — you can see the exact validator errors. The retry
feeds those errors back to the model, and attempt two comes back valid. That's the recovery
loop working."

## 4 · Benchmark & honesty  (1:45–2:20)
**Do:** Open the **Benchmark** tab. Scroll the two baseline tables and the failure column.
**Say:** "These are baseline numbers from a repeatable test. Notice native schema isn't a
guarantee — a model can still return broken JSON or break a logic rule — so we always
validate. The failure column says why, in plain language. And because I'm on the free tier,
real cost is zero; these are list-price-equivalent numbers, dated so they're auditable."

## 5 · Close  (2:20–2:35)
**Do:** Briefly show the GitHub repo page.
**Say:** "The whole thing is on GitHub — the extension, the evaluation harness, and the
results — fully reproducible. Thanks for watching."

---

### Tips
- If a model is briefly slow or hits a busy error, just clip again — it's a live API.
- For the retry demo, **Native schema must be OFF** or the forced failure gets auto-corrected.
- Keep the panel a bit wider so the comparison tables are easy to read on screen.
