# Demo video script — Recipe Clipper

A ~2.5-minute screen recording. Read the **Say** lines aloud while doing the **Do** actions.
Keep it to one or two takes; small stumbles are fine.

> Most of the explaining happens on the diagram (section 1). In the app, keep the narration
> short — just show each piece doing what the diagram already described.

## Before you hit record
- Open **`architecture.html`** in a browser tab (double-click the file) — the demo **starts there**.
- Reload the extension at `chrome://extensions` (↻) so it's the latest build.
- Open **Settings** once and confirm: API key saved, both models discovered, prices entered
  (`gemini-3.1-flash-lite` 0.25 / 1.50, `gemini-3.5-flash-lite` 0.30 / 2.50).
- Have a real recipe page open in a tab (e.g. from BBC Good Food) and the side panel open.
- Recording: press **⌘⇧5 → Options → pick your microphone → Record Entire Screen**.

---

## 1 · The pipeline  (0:00–0:55)
**Do:** Show **`architecture.html`** full-screen. Walk down the diagram as you talk.
**Say:** "Before I show the app, here's what's actually happening under the hood. We read the
recipe page's visible text, wrap it in a prompt with our rules and a target schema, and send
it to two Gemini models — the answer streams back live. Then, in the extension, every reply
has to pass three gates: is it valid JSON, does it match the schema, and do the values make
sense — step order, no duplicate ingredients, a unit needs a quantity. If all three pass, we
get clean JSON. If any fails, we retry once and feed the exact errors back — and that single
retry rescues most misses. Gemini only ever enforces the *shape*; our three gates are
stricter, and that's the whole point of the project. I also show the two ways we call the
model — *native*, where the schema is enforced, and *prompt-only*, where we just ask for JSON
— which is the comparison in the benchmark."

## 2 · Over to the app  (0:55–1:05)
**Do:** Switch to the recipe page with the side panel open.
**Say:** "Now the real thing — here's the extension running next to a recipe page."

## 3 · Clip this page  (1:05–1:30)
**Do:** Click **Clip this page**. Let both columns stream.
**Say:** "Here it is for real. I clip the page — both models stream live, and the comparison
up top shows valid / first-try / speed / cost. Exactly the flow from the diagram."

## 4 · The retry, live  (1:30–2:00)
**Do:** Turn **Native schema OFF**, turn **Force failure ON**, click **Clip this page**.
Point at Attempt 1's red errors, then Attempt 2.
**Say:** "Now the retry I described. I force a bad reply — attempt one is rejected, errors in
red. The retry feeds those back and attempt two is valid. One model recovers, the other
doesn't — so the retry helps, but isn't a guarantee."

## 5 · Benchmark & honesty  (2:00–2:20)
**Do:** Open the **Benchmark** tab. Scroll the two baseline tables and the failure column.
**Say:** "The Benchmark tab has the frozen numbers — both models, native versus prompt-only,
with the failure reasons in plain language. And since I'm on the free tier, the cost column is
a dated list-price estimate, not a real charge."

## 6 · Close  (2:20–2:35)
**Do:** Briefly show the GitHub repo page.
**Say:** "The whole thing is on GitHub — the extension, the evaluation harness, and the
results — fully reproducible. Thanks for watching."

---

### Tips
- If a model is briefly slow or hits a busy error, just clip again — it's a live API.
- For the retry demo, **Native schema must be OFF** or the forced failure gets auto-corrected.
- Keep the panel a bit wider so the comparison tables are easy to read on screen.
