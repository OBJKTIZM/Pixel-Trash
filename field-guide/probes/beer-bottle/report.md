# Probe: Beer bottle, fifth round

- **Spec:** `library/docs/specs/beer-bottle.md`, status "draft 0.8, 2026-12-06", format 7
- **Spec commit:** `d056ccd`. The spec, shared lists, map and template had no unsaved changes.
- **Built:** 5 variants × sealed and opened (10 models). Each option of each pick, in both states (12 models): the two shoulders and the four closures. All five damages on all 5 variants. Probed 2026-12-06.
- **Why:** a re-probe of the closures, after the spec manager answered the fourth round's findings (the owner's go-ahead, 2026-12-06).
- **Evidence:** `results.json` (every measurement; the closures under `picked`), `shots/`. To redo: `node field-guide/probes/tools/run.mjs beer-bottle`.
- **Pages read beyond the spec, shared lists and map:** the spun profile recipe page, and the [bottle cap](../../../library/docs/specs/bottle-cap.md) spec, draft 0.5, for the crown cap.
- **Earlier rounds:** [report-1.md](report-1.md) to [report-4.md](report-4.md).
- **Rerun** later on 2026-12-06, on the same draft, for the owner's agreed answers to the probes' triangle steps and outline points: small objects take 10 to 16 sides, closures take no steps, a label's back counts as inside, and a curve drags to about 0.8 out. See "The agreed answers" below. Nothing else in the results changed. Rerun again for the six rule answers that followed (committed as `3295638`): small objects are built at 12, a step up that would pass the top is skipped, and a closure follows its object's side count.

## Result

**Every check passes.** This is the first round with no failure.

| Check | Result | Measured |
|---|---|---|
| Triangles (small, glass: up to 525; a closure apart, up to 100) | pass | Bottle: 504 opened, 384 to 480 sealed. Closures: cap 60, cork 72, foil over the cap 84, wax 84 sealed and 72 opened. |
| Damaged (twice the top, 1050) | pass | Snapped 264, shattered 192, chipped 504, cracked and shot 432 with a 60-triangle cap |
| Texture (small: 512, one set) | pass | 512 |
| Sizes within 1 mm | pass | All sizes on all 22 models, cork depth included. Under a sealed wax dip, the neck's top width is hidden, so it isn't measured. |
| Pivot at base center, front +Z | pass | |
| One material unless glass | pass | 2 on every model |
| Readable at 0.6 m | pass | Every closure, sealed and opened |
| Damage keeps the texture layout | pass | |
| Variants from sizes alone | pass for 5 of 5 | |
| Range corners | pass | 0 of 32,768 broken (18,432 last round) |
| Range ends | pass | 0 of 30 |

Shots: `hero-longneck-12-oz-{sealed,opened}-{crown-cap,foil-wrap,wax-dip}.png`, `hero-belgian-750-ml-{sealed,opened}-cork.png`, and the usual set.

## What changed in the build

| Spec answer | In the model |
|---|---|
| The finish height runs 5 to 6 mm | The cap's 6 mm skirt always reaches the lip's underside: the range problem is gone |
| On a bottle the cap tucks in to the finish diameter, at its 6 mm anchor, with the bottle's side count | The cap's edge now meets the lip instead of standing 1.4 mm out (`hero-longneck-12-oz-sealed-crown-cap.png`) |
| Faces wholly hidden by a closure are left out | Followed under the cap, the foil, the wax and the cork |
| The wax reach's low end is 0.08 | The wax always clears the lip: the range problem is gone |
| Opened wax breaks 1 to 4 mm under the lip, the glass kept | As built last round |
| Drips one side wide, stopping at the neck label | Each drip now pulls down both corners of one side, so it reads as a narrow tab. Four drips, a side apart. |
| The cork goes as deep as it stands proud (now the size "cork depth"), the bore it fills left out | Built and measured |
| Shattered keeps the bottom of the body label | As built last round |
| A closure counts its triangles apart, up to 100 | The probe tools count a closure apart (see "Tool changes") |

**Trimming the cork and wax.** Both were 108 triangles at the bottle's 12 sides.
- **Wax:** now runs from the neck straight out to the lip's underside, with no ring at the neck's top: 84. It still reads as a dip, and the lip shows as a ring (guess 30).
- **Cork:** trimmed the same way at 12 sides, its top came to a point like a pencil. So it now takes a tiny object's 8 sides, since a closure counts as a tiny object, and keeps its rounded top in 72 (guess 32). The spec ties the cap to the bottle's side count, not the cork. At arm's length the 8 sides barely show.

## Guesses

Numbers carry over. Settled since the fourth round: 8 (the cap's side count), 15 (shattered's label), 22 (foil and wax start under the lip), 26 (opened wax), 29 (hidden glass), and most of 25 (the cork's depth). New: 30, 31, 32. The code marks each one (`// guess 3`).

| # | What the spec didn't say | The guess |
|---|---|---|
| 1 | The foot's shape | One slanted band, shaded smooth |
| 2 | Where the shoulder's middle ring sits, and how far each shoulder bulges | Halfway up; 80% of the way out for rounded, 55% for long and sloped |
| 4 | The inside's shape | The outside's rings, one wall in; the bore straight up through the lip |
| 6 | How a label's plain back is made | Its own faces again, turned inward, on a plain spot |
| 7 | Whether the neck label switch is on when nothing says | On |
| 9 | The texture layout | Spots for each label, the foil, the foil over the cap, the wax, the cork, the cap and broken edges |
| 10 | The art, and the color for each tint word | Placeholders |
| 13 | Shattered: how much of the base stays | The body up to a quarter of its height |
| 14 | Chipped: where, and how much | A quarter of the lip, on the front |
| 16 | Chipped: the closure | It shows opened |
| 17 | Cracked: how many cracks, and where | Two on the front, down the neck and up the shoulder |
| 18 | Shot on glass | One hole in, a larger one out at the back, printed |
| 21 | Which sides drip, and how long | Four, a side apart, the longest just right of the front |
| 23 | Whether foil has a back | No: it wraps all round, so the shared rule leaves it out |
| 24 | The foil between the neck's top and the cap | Flat out under the cap's skirt edge, then over the cap |
| 25 | The cork's profile | Widest at 0.45 of the way up, rounding over through 0.85 of its width at 0.9 |
| 27 | Opened foil: the torn edge | From the lip's underside down to a quarter of the foil |
| 28 | The foil's creases | A dozen down the neck, a few over the cap |
| 30 | The sealed wax's shape, to fit 100 | Straight from the neck out to the lip's underside, no ring at the neck's top |
| 31 | Which parts are the closure, for counting | The cap, the cork, the wax and the foil over the cap. The foil on the neck is the bottle's own faces, so it counts with the bottle. |
| 32 | The cork's side count | A tiny object's 8, not the bottle's 12 |
| 33 | The side count as built | **Settled:** small objects are built at 12 (shared lists) |
| 34 | The cap's side count under a triangle step | **Settled:** a closure follows its object's side count (shared lists), as the cap's spec says |

## The agreed answers (rerun, 2026-12-06)

| Answer | In the build | Result |
|---|---|---|
| Small objects take 10 to 16 sides, built at 12 | Rule 6 steps: down to 10, up to 16 in one step | Down: 340, 408, as built 432. Up: 16 sides would be 576, over the top of 525, so it is skipped; the foot's round and the shoulder's smoothing then give 456 and 504. |
| A closure takes no steps of its own, and follows its object's side count | The cap, the foil over it and the wax take the bottle's sides; the cork keeps a tiny object's 8 | At 10 sides the wax is 70 triangles. 16 sides is always skipped, so the wax never reaches 112. |
| A label's back counts as inside | Each back has only its two edge rings, so rule 4 has nothing of theirs to drop | No change |
| A curve drags to about 0.8 out | A drag stops the shoulder's middle at 0.8. Its own place is further in (0.6 out on a rounded shoulder), so nothing moves as built. | Outline points pass 10 of 10 |
| The texture layout never changes for a step | At 10 or 16 sides the base discs' print shrinks to fit inside the 12-sided outline | Triangle steps pass 10 of 10, no new texels |

**Going up.** Rule 6 comes first, and 16 sides alone would take the bottle from 432 to 576, over the top. The first rerun found that this lost every up step. Now the tool skips it and tries the smaller steps after it, so the sealed bottles keep 456 and 504. The opened bottles are built at 504, and every up step would pass 525, so they can only go down.

## What the spec could add

Small things only. These are suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Say whether a closure takes its object's side count or a tiny object's. The cap must match the lip; a cork or other plug needn't. | Shared lists, beside the closure budget |
| 2 | Say that foil on an object's own faces counts with the object, and only what sits outside it counts as the closure | Shared lists, beside the closure budget |
| 3 | The wax's shape over the lip: a straight slope from the neck, or following the neck's top. The budget allows only the first at 12 sides. | The spec |
| 4 | ~~Going up, skip a step that would pass the top~~ | Agreed 2026-12-06 |
| 5 | ~~Which wins under a step: closures or the cap's side count~~ | Agreed 2026-12-06: the closure follows its object |

## Tool changes in this round

- `probe.js`: `objectTriangles` and `closureTriangles`. A build marks a closure's meshes with `userData.closure`.
- `probe.html`: the triangle check counts a closure apart, against a tiny object's top (`closure` in `results.json`).
- `README.md`: the closure count is described.
