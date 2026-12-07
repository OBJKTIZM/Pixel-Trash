# Probe: Cardboard box, second round

- **Spec:** `library/docs/specs/cardboard-box.md`, status "draft 0.4, 2026-12-04"
- **Spec commit:** `55b9e32`, repo at `164d0af`. The spec, shared lists, map and template had no unsaved changes. The shared probe tools did (other work in the same folder).
- **Built:** 6 variants × taped shut, flaps open at 110 degrees and broken down flat (18 models), plus "sagged" on all 6, taped shut. Probed 2026-12-04.
- **Evidence:** `results.json` (every measurement), `shots/`. To redo: `node field-guide/probes/tools/run.mjs cardboard-box`. To look by hand: `http://localhost:4173/probes/tools/probe.html?object=cardboard-box` with the Field Guide's server running.
- **First probe:** [report-1.md](report-1.md), on draft 0.1.

Words used here: the **mesh** is the 3D shape, made of triangles. The **texture** is the picture wrapped onto it. A **normal map** is a second picture that makes light catch small dents the mesh doesn't have.

## Result

The revision closed most of the gaps. All six variants now build from their facts alone, and every size comes out right. What is left is small, plus two things the new text raises.

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500; large: 500 to 3,000) | pass | Taped shut 56 (52 on the square large moving box), open 78, flat 120: under the range's lower end, which is now only a guide. Sagged 912 to 936, under twice the top. `results.json` marks the whole models as failing: see For the probe tools. |
| Texture (medium 1024, large 2048, one set) | pass | 1024, and 2048 for the appliance box. One set: a color picture and a normal map for the fold lines. |
| Sizes within 1 mm | pass | All 108 measurements. Inside sizes and board on the open box; outside sizes and flap length on the shut one; the sheet's three sizes when flat. Tape width and the three handle hole sizes are read back from the texture: worst miss 0.46 mm. |
| Pivot at base center, front +Z | pass upright; can't tell flat | Base at y = 0, centered, on all 18. A long side faces +Z. The flat sheet's label faces up, which the map says has no front; it reads upright from the hero angle. The tool marks the 6 flat sheets as failing. |
| One material | pass | 1 on every model |
| Readable at 2 m | pass | 312 px tall. Shape, tape, handle hole and label letters read. The tape covers the top seam, so the tape line is what shows it. The glued strip reads from behind (`back-2m.png`); from the hero angle it is a sliver. |
| At 10 m | pass | 62 px: a brown box with a tape line and a label |
| Damage keeps the texture layout | pass | All 6 sagged boxes cover exactly the same spots on the texture as their whole ones |
| Variants from sizes alone | **pass for 6 of 6** (was fail) | The build never asks a variant's name. Handle holes come from the switch list. |
| Range corners | 32 of 256 fail | A box 100 mm wide can't take a 114 mm handle hole |

Shots: `sheet.png` (all variants and states; its rows are too close together, so boxes overlap), `sheet-damaged.png`, `near.png` (2 m), `far-10m.png`, `hero-*` and `top-*` for the medium moving box, the appliance box and the small shipping box, `hero-medium-moving-box-sagged.png`, `texture.png` (the flat state's, so no tape). `back-2m.png` was taken once by hand from behind (turn 140), and `run.mjs` doesn't remake it. Six first-round shots named "flaps-open" were removed, since the state has a new name.

## Since the first probe

### The old guesses

| Old # | First probe guessed | Now |
|---|---|---|
| 1 | Outside sizes | **Settled.** A board more per wall, four boards taller shut. |
| 2 | Which way the box faces | **Settled.** Length along x, a long side to the front. |
| 3 | Handle holes: size, shape, place | **Nearly settled.** Three sizes with ranges, centered on the short sides, printed on both faces, a switch the small shipping box removes. Left: how round the ends are (new guess 1). |
| 4 | Which flaps lie on top | **Settled.** Long over short. |
| 5 | Where the flap length is measured | **Settled.** Half the outside width. The long flaps now meet: 0.0 mm apart on every variant. |
| 6 | Where a label goes | **Place settled**, centered on a long side, upright. Its size is still guessed (11). |
| 7 | The glued joint | **Partly.** "A strip down one back corner". Which of the two, and how wide, are still guessed (3). |
| 8 | How corrugation shows | **Settled.** A wavy line printed on cut edges, for close views. Only the wave's size is guessed (9). |
| 9 | What shows with the flaps open | **Settled.** |
| 10 | Texture layout | Still a guess (10). The folded sheet recipe has no page yet. |
| 11 | How far open | **Settled.** 110 degrees from shut, in the state's name. Measured 110.0. |
| 12 | What "broken down flat" looks like | **Nearly settled.** It now reads clearly as a flattened box. Smaller guesses left (4, 5, 6). |
| 13 | Where the tape runs | **Nearly settled.** Top seam, down the short sides, same underneath, none on an open top. Left: how far down (2) and the flat sheet (8). The tape is now printed, not a separate strip, following the map's "print in the color texture" and the thin-part rule. |
| 14 | Tints and art | Still a guess (12). |
| 15 | How far "sagged" goes | Still a guess (13). |

The camera, a probe guess in round one, is now in the shared lists.

### The old failures

| Old failure | Now |
|---|---|
| Handle holes went by variant name | **Fixed** by the switch and `without` |
| The corrugation must-have couldn't be seen at 2 m | **Fixed.** It is no longer a must-have. |
| The long flaps didn't meet | **Fixed** |
| The flat sheet didn't read as a box | **Fixed.** Fold lines, slots, flaps and the glued strip make it read (`hero-medium-moving-box-broken-down-flat.png`). |
| Triangle ranges failed flat objects | **Fixed in the shared lists**, not yet in the probe tool |

### What the revision brought in

- **Handle hole ranges** bring the narrow box problem below.
- **"The height plus two flap lengths"** for the flat sheet doesn't say which height (guess 4).
- **Fold lines in the normal map** mean the box now needs a second picture in its texture set. It worked with no trouble.
- **Cut edges only** get the wavy line. That makes the short flaps' edges stand out under the long flaps (below).

## Guesses

Each is the smallest one that let the build go on. The code marks each one (`// guess 3`).

| # | What the spec didn't say | The guess |
|---|---|---|
| 1 | How round the "rounded slot" is; which sides are short when length equals width (large moving box) | Fully round ends. The two sides across the length. |
| 2 | How far "a short way" the tape runs down; how thick tape is | 50 mm, just under the lowest handle hole drop (51), at top and bottom. Thin enough to print. |
| 3 | Which back corner has the glued strip, how wide, and which face shows it | The back right, 35 mm, printed outside and inside |
| 4 | Whether "the height" of the flat sheet is the inside height or fold to fold (8 mm more) | The size called height, as written: 933 × 871 × 8 mm on the medium box |
| 5 | Which long and short panel pair is on which face of the flat sheet | Front and right on top, back and left underneath, with the label upright from the hero angle |
| 6 | Slots at the two outer folds of the flat sheet; how strong the fold lines are | Slots there too, as those flaps are neighbors. A shallow groove. |
| 7 | How low is "a very low box" that leaves its holes out | When drop plus hole height is more than the inside height. Only the range test reaches this. |
| 8 | Whether a flat sheet still has tape | None |
| 9 | The wave's size; whether the wall's top edge on an open box counts as cut | A small even wave. The top edge is a fold, so it is plain. |
| 10 | The texture layout | The flat sheet's own shape: four panels in a row with flaps above and below, outside on top and inside under it. Strips for edges, a spot for the floor (with a line where the bottom flaps end) and one kept for broken edges. All three states share it. |
| 11 | The label's size and art | 200 × 100 mm frame, smaller on small boxes, with 25 mm letters |
| 12 | Tint colors | Brown board, lighter inside, tan tape, near-black holes |
| 13 | How far "sagged" goes | The top bows in by 8% of the width, the sides belly out by 4%. Big faces are split 6 × 6 to bend, edges 6 × 1. |
| 14 | How the long sides close under the long flaps, which sit a board higher | All four walls fold at one height. The short flaps' cut edges show under the long flaps, and an inside-colored face fills the gap between them. |

## What failed

1. **Narrow boxes can't take the handle hole.** Width goes down to 100 mm and the hole up to 114 mm. The spec says a very low box leaves holes out but says nothing about a narrow one. Even the usual 89 mm hole would leave only 5.5 mm each side of a 100 mm box.
2. **The step under the long flaps is not described.** Shut, there are two layers of flaps, and the long ones are the upper layer. On the long sides this leaves a band one board tall between the top of the wall and the long flap. The short flaps fill only the ends of it. Their gap is 3 mm on the medium box, 50 mm on the appliance box and 153 mm on the extra-large one, and without an extra face you would see through the box. The first build had this hole too and missed it. With guess 14 it shows as a thin wavy band along the top of the front (`hero-small-shipping-box-taped-shut.png`).
3. **One must-have faces away.** The glued strip is on a back corner, so the hero picture hardly shows it.
4. **Two rules pull against each other on the board.** The shared lists draw a part thinner than 6 mm at 2 m in the texture, not the mesh. The board is 4 mm. Read strictly, walls and flaps would be single sheets with no edges. The spec asks for a wavy line on every cut edge and a modeled top edge, and gives the board as a size to check, so the probe kept the thickness.

Not tested: the other four damages, a shipping label on the top flaps, product art on all sides of the appliance box, either switch turned by hand, and sag on an open or flat box.

## What the spec could add

Suggestions for the owner. The probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Say that a narrow box leaves the handle holes out, or shortens them, or raise the bottom of the width range | The spec, Goes together |
| 2 | Say how the long sides close: the long walls fold a board higher to meet their flaps, or the short flaps' edges show and what fills the gap | The spec, Shape |
| 3 | Say whether the flat sheet's "height" is the inside height or fold to fold | The spec, Goes together |
| 4 | Say which panels face up on the flat sheet, whether the outer folds have slots, and whether tape stays on | The spec, Goes together |
| 5 | Give the tape's drop down the short side, as a size, and say the tape is printed | The spec, sizes |
| 6 | Give the glued strip a width and pick the corner. Then either accept it reads only from behind, or move it from must-haves to details. | The spec, must-haves |
| 7 | Say what the tape switch does when the state is already "taped shut" or "flaps open" | The spec |
| 8 | Give the main label a usual size | The spec, Labels |
| 9 | Say the thin-part rule is about thin things like rods and wire, not the thickness of a sheet that has a size | Shared lists, defaults for every class |
| 10 | A folded sheet recipe page could set the texture layout as the unfolded sheet, so one look fits all three states, and hold the wave's size and the fold lines | Recipes |
| 11 | Say how far "sagged" goes | Shared lists, damage shapes (already open) |

The first two are the most useful: one breaks 32 range corners, and the other affects every shut box.

## For the probe tools

None of these were changed here.

| Problem | Suggestion |
|---|---|
| `read-spec.mjs` looks for "twice the triangles", but the shared lists now say "twice the top of their class's triangle range". Damaged models are held to the plain top (1,500 instead of 3,000). Sagged passes either way. | Match the new words |
| The triangle check fails a model under the lower end, which the shared lists call a guide | Pass it, or mark it "under" |
| The front check can't be told that a state has no front, like a label facing up | Let `build` return no front point, and report can't tell |
| `measure` has no help for printed sizes. This probe reads the texture itself. | A shared helper, now that more things are printed |
| `sheet.png` rows are 0.16 m apart, so boxes overlap | Space rows by the models' depth |
| Renaming a state leaves its old shots behind | Clear `shots/` before a run |
