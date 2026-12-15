# Frozen corpus

Each `.txt` file is one task: the visible text of a page, saved so the inputs never
change between runs. That is the whole point — a baseline you can re-run and compare.

## Adding real pages

On a recipe page, in DevTools console:

```js
copy(document.body.innerText.replace(/\n{3,}/g, '\n\n').trim())
```

Paste into `NN-slug.txt`. Aim for ~20 files across these buckets:

| Count | Bucket | What it stresses |
|---|---|---|
| 5 | clean, well-structured recipe pages | baseline competence |
| 5 | blog-style, buried under preamble | finding the recipe at all |
| 3 | ranges and fractions (`2–3 cloves`, `½ cup`) | `quantity` must be a number |
| 3 | unusual units (`a knob of butter`, `1 sachet`) | the `unit` enum |
| 2 | a recipe roundup page, and a non-recipe page | graceful `NOT_A_RECIPE` handling |

The `00-*` files here are small synthetic fixtures so the harness runs before you
have collected real pages. They are **not** a substitute for real ones — replace or
supplement them before reporting any numbers, and say in the writeup which you used.
