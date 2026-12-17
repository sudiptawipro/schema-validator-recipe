# Voiceover script (timestamped) — Recipe Clipper demo

Target length ~3:10. Timestamps are a guide — nudge them to match your actual recording.
The demo opens on **`architecture.html`** (the pipeline diagram), then switches to the extension.
Paste the **spoken lines only** into an AI-voice tool.

| Time | On screen | Say (voiceover) |
|------|-----------|-----------------|
| 0:00 | `architecture.html` — top of the diagram | "Before I open the app, here's what's actually happening under the hood. We read the recipe page's visible text, wrap it in a prompt with our rules and a target JSON schema, and send it to two Gemini models — their answers stream back live." |
| 0:18 | The three gates + retry loop | "Then, in the extension, every reply has to pass three gates: is it valid JSON, does it match the schema, and do the values make sense. If all three pass, we get clean JSON. If any fails, we retry once and feed the exact errors back — and that single retry rescues most misses. Gemini only enforces the shape; our gates are stricter." |
| 0:40 | Switch to the extension + recipe page | "Now the real thing — here's the extension running next to a recipe page." |
| 0:50 | Click **Clip this page** | "I press Clip this page, and both models start streaming their answers live, right here in the JSON panel." |
| 1:02 | Model comparison cards | "At the top, the model comparison shows how each one did — whether the JSON was valid, on the first try, how fast, and the cost." |
| 1:14 | Clipped section | "Below that, the Clipped section shows the finished recipe each model produced — title, ingredients, and steps. That's the actual useful output." |
| 1:28 | Turn **Native off**, **Force failure on**, clip | "Now let me force a failure. I'll turn native schema off, turn force-failure on, and clip again." |
| 1:40 | Red fields in the JSON | "The first reply is rejected. The failing fields are marked in red, with a plain-language note — a quantity written as text, an extra field, and a step numbered zero." |
| 1:57 | Attempts / retry | "The retry hands the model its own error and asks again. One model fixes everything and comes back valid. The other still slips up — which shows the retry helps, but isn't a guarantee." |
| 2:15 | Validation & attempts | "This section shows every attempt in full — exactly what failed, and what passed." |
| 2:25 | **Under the hood** tab | "The Under the hood tab explains those same three checks in plain words, plus the exact schema." |
| 2:40 | **Benchmark** tab | "And the Benchmark tab has the frozen results — both models, two modes, with success rate, valid-JSON rate, speed, and cost." |
| 2:55 | GitHub repo | "Everything's on GitHub — the extension, the evaluation harness, and the results. Thanks for watching." |

### Spoken lines only (for pasting into a TTS tool)
Before I open the app, here's what's actually happening under the hood. We read the recipe page's visible text, wrap it in a prompt with our rules and a target JSON schema, and send it to two Gemini models — their answers stream back live.
Then, in the extension, every reply has to pass three gates: is it valid JSON, does it match the schema, and do the values make sense. If all three pass, we get clean JSON. If any fails, we retry once and feed the exact errors back — and that single retry rescues most misses. Gemini only enforces the shape; our gates are stricter.
Now the real thing — here's the extension running next to a recipe page.
I press Clip this page, and both models start streaming their answers live, right here in the JSON panel.
At the top, the model comparison shows how each one did — whether the JSON was valid, on the first try, how fast, and the cost.
Below that, the Clipped section shows the finished recipe each model produced — title, ingredients, and steps. That's the actual useful output.
Now let me force a failure. I'll turn native schema off, turn force-failure on, and clip again.
The first reply is rejected. The failing fields are marked in red, with a plain-language note — a quantity written as text, an extra field, and a step numbered zero.
The retry hands the model its own error and asks again. One model fixes everything and comes back valid. The other still slips up — which shows the retry helps, but isn't a guarantee.
This section shows every attempt in full — exactly what failed, and what passed.
The Under the hood tab explains those same three checks in plain words, plus the exact schema.
And the Benchmark tab has the frozen results — both models, two modes, with success rate, valid-JSON rate, speed, and cost.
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
