# Probe: Bottle cap, second round

- **Spec:** `library/docs/specs/bottle-cap.md`, status "draft 0.3, 2026-12-05", format 6
- **Spec commit:** `a2e6aeb`, repo at `9f40030`. The spec, shared lists, map and template had no unsaved changes.
- **Built:** 2 variants × crimped and unused (4 models), plus "bent" and "flattened" on both variants. Probed 2026-12-05.
- **Why:** backlog phase 0: "rework the damaged cap. First check whether the spec is missing something or the build got it wrong."
- **Evidence:** `results.json` (every measurement), `shots/`. To redo: `node field-guide/probes/tools/run.mjs bottle-cap`, then `node field-guide/probes/bottle-cap/extra-shots.mjs` for the underside, the fold from other sides, the 45° comparison and the enlarged arm's-length shots.
- **Pages read beyond the spec, shared lists and map:** the spun profile recipe page (the spec's `recipe` line). It settles guess 10's broken-edge spot: every damage keeps the layout, with a spot for broken edges.
- **First round:** [report-1.md](report-1.md). What changed is under "Since the first probe".
- **Newer draft:** while this report was written, draft 0.4 arrived. It adds only a line on closures for the beer bottle's foil and wax. Nothing here depends on it. Rerun on drafts 0.4 and 0.5 on 2026-12-06, for the beer bottle's crown cap: the same results. Draft 0.5 changes only the cap on a bottle, which the beer bottle's probe builds. Rerun again later on 2026-12-06 for the owner's agreed triangle step answers: the same results. A cap is a tiny object, so the small class's new 10 to 16 sides don't touch it, and its own ladder stays 60, 80, 96.

## The answer to the backlog question

**Mostly the spec, partly the build.** Draft 0.2 left both damages to guesses. The first probe guessed the front side for the fold, which the hero angle sees edge-on, and an octagon for the flattened ring. Draft 0.3 now names the side, the angle, the splay, how flat and how wide, and the 21-point frill. Built from it, both damages read. Three things are still left to guesses: how the inside fits under the flutes, how deep the frill's dips are, and how strong the flute shading is.

## Result

| Check | Result | Measured |
|---|---|---|
| Triangles (tiny: 20 to 100; damaged up to 200) | pass | 80 on every whole model. Bent 128, flattened 168. |
| Texture (tiny: 128, one set) | pass | 128: a color map and a normal map for the flutes |
| Sizes within 1 mm | pass | Inside 27, skirt top 29.7, crimped 28.89, uncrimped 32 (26 mm cap), height 6, shoulder radius 2, on both variants. Diameters at the polygon's corners, as the shared lists say. |
| Pivot at base center, front +Z | pass | Base at y = 0, centered. The print's top points to −Z. |
| One material | pass | 1 on every model, liner included (guess 11) |
| Readable at 0.6 m | pass | About 38 px tall and 42 px wide. The round printed top reads, and the flutes now read as light and dark stripes round the skirt (`near-zoom-crimped.png`). |
| At 10 m | pass, barely | 2 px: a reddish dot |
| Damage keeps the texture layout | pass | No damaged model uses a texel the whole one doesn't. Flattened leaves 818 of the whole cap's texels unused. |
| Variants from sizes alone | pass | The build never asks a variant's name |
| Range corners and ends | pass | 4 of 4 corners fit. Height 5 and 7, shoulder radius 1 and 3: all fit, all 80 triangles. |

Shots: `sheet.png`, `sheet-damaged.png`, `near.png`, `near-zoom-*` (0.6 m, enlarged 8 times), `far-10m.png`, `hero-*`, `top-*`, `under-*`, `bent-from-the-side.png`, `bent-from-behind.png`, `ends.png`, `texture.png`.

## The damages

**Bent** (`hero-26-mm-bent.png`, `near-zoom-bent.png`). The back third lifts 30°, toward the camera. The print now tilts toward the viewer instead of vanishing edge-on, and the lifted side's edge splays out to the uncrimped width. At arm's length it reads as a crease across the top and a small step in the outline at the back. It is right by the spec, but quiet.

**30° or 45°.** The shared lists say about 30°. Built at 45° for comparison only (`hero-26-mm-bent-45.png`, `near-zoom-bent-45.png`), the lifted side breaks the round outline clearly and the crease is plain at arm's length. The model keeps 30°. **Recommendation:** for something this small, let the cap's spec ask for about 45°. It is the spec's call, not the probe's.

**Flattened** (`hero-26-mm-flattened.png`, `near-zoom-flattened.png`). A flat ring of 21 points round the printed top, 1.2 mm tall and 1.3 times the skirt top's width at the tips. It reads as a stepped-on cap at arm's length, not as an octagon. 168 triangles, a little over the spec's estimate of 150 and well under 200.

## Guesses

Numbers carry over from the first round. Those now settled are left out and listed under "Since the first probe". The code marks each one (`// guess 4`).

| # | What the spec didn't say | The guess |
|---|---|---|
| 1 | How many sides, in a class that gives 6 to 8 | 8. The spec now says "at 8 sides … it reads round", so this is nearly settled. |
| 4 | How the inside fits under the flutes. The inner face is "one sheet, about 0.2 mm, in from the outside", but the inside diameter is 1.35 mm in from the skirt top's diameter. | The inside wall runs at the inside diameter, and its shoulder at the same slant, one sheet down. The gap between them is the flutes' depth. |
| 7 | What closes the sheet at the skirt's edge | Nothing: inside and outside meet there |
| 8 | The liner's thickness | None: it is the color of the top's inside. The spec now says "drawn only as its color there". Settled. |
| 9 | Which edges are soft | Skirt and shoulder shade smooth together, with a hard edge at the top |
| 10 | The texture layout | Top print and liner as two discs, the outside and inside walls as two strips, a broken-edge spot (the recipe asks for one) |
| 11 | One material for steel and a plastic liner | One painted-steel material. The liner differs only in color. |
| 12 | Tint colors | The shade for each color word, and the print, are placeholders. The colors themselves now come from the spec (see the note at the end). |
| 13 | The print | A ring and "PROBE", as big as fits. At 0.6 m it reads as a ring, which the spec now says is enough. |
| 14 | Bent: "a third of the way in" from the edge, but a third of which width | A third of the skirt top's width |
| 16 | Flattened: "1.3 times as wide" as what, and what the top does | 1.3 times the skirt top's width, at the frill's tips. The top keeps its width. |
| 17 | The flutes' depth in the normal map | A smooth wave tilting the surface up to 37°, on the skirt only, outside and inside |
| 18 | Flattened: how deep the frill's dips are | 1.2 mm in from the tips |
| 19 | How strongly the color texture shades the flutes | A light and a dark stripe per flute, 18% either way |
| 20 | Flattened: how the ring falls from the top to the frill | Straight down to the outline, the tips on the ground and the dips raised a little (0.35 of the flat height), so the frill shows in the outline from the hero angle |

## What the spec could add

These are suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Settle the inside: say that the gap between the skirt top and the inside diameter is the flutes' depth, so the inner face is one sheet in only at the top. Or bring the two diameters within a sheet of each other. | The spec |
| 2 | Say what "a third of the way in" and "1.3 times as wide" are measured on. The skirt top is the obvious choice. | The spec, or the shared lists for "as wide" |
| 3 | Consider about 45° for bent on tiny objects. 30° reads only as a crease at 42 px (see "The damages"). | The spec, or the shared lists if it should hold for every tiny object |
| 4 | Give the frill's dip depth, about 1 mm, and say the tips lie on the ground | The spec |
| 5 | Give the flute shading a strength, or call it a look choice | The spec |
| 6 | Allow flattened about 170 triangles, not 150 (the 21 tips and dips, top and underside) | The spec's estimate |

Number 1 matters most: it is the only place the spec contradicts itself.

## Since the first probe

### Old guesses

| Old guess | Now |
|---|---|
| 2 the shoulder, 3 the sheet, 5 the crimped diameter, 6 the unused flare, 15 the splay | **Settled** by draft 0.3 |
| 8 the liner, 13 the print | **Settled** |
| 14 which side bends, and how far | **Mostly settled:** the back, 30°, a third in. Which width the third is of is still a guess. |
| 16 how flat | **Mostly settled:** a fifth of the height, 1.3 times as wide, 21 points. "As wide as what" is still a guess. |
| 4 where the inside sits | **Moved:** the inside diameter is now placed, but it clashes with "one sheet in" |
| 1, 7, 9, 10, 11, 12, 17 | **Still guessed.** 18, 19 and 20 are new. |

### Old failures

| Old failure | Now |
|---|---|
| 1 The skirt doesn't read as toothed | **Settled.** The color texture shades the flutes, and must-have 2 now asks only for stripes. |
| 2 Crimped doesn't look crimped | **Settled.** Crimped now leans in, and unused flares out. The difference is small at 0.6 m but shows. |
| 3 The fold hides at the hero angle | **Settled.** The back lifts toward the camera. |
| 4 The flattened cap loses its frill | **Settled.** 21 points in the outline. |
| 5 Letters don't read | **Settled** by the spec: a ring or band is enough |
| 6 Tool: no damage budget | **Fixed** in the probe tools |
| 7 The probe's flute stripes kinked on the flare | **Gone** with the color-texture stripes |

### Tool changes in this round

- `probe.js`: the layout check counts the broken-edge spot apart (`inBrokenSpot`), when a build names it with the new `brokenSpot` export.
- `probe.html`: `show()` passes extra build options through, so a probe can draw a comparison like the 45° fold.
- `run.mjs`: a hero shot for every damage, not only the first.

## Colors from the spec (2026-12-06)

The owner asked, through the browser session, that the cap read its spec's colors like the other probes. The build now reads them in the same order: a color sent as `tints` (the browser's Texture panel), then a pick by the zone's name, then a variant's own tints, then the spec's. By default the cap is plain metal, the inside lacquer gold and the liner off-white, the first of each zone's words. It was a red placeholder before. The print turns dark on a light cap, so it still reads (guess 12). Shapes, sizes and triangle counts are unchanged:

`bottle-cap: 4 models, range ends broken 0 of 4, triangles pass 4, 4 damaged, 0 pick builds (triangles pass 0), ranges broken 0 of 4, named parts pass 8 of 8, outline points pass 4 of 4, 3 points, 2 dragged, triangle steps pass 4 of 4, 60 to 96 in 3 steps (3 in range), errors 0`
