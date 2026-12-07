# Probe: Sandbag

- **Spec:** `library/docs/specs/sandbag.md`, status "draft 0.2, 2026-12-04"
- **Spec commit:** `55b9e32`, repo at `164d0af`. The spec, shared lists, map and template had no unsaved changes. The shared probe tools had unsaved changes while this ran.
- **Built:** 2 variants × filled and empty (4 models), plus torn, shot and melted on both. All 4 lump picks, both closures and the sand spill switch were built too, through an extra script. Probed 2026-12-04.
- **Sources:** the spec, the shared lists and map part 3 only, as the task said. The spec says it is built on the [soft lump](../../../library/docs/recipes/soft-lump.md) recipe. This probe read that page but took no number from it. The last column of the guess table says which guesses it would have answered.
- **Evidence:** `results.json` (the shared runner), `picks.json` (the extra script), `shots/`. To redo: `node field-guide/probes/tools/run.mjs sandbag`, then `node field-guide/probes/sandbag/picks.mjs`.

## Result

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500) | pass | Filled 444, empty 528. Damaged 444 to 560. Folded under comes to 288, just under the guide bottom. |
| Texture (medium: 1024, one set) | pass | 1024: one color map and one normal map |
| Sizes within 1 mm | pass | Filled length, width, height and neck on both filled bags. Flat length and width on both empty ones. |
| Pivot at base center, front +Z | pass | Base at y = 0, centered. A long side faces +Z, the neck is at +X (guess 21). With the neck, the pivot is not the middle of the body (guess 6). |
| One material | pass | 1 on every model |
| Readable at 2 m | pass for shape and neck; fail for the seam; weak for the weave | 145 px tall. The pillow and tied neck read at once. The seamed end faces away at the hero angle. The weave is a faint grid, clear on brown, nearly gone on white. |
| At 10 m | pass | 29 px: a pale lump with a tail |
| Damage keeps the texture layout | pass by the map's rule; the runner says fail for torn and shot | Torn uses 548 new texels and shot 197, all in the spots kept for broken edges and sand. None elsewhere. Melted uses none. |
| Variants from sizes alone | pass, 2 of 2 | The two differ by flat length and material. Tints and "can it melt" come from the material. |
| Range corners | fail for 1 of 4 | Flat width 460 with flat length 560 gives a nearly square bag, and not enough cloth |

Shots: `sheet.png` (variants and states; its rows overlap, see suggestion 12), `sheet-damaged.png` (torn), `picks-lumps.png` (back row: laid and tamped, loosen, slump; front row: set hard, folded under, hessian), `picks-damage.png` (torn, shot, melted; white behind, hessian in front), `closed-end.png`, `near.png` and `near-hessian-shot.png` (2 m), `far-10m.png`, `hero-*`, `top-*`, `texture.png`.

## What the numbers mean

**Girth.** The prose says the bag's girth, the distance round it, is twice the flat width: 712 mm. The model, built to the filled width (249 mm) and height (117 mm), measures 637 mm round. Even a plain square-edged box of that width and height is only 733 mm round, so reaching 712 needs corners of about 12 mm. That is a hard brick, not a "flat, heavy pillow". Either the sentence or the filled sizes need to give.

**The wide, short corner.** Each flat size has its own range. At the widest and shortest, the filled bag is 336 mm long and 322 mm wide, so there is hardly a long side. By the probe's rough sum (body + neck + both ends, guess 20), the cloth also runs out: about 600 mm needed from a 560 mm bag. At the anchors it fits (645 of 660 mm).

**Texture layout and broken edges.** The map asks for a spot on the texture kept for broken edges. The runner counts any texel the whole bag doesn't use as a failure, so using that spot fails the check. The sand heap needs its own spot too. `picks.json` shows every new texel falls in those two spots.

## Guesses

Each guess is the smallest one that let the build go on. The code marks each one (`// guess 3`).

| # | What the spec, lists and map didn't say | The guess | On the recipe page? |
|---|---|---|---|
| 1 | How many sides round the bag, and round the neck | 16 for both, from medium's "12 to 16" | Partly: class sides on the body, 6 on the neck |
| 2 | What loosen, slump and set hard do to the shape | Loosen: rounder, 1.2 times as tall, 0.95 as wide. Slump: 1.1 times as wide, height falling from 0.85 at the closed end to 0.4 near the neck. Set hard: no change. | Yes, with other numbers (slump 0.6 high and 1.15 wide; loosen 1.25 high and 0.85 long) |
| 3 | The pillow's shape; what "square" means at the closed end | 9 rings along it. The closed end is a low edge 0.9 of the width. Squarer underneath than on top, widest a little under half way up. | Partly |
| 4 | The neck's shape | Drops to the ground, pinches to 0.15 of the body width half way, flares to a flat frill 0.4 wide | Yes, with other numbers |
| 5 | What "folded under the bag" looks like, and whether it adds length | The end flattens to a low edge; the flap lies under the bag and adds nothing | Yes |
| 6 | Whether the pivot centers the body or the body and neck | The whole model | No |
| 7 | The seam's look | Printed: a darker fold 15 mm wide with stitches, on both faces near the closed end | No |
| 8 | What "coarse" weave measures | Threads 9 mm apart, in the color and normal maps, so it shows at all | No |
| 9 | The cord's thickness, turns and loose ends; mesh or print | Printed: two turns round the pinch and two loose ends. Taken as under 6 mm thick. | Partly: a band with a frill |
| 10 | The empty sack's height and rumpling, and whether its outline stays flat size | Exactly flat length by flat width, rumpled up to 42 mm | Partly: "a few centimeters", crumpled |
| 11 | The empty sack's mouth, and what its cord does | The mouth gapes 14 mm over a dark strip; the cord lies loose on top | Partly: the tie hangs loose |
| 12 | Where torn splits, how long and how deep | Lengthwise on the upper front, ragged, over about three quarters of the body, with a dark hollow up to about 45 mm deep | Partly: along a seam or the weave |
| 13 | The sand spill's size, place and shape; when it is on | A low uneven heap in front, about 190 by 125 mm and 35 mm high. On with torn and shot unless switched off; off for set hard. | Partly: a low heap, its own piece |
| 14 | How shot looks | Three printed holes 15 mm across on the top, sand showing under each, the top settled a little | Partly: holes with a dark ring |
| 15 | How far melted goes; what happens to a hessian bag | The top sags unevenly (93 mm at its highest, from 117), the base spreads a little, printed holes with beaded rims. Fabric doesn't melt (shared lists), so hessian is left whole. | Partly |
| 16 | Tint colors, and sand's color | Off-white woven (the first color named) with a green cord; brown hessian with a pale cord; tan sand | No |
| 17 | What the one texture set holds | A color map and a normal map (weave, creases) | Yes |
| 18 | The texture layout | The bag's top face over its bottom face, closed end left, mouth right. A strip down the side for end caps, broken edges and sand. Every state uses the same two faces. | Yes, turned the other way |
| 19 | How set hard looks | Gray stone patches with the weave pressed in, on an unchanged shape. No creases. | Partly |
| 20 | When parts "don't fit" at a range corner | Filled length under 1.2 times filled width, or body + neck + height longer than the flat length | No |
| 21 | Which end the neck is on | +X, so the hero angle shows it | Yes, the same |

In short: the recipe page answers 6 of the 21 guesses, 10 in part, and 5 not at all.

## What failed

1. **The seamed end can't be seen at the hero angle.** The hero angle turns toward +X, where the neck is, so the closed end faces away. Must-have 2 asks for both. The seam is only visible from behind (`closed-end.png`). Putting the neck at -X would hide the neck instead.
2. **The girth sentence contradicts the filled sizes.** See above: 637 mm built, 712 mm claimed.
3. **One range corner makes a bad bag.** See above.
4. **Torn and shot fail the runner's layout check.** This is the check and the map's broken-edge rule disagreeing, not the spec.
5. **The weave and "pulled tight" hardly read at 2 m.** One screen pixel is about 2 mm there. Even with threads drawn 9 mm apart (about 4 px), white bags look nearly smooth. Nothing says where the cloth is pulled tight, so must-have 3 is mostly unbuilt.
6. **The lumps barely differ.** Slump reads, set hard reads as gray patches, but loosen looks like laid and tamped (`picks-lumps.png`). The spec says what each lump is for, not what moves.
7. **The empty sack reads as a flat sheet, not a crumpled one.** The probe's guess of 42 mm was too timid, and nothing says how crumpled.
8. **"Lying on its long side"** can mean resting on a broad face or standing on a narrow side. The sizes (wider than tall) settle it, but only after working them out.
9. **Melted is limited to woven plastic only in the prose.** The block lists it for the object. The build got it right from the shared lists (fabric burns, doesn't melt), but the runner counts the untouched hessian bag as a passing melted model.

Weak spots in the probe's own build: the shot holes are small at 2 m and read mainly through the spilled sand, and the melted holes look too round and even.

Not tested: looks (rot, sun fading, shredding), cracking on a set-hard bag, normal maps baked from detail, and "half to two-thirds full".

## What the spec could add

Each says where it belongs. These are suggestions for the owner; the probe changed nothing in the library or the tools.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Say that a probe may read the spec's recipe page. The spec rests on it, and it answers 6 guesses outright and 10 in part. | Probes' README, "Rules" |
| 2 | Fix the girth sentence, or the filled width and height, so they agree | The spec |
| 3 | Tie flat width to flat length (a share with a range), or narrow the ranges, so no corner gives a square bag | The spec |
| 4 | Move the seam out of the must-haves, or say it is seen from the other end. A different hero angle can't show both ends well. | The spec |
| 5 | Give the cord's thickness and the sand heap's size, and add `sand` to the tints | The spec |
| 6 | Say where torn splits on a sandbag, and about how long; and how many holes shot makes | The spec, or one line per damage in shared lists |
| 7 | Say how crumpled the empty sack is | The spec, or the recipe page |
| 8 | Say that a bag's weave is drawn coarser than life, or reword must-have 3 to something that reads at 2 m (folds, bulges) | The spec, and later looks |
| 9 | Say "lying flat, a long side to the front" | The spec |
| 10 | Let the block say a damage fits only some materials, or say the shared materials table decides it | The template |
| 11 | Skip the kept broken-edge and spill spots in the layout check: let a build say where they are | Probe tools |
| 12 | Let the probe page build picks and switches (lump, closure, spill), and space sheet rows by each object's depth. Rows are 16 cm apart now, so bags overlap. | Probe tools |
| 13 | Say whether a bag's pivot includes the neck, and whether a spill moves it | Recipe page, and map part 3 for the spill |

Numbers 1 and 2 matter most: the first decides how much of this table is a real gap, and the second is a plain contradiction.
