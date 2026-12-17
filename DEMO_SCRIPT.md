# Demo video script — Recipe Clipper

A ~3-minute screen recording. Read the **Say** lines aloud while doing the **Do** actions.
Keep it to one or two takes; small stumbles are fine.

## Before you hit record
- Open **`architecture.html`** in a browser tab (double-click the file) — the demo **starts there**.
- Reload the extension at `chrome://extensions` (↻) so it's the latest build.
- Open **Settings** once and confirm: API key saved, both models discovered, prices entered
  (`gemini-3.1-flash-lite` 0.25 / 1.50, `gemini-3.5-flash-lite` 0.30 / 2.50).
- Have a real recipe page open in a tab (e.g. from BBC Good Food) and the side panel open.
- Recording: press **⌘⇧5 → Options → pick your microphone → Record Entire Screen**.

---

## 1 · The pipeline  (0:00–0:50)
**Do:** Show **`architecture.html`** full-screen. Walk down the diagram as you talk.
**Say:** "Before I show the app, here's what's actually happening under the hood. We read the
recipe page's visible text, wrap it in a prompt with our rules and a target schema, and send
it to two Gemini models — the answer streams back live. Then, in the extension, every reply
has to pass three gates: is it valid JSON, does it match the schema, and do the values make
sense — step order, no duplicate ingredients, a unit needs a quantity. If all three pass, we
get clean JSON. If any fails, we retry once and feed the exact errors back — and that single
retry rescues most misses. Gemini only ever enforces the *shape*; our three gates are
stricter, and that's the whole point of the project."

## 2 · Over to the app  (0:50–1:05)
**Do:** Switch to the recipe page with the side panel open.
**Say:** "Now the real thing — here's the extension running next to a recipe page."

## 3 · Clip this page  (1:05–1:45)
**Do:** Click **Clip this page**. Let both columns stream.
**Say:** "I press Clip this page. Both models stream their output live. Every reply is
checked against a strict JSON schema, and this table compares them — did it produce valid
JSON, on the first try, how fast, and the cost. The newer, cheaper model here is also the
more reliable one."

## 4 · The validation + retry  (1:45–2:30)
**Do:** Turn **Native schema OFF**, turn **Force failure ON**, click **Clip this page**.
Point at Attempt 1's red errors, then Attempt 2.
**Say:** "The core idea is: validate every reply, and retry once. To show that, I'll force a
bad response. Attempt one is rejected — you can see the exact validator errors. The retry
feeds those errors back to the model, and attempt two comes back valid. That's the recovery
loop working."

## 5 · Benchmark & honesty  (2:30–3:00)
**Do:** Open the **Benchmark** tab. Scroll the two baseline tables and the failure column.
**Say:** "These are baseline numbers from a repeatable test. Notice native schema isn't a
guarantee — a model can still return broken JSON or break a logic rule — so we always
validate. The failure column says why, in plain language. And because I'm on the free tier,
real cost is zero; these are list-price-equivalent numbers, dated so they're auditable."

## 6 · Close  (3:00–3:15)
**Do:** Briefly show the GitHub repo page.
**Say:** "The whole thing is on GitHub — the extension, the evaluation harness, and the
results — fully reproducible. Thanks for watching."

---

### Tips
- If a model is briefly slow or hits a busy error, just clip again — it's a live API.
- For the retry demo, **Native schema must be OFF** or the forced failure gets auto-corrected.
- Keep the panel a bit wider so the comparison tables are easy to read on screen.
