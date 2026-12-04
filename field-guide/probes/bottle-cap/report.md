# Probe: Bottle cap

- **Spec:** `library/docs/specs/bottle-cap.md`, status "draft 0.2, 2026-12-04"
- **Spec commit:** `55b9e32`, repo at `164d0af`. The spec, shared lists, map and template had no unsaved changes. The shared probe tools did.
- **Built:** 2 variants × crimped and unused (4 models), plus "bent" and "flattened" on both. Probed 2026-12-04.
- **Evidence:** `results.json` (every measurement), `shots/`. To redo: `node field-guide/probes/tools/run.mjs bottle-cap`, then `node field-guide/probes/bottle-cap/extra-shots.mjs` for the flattened, underside, fold and enlarged shots.
- **Sources:** built from the spec, the shared lists and map part 3. I also read the spun profile recipe page and the spec template for background. No size or shape in `build.js` comes from them.

## Result

| Check | Result | Measured |
|---|---|---|
| Triangles (tiny: 20 to 100) | pass | 80 on every whole model. Bent 128 and flattened 80, under the 200 the shared lists allow when damaged. `results.json` marks bent as failing, which is a tool fault (see "What failed", 6). |
| Texture (tiny: 128, one set) | pass | 128, one texture set: a color map and a normal map for the flutes |
| Sizes within 1 mm | pass, on guessed measuring points | Diameters pass at the polygon's corners, the shared lists' rule (crimped 28.89 and 32.1, uncrimped 32 and 35, inside 27 and 30). Height 6 and shoulder radius 2 pass. Where the diameters sit on the cap is guessed (guesses 4 to 6). |
| Pivot at base center, front +Z | pass | Base at y = 0, centered. The print's top points to −Z, as the spec says, and reads upright in the hero shot. |
| One material | pass | 1 on every model, liner included (guess 11) |
| Readable at 0.6 m | fail | About 42 px wide on a 1920 × 1080 frame. Must-have 1, the round flat top with its face, reads. Must-have 2, the toothed skirt, doesn't: a few faint stripes, and a smooth edge. |
| At 10 m | pass, barely | 2 px: a faint reddish dot |
| Damage keeps the texture layout | pass | All 4 damaged models use only texels the whole model uses (0 extra, at 128 × 128) |
| Variants from sizes alone | pass | Both variants come out of their sizes. The build never asks a variant's name. |
| Range corners | pass | All 4 corners of height and shoulder radius give parts that fit, for both variants and states |

Shots: `sheet.png` (all variants and states), `sheet-damaged.png` (bent), `near.png` (0.6 m), `near-zoom-*` (0.6 m, enlarged 8 times), `far-10m.png`, `hero-*`, `top-*` (tilt 60), `under-*` (the inside, from below), `bent-from-the-side.png`, `bent-lifted-side-away.png`, `texture.png`.

## What the numbers mean

**A very small object.** At arm's length the whole cap is about 42 pixels wide. The 21 flutes come to one every 4.3 mm round the skirt, about 7 pixels, but each is shallow, and the spec puts them in the normal map. A normal map changes how light falls on a surface. It can't change the edge you see against the background. So the stripes can show, but teeth can't.

**8 sides.** The spec asks whether 8 sides read round at arm's length. On the crimped and unused caps they nearly do: the corners barely show (`near-zoom-crimped.png`). On the flattened cap they don't: it reads as a flat red octagon (`near-zoom-flattened.png`).

**Corners and flats.** Measured across two flat sides the cap is 2.2 to 2.7 mm narrower than from corner to corner. The shared lists say corners, so this passes.

**Triangles.** 80 for a whole cap: 40 outside, 32 for the inside wall and 8 for the liner. The inside costs half, and it earns it: from below, the gold lacquer and pale liner read clearly (`under-26-mm-crimped.png`).

## Guesses

Each guess is the smallest one that let the build go on. The code marks each one (`// guess 3`).

| # | What the spec didn't say | The guess |
|---|---|---|
| 1 | How many sides, in a class that gives 6 to 8 | 8 |
| 2 | The shoulder's shape. 3 rings leave no ring inside the curve, and "shoulder radius" doesn't say what it measures. | A straight slant from the skirt's top to the top's edge, as tall and as wide as the shoulder radius |
| 3 | The sheet's thickness ("one sheet in", with no number) | 0.2 mm |
| 4 | Where the inside diameter sits. The prose says "just under the top"; Open calls it unchecked. | The inside wall at the skirt's top. The outside there is one sheet further out. |
| 5 | Where the crimped diameter sits | At the skirt's edge, its widest point. The skirt runs straight to the skirt's top, so it leans out 0.75 mm a side. |
| 6 | What "flares straight down, at the uncrimped diameter" means | A straight cone from the same skirt top to the uncrimped diameter at the edge. Same height. |
| 7 | What closes the sheet at the skirt's edge | Nothing: inside and outside meet there |
| 8 | The liner's size, thickness and reach | It is the flat inside of the top, with no thickness |
| 9 | Which edges are soft | Skirt and shoulder shade smooth together, with a hard edge at the top |
| 10 | The texture layout | Top print and liner as two discs on the top half, outside and inside walls as two strips below, a spot for broken edges |
| 11 | One material for steel and a plastic liner | One painted steel material. The liner differs only in color. |
| 12 | Tint colors | Placeholders: red cap, gold inside, off-white liner |
| 13 | The print and its letter size | A ring and "PROBE", as big as fits: letters about 3.5 mm tall |
| 14 | Bent: which side lifts, and how far. "About a third of the way in" gives the line. | The front (+Z) side, folded up 30°, a third of the crimped diameter in from that edge |
| 15 | Bent: how far the flutes splay | The lifted side's edge goes out to the uncrimped diameter's width |
| 16 | Flattened: how thick the result is, and what happens to the shoulder | 1 mm tall, edge at the uncrimped diameter, top the same width, shoulder pressed halfway down |
| 17 | The flutes' shape and depth, and whether the shoulder and inside have them | A smooth wave tilting the surface up to about 37°, on the skirt only, outside and inside |

## What failed

1. **The skirt doesn't read as a toothed edge.** Close up the flutes are soft vertical stripes (`hero-26-mm-crimped.png`). At 0.6 m only a few highlights show on the lit side, and the edge is smooth. From tilt 60 they almost vanish (`top-26-mm-crimped.png`). Real teeth in the outline would need about 42 points round the bottom edge, which by estimate (not built) puts a whole cap near 150 triangles, over 100.
2. **The crimped cap doesn't look crimped.** The prose says the skirt is "crimped in under the bottle's lip", but 3 rings and these sizes give nowhere to tuck it in: with the inside diameter at the skirt's top, the wider crimped diameter makes the skirt lean *out*. Crimped and unused then differ only in how far it leans, about 2 px a side at 0.6 m (`near-zoom-crimped.png`, `near-zoom-unused.png`).
3. **The fold hides at the hero angle.** The lifted front side at 30° is seen exactly edge-on from tilt 30, so a third of the top and its print disappear (`hero-26-mm-bent.png`). The prose says "The print stays". From the side the fold is clear (`bent-from-the-side.png`). My two guesses caused this together; the spec settles neither.
4. **The flattened cap loses its frill.** "A flat frilled ring" comes out as an octagon with straight edges. The normal map's ripples show close up (`hero-26-mm-flattened.png`) and not at 0.6 m.
5. **The print's letters don't read.** At 0.6 m and the hero angle they are about 3 px tall. The map's brand rule, scaled to arm's length, asks for about 7.5 mm letters, and a five-letter name that size doesn't fit on a 23.5 mm top. Must-have 1 allows a plain face, so this alone fails nothing.
6. **Tool fault: damaged models get no extra triangles.** `read-spec.mjs` looks for the words "twice the triangles" in the shared lists, which now say "twice the top of their class's triangle range". Every probe's `spec.json` has `damageFactor: 1`. Bent (128) is wrongly marked as failing.
7. **The probe's own mistake:** on the flared skirt the flute stripes kink along a diagonal across each side (`hero-26-mm-unused.png`). A rectangular strip of texture doesn't lie evenly on a cone with 8 flat sides.

**Only in the prose.** A builder reads the block, but these are only below it: an unused cap is never bent (the block allows both damages on both states), what crimped and unused look like, and that the unused cap's outline is the uncrimped diameter. The build takes the last two from the state's name.

Not tested: the cap on a sealed bottle (and whether it then takes the bottle's 12 sides), wear and rust looks, labels as their own axis, a flattened unused cap, and whether the 26 mm cap fits the beer bottle's finish.

## What the spec could add

Each says where it belongs, using the map's "How we keep it clean" table. These are suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Reword must-have 2 to what can read at 0.6 m, like "a short skirt striped with even flutes", and let the flutes be shaded in the color texture as well as the normal map (not tested) | The spec |
| 2 | Settle the skirt's profile: where the inside and crimped diameters are measured, whether the crimped skirt leans in or out, and what the unused cone starts from. A ratio for the skirt top's diameter would do it. | The spec |
| 3 | Give bent its numbers: which side of the print lifts, the fold angle and the splay. Pick a side and angle that aren't edge-on at the hero angle; lifting a side other than the front is the simplest. | The spec |
| 4 | Say how flat "flattened" is. If the frill matters, let the flattened cap model it as teeth in the outline: by estimate about 150 triangles, inside the damaged budget (not built). | The spec |
| 5 | Put the sheet's thickness in the inner face's phrase | The spec |
| 6 | Say what the shoulder radius measures with only 3 rings, or add a fourth ring for the curve | The spec |
| 7 | Say the liner is only a color on the inside of the top, and give its tint a usual color | The spec |
| 8 | Put "unused is never bent" in the block. There is no way to say it yet. | The template |
| 9 | Close the Open question on sides: 8 is enough for crimped and unused; the flattened ring shows its corners | The spec |
| 10 | Say how small print should be judged: the 25 mm brand rule can't be met on a cap | Map part 3, beside the brand rule |
| 11 | The recipe's texture step gives the top half of the sheet to the straight body "where the label goes". On a cap the label is on the top. | Map part 5, the spun profile page |
| 12 | Tool: fix the damage budget match in `read-spec.mjs` | Probe tools |
| 13 | Tool: have `run.mjs` shoot every damage, not only the first, and add an enlarged judging-distance shot for tiny objects (done here by `extra-shots.mjs`) | Probe tools |

The first two matter most: they decide whether a cap reads as a cap with crimped teeth. Number 12 touches every probe.
