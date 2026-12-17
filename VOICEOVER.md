# Voiceover script (timestamped) — Recipe Clipper demo

Target length ~2:20. Timestamps are a guide — nudge them to match your actual recording.
The demo opens on **`architecture.html`** (the pipeline diagram) and does most of the explaining
there; once you reach the extension, keep the narration short — just show each piece working.
Paste the **spoken lines only** into an AI-voice tool.

| Time | On screen | Say (voiceover) |
|------|-----------|-----------------|
| 0:00 | `architecture.html` — top of the diagram | "Before I open the app, here's what's actually happening. We read the recipe page's visible text, wrap it in a prompt with our rules, and send it to two Gemini models — their answers stream back live." |
| 0:18 | The three gates + retry loop | "Then, in the extension, every reply passes three gates: is it valid JSON, does it match the schema, and do the values make sense. If all three pass, we get clean JSON; if any fails, we retry once with the exact errors — and that single retry rescues most misses." |
| 0:36 | The two modes (native / prompt-only) | "I also show the two ways we call the model: native, where the schema is enforced as it decodes, and prompt-only, where we just ask for JSON. Gemini only enforces the shape; our gates are stricter — and that's the comparison in the benchmark." |
| 0:52 | Switch to the extension + recipe page | "Now the real thing — the extension next to a recipe page." |
| 0:58 | Click **Clip this page** | "I clip the page. Both models stream live, and the comparison up top shows valid, first-try, speed and cost — exactly the flow from the diagram." |
| 1:12 | Turn **Native off**, **Force failure on**, clip | "Now the retry. I force a bad reply — it's rejected, and the failing fields turn red." |
| 1:26 | Attempts / retry | "The retry feeds those errors back, and attempt two is valid. One model recovers, the other doesn't — so the retry helps, but isn't a guarantee." |
| 1:42 | **Under the hood** tab | "The Under the hood tab has those three checks in plain words, plus the exact schema." |
| 1:54 | **Benchmark** tab | "And the Benchmark tab has the frozen numbers — both models, native versus prompt-only, with the failure reasons spelled out." |
| 2:08 | GitHub repo | "Everything's on GitHub — the extension, the evaluation harness, and the results. Thanks for watching." |

### Spoken lines only (for pasting into a TTS tool)
Before I open the app, here's what's actually happening. We read the recipe page's visible text, wrap it in a prompt with our rules, and send it to two Gemini models — their answers stream back live.
Then, in the extension, every reply passes three gates: is it valid JSON, does it match the schema, and do the values make sense. If all three pass, we get clean JSON; if any fails, we retry once with the exact errors — and that single retry rescues most misses.
I also show the two ways we call the model: native, where the schema is enforced as it decodes, and prompt-only, where we just ask for JSON. Gemini only enforces the shape; our gates are stricter — and that's the comparison in the benchmark.
Now the real thing — the extension next to a recipe page.
I clip the page. Both models stream live, and the comparison up top shows valid, first-try, speed and cost — exactly the flow from the diagram.
Now the retry. I force a bad reply — it's rejected, and the failing fields turn red.
The retry feeds those errors back, and attempt two is valid. One model recovers, the other doesn't — so the retry helps, but isn't a guarantee.
The Under the hood tab has those three checks in plain words, plus the exact schema.
And the Benchmark tab has the frozen numbers — both models, native versus prompt-only, with the failure reasons spelled out.
Everything's on GitHub — the extension, the evaluation harness, and the results. Thanks for watching.

---

## Turn this text into AI voice, then merge it

**1. Make the voiceover (text → audio)**
- **ElevenLabs** (elevenlabs.io) — best quality; free tier is plenty for this. Paste the spoken lines, pick a voice, download an MP3.
- Free alternatives: **CapCut** or **Microsoft Clipchamp** (both have built-in text-to-speech and also edit video).

**2. Merge the MP3 with your screen recording**
- **Easiest (no code):** open **CapCut** (or Clipchamp / Descript) → import your screen recording → add the voiceover MP3 as an audio track → line it up to the on-screen actions → export MP4. CapCut can even generate the TTS in the same project, so you skip step 1.
- **One command (ffmpeg):** replaces the video's audio with your voiceover:
  `ffmpeg -i screen.mov -i voice.mp3 -c:v copy -c:a aac -shortest demo.mp4`

**Tip:** record the screen first, then fit the narration to it (or lightly trim pauses in the recording to match). Doing voice last is easier than trying to talk and click at the same time.
