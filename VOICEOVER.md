# Voiceover script (timestamped) — Recipe Clipper demo

Target length ~2:40. Timestamps are a guide — nudge them to match your actual recording.
Paste the **spoken lines only** into an AI-voice tool.

| Time | On screen | Say (voiceover) |
|------|-----------|-----------------|
| 0:00 | The side panel | "This is Recipe Clipper — a Chrome extension that turns any recipe page into clean, schema-validated JSON, using two Gemini models side by side." |
| 0:12 | Click **Clip & compare** | "I'm on a recipe page. I press Clip and compare, and both models start streaming their answers live, right here in the JSON panel." |
| 0:24 | Model comparison cards | "At the top, the model comparison shows how each one did — whether the JSON was valid, on the first try, how fast, and the cost." |
| 0:36 | Clipped section | "Below that, the Clipped section shows the finished recipe each model produced — title, ingredients, and steps. That's the actual useful output." |
| 0:50 | — | "The core idea of the project is that we don't just trust the model. Every reply is checked against a strict schema, and if it fails, we retry once with the error." |
| 1:05 | Turn **Native off**, **Force failure on**, clip | "Let me show that. I'll turn native schema off, turn force-failure on, and clip again." |
| 1:17 | Red fields in the JSON | "Now watch the JSON. The first reply is rejected. The failing fields are marked in red, with a plain-language note — a quantity written as text, an extra field, and a step numbered zero." |
| 1:34 | Attempts / retry | "The retry hands the model its own error and asks again. One model fixes everything and comes back valid. The other still slips up — which shows the retry helps, but isn't a guarantee." |
| 1:52 | Validation & attempts | "This section shows every attempt in full — exactly what failed, and what passed." |
| 2:02 | **Under the hood** tab | "The Under the hood tab explains the three checks in plain words — is it valid JSON, does it match the schema, do the values make sense — plus the exact schema." |
| 2:17 | **Benchmark** tab | "And the Benchmark tab has the frozen results — both models, two modes, with success rate, valid-JSON rate, speed, and cost." |
| 2:32 | GitHub repo | "Everything's on GitHub — the extension, the evaluation harness, and the results. Thanks for watching." |

### Spoken lines only (for pasting into a TTS tool)
This is Recipe Clipper — a Chrome extension that turns any recipe page into clean, schema-validated JSON, using two Gemini models side by side.
I'm on a recipe page. I press Clip and compare, and both models start streaming their answers live, right here in the JSON panel.
At the top, the model comparison shows how each one did — whether the JSON was valid, on the first try, how fast, and the cost.
Below that, the Clipped section shows the finished recipe each model produced — title, ingredients, and steps. That's the actual useful output.
The core idea of the project is that we don't just trust the model. Every reply is checked against a strict schema, and if it fails, we retry once with the error.
Let me show that. I'll turn native schema off, turn force-failure on, and clip again.
Now watch the JSON. The first reply is rejected. The failing fields are marked in red, with a plain-language note — a quantity written as text, an extra field, and a step numbered zero.
The retry hands the model its own error and asks again. One model fixes everything and comes back valid. The other still slips up — which shows the retry helps, but isn't a guarantee.
This section shows every attempt in full — exactly what failed, and what passed.
The Under the hood tab explains the three checks in plain words — is it valid JSON, does it match the schema, do the values make sense — plus the exact schema.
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
