# Probe: Beer bottle, third round

- **Spec:** `library/docs/specs/beer-bottle.md`, status "draft 0.6, 2026-12-05", format 6
- **Spec commit:** `a2e6aeb`, repo at `9f40030`. The spec, shared lists, map and template had no unsaved changes.
- **Built:** 4 variants × sealed and opened (8 models), plus all five damages on all 4 variants: snapped, shattered, chipped, cracked, shot. Probed 2026-12-05.
- **Why:** backlog phase 0: "refine the damage". The second round built only snapped.
- **Evidence:** `results.json` (every measurement), `shots/`. To redo: `node field-guide/probes/tools/run.mjs beer-bottle`.
- **Pages read beyond the spec, shared lists and map:** the spun profile recipe page (the spec's `recipe` line). It settles two things: small openings are printed, not cut, and every damage keeps the texture layout, with a spot for broken edges.
- **Earlier rounds:** [report-1.md](report-1.md), [report-2.md](report-2.md).
- **Newer draft:** while this report was written, draft 0.7 arrived with the closure pick (crown cap, cork, foil wrap, wax dip) and a Belgian 750 ml. Its damage text is the same as 0.6. Closures are backlog phase 2 and aren't built here.

## Result

| Check | Result | Measured |
|---|---|---|
| Triangles (small: 100 to 300; glass 1.75 times, so 525; damaged twice that, 1050) | pass | Whole: 492 sealed, 456 opened. Damaged: snapped 240, shattered 144, chipped 456, cracked 492, shot 492. |
| Texture (small: 512, one set) | pass | 512. Cracked and shot add a normal map to the same set. |
| Sizes within 1 mm | pass | All sizes on all 4 variants, the foot radius included |
| Pivot at base center, front +Z | pass | Base at y = 0, centered. Front is the label's middle. |
| One material unless glass | pass | 2: glass, and one opaque material for the labels and cap |
| Readable at 0.6 m | pass | 373 px tall whole. Every damage reads at 0.6 m (see "The damages"). |
| At 10 m | pass | 22 px |
| Damage keeps the texture layout | pass | No damage uses a texel the whole bottle doesn't, except snapped and shattered on the broken-edge spot (30 texels, now counted apart) |
| Variants from sizes alone | pass for 4 of 4 | The build never asks a variant's name |
| Range corners and ends | pass | 0 of 512 corners broken; every size at both ends fits |

Shots: `hero-longneck-12-oz-{snapped,shattered,chipped,cracked,shot}.png` for the damages, `sheet-damaged.png` (snapped on every variant), and the usual `sheet`, `near`, `far-10m`, `hero-*`, `top-*`, `ends`, `texture`.

## The damages

All five, on the longneck, judged at 0.6 m and in the hero shots.

| Damage | What the build does | How it reads |
|---|---|---|
| Snapped | Breaks round the shoulder's middle, as the spec says. 12 points alternate up and down, each a sixth to a third of the shoulder's length from the middle, no two the same. The neck, cap and neck label go. A pale band shows the glass's thickness on the broken-edge spot. | Clearly a broken bottle. Still a little crown-like, because up and down alternate evenly. |
| Shattered | Only the base stays, broken a quarter of the way up the body, jagged by the same rule. The labels go. | Clearly the bottom of a smashed bottle. |
| Chipped | A quarter of the lip knocked off on the front, down to the lip's underside, with a flat break. The cap goes. | Reads: the lip has a notch. Without the cap the bottle looks opened, so a chipped sealed bottle can't be told from a chipped opened one. |
| Cracked | Two cracks drawn in the color texture and the normal map: one down the neck from the lip, one on the shoulder. Outline whole. | Faint. At 0.6 m it reads as a scratch or a highlight more than a crack. |
| Shot | A round hole printed on the label's front, a larger exit hole at the back of the shoulder, each with six short cracks. | The front hole reads as a dark spot, a little like a stain. The exit hole is out of sight from the hero angle. |

## Guesses

Numbers carry over from the second round. 11 and 12 are settled by draft 0.6. The code marks each one (`// guess 3`).

| # | What the spec didn't say | The guess |
|---|---|---|
| 1 | The foot's shape. Its radius is now given. | One slanted band, shaded smooth |
| 2 | Where the shoulder's middle ring sits, and how far each shoulder bulges | Halfway up; 80% of the way out for rounded, 55% for long and sloped |
| 3 | The lip's underside | A flat ledge |
| 4 | The inside's shape | The outside's rings, one wall in; the bore straight up through the lip |
| 5 | How far "just proud" is | 0.3 mm |
| 6 | How a label gets a plain back | Its own faces, turned inward, on a plain spot of the texture |
| 7 | Whether the neck label switch is on when nothing says | On |
| 8 | The cap's size and shape | 1 mm proud of the finish, 12 sides. The owner's 2026-12-04 decision now lets a probe read the bottle cap's spec. This build hasn't caught up yet; the closure work in phase 2 will build the cap from it. |
| 9 | The texture layout | As before, with the broken-edge spot along the bottom |
| 10 | Tints, art and how the glass is drawn | Placeholders |
| 13 | Shattered: how much of the base stays, and how jagged | The body up to a quarter of its height; points by snapped's rule, on that height in place of the shoulder's length |
| 14 | Chipped: where on the bottle, and how much | A quarter of the lip, on the front, down to the lip's underside |
| 15 | Shattered: what happens to the body label | It goes, since the break runs below its bottom edge |
| 16 | Chipped: what happens to the cap | It goes with the lip |
| 17 | Cracked: how many cracks, and where | Two on the front: down the neck from the lip, and up the shoulder |
| 18 | Shot on glass: what a hole looks like, and how many | One hole in, a larger one out at the back, each with six short cracks, printed |

## What the spec could add

These are suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Shattered: the shared lists keep "a few shards in the model", while the spec makes shards their own object and keeps only the base. Pick one. The spec's way is cheaper and is what was built. | The shared lists, or the spec as an exception |
| 2 | Shattered: say how much of the base stays (a quarter of the body was guessed) and that the labels go | The spec |
| 3 | Chipped: say where, the lip or the base's edge, and whether the cap goes with it | The spec |
| 4 | Cracked: say where the cracks start. The shared lists say "from an edge", but a bottle has only the lip and the foot. | The spec |
| 5 | Shot on glass: say what a hole in glass looks like. Glass hit by a bullet more often shatters. Either drop shot from the bottle or say "a printed hole with a star of cracks". | The spec, or the shared lists under Glass |
| 6 | Cracked and shot as printed marks are faint at 0.6 m. If they matter, ask for wider, lighter lines or a dark rim on holes, at least 2 px at arm's length. | The spec, or map part 3 |

Numbers 1 and 5 matter most: one is a clash between two pages, and the other may be the wrong damage for glass.

## Since the second round

| Then | Now |
|---|---|
| Failure 1: the triangle budget (492 over 450) | **Settled.** Glass is now 1.75 times, so 525. |
| Failure 2: snapped's labels | **Settled.** The neck label goes; the body label stays. |
| Failure 3: the cap out of reach | **Settled by the owner's decision.** The build still guesses it (guess 8). |
| Guess 1: the foot's size | **Mostly settled:** the foot radius is a size now |
| Guesses 11 and 12: snapped's points and labels | **Settled** |
| Four damages not built | **Built.** Five new guesses, 13 to 18. |

### Tool changes in this round

- `probe.js`: the layout check counts the broken-edge spot apart (`inBrokenSpot`), when a build names it with the new `brokenSpot` export.
- `run.mjs`: a hero shot for every damage, not only the first.
