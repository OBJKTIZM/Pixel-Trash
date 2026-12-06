# Probe: Beer bottle, fourth round

- **Spec:** `library/docs/specs/beer-bottle.md`, status "draft 0.7, 2026-12-05", format 7
- **Spec commit:** `f19dff8`. The spec, shared lists, map and template had no unsaved changes.
- **Built:** 5 variants × sealed and opened (10 models). Each option of each pick, in both states (12 models): the two shoulders, and the four closures (crown cap, cork, foil wrap, wax dip). All five damages on all 5 variants. Probed 2026-12-06.
- **Why:** backlog phase 2, the cap variants. The shared lists' new label rule came with them, and the spec says foil follows it. So this round also rebuilds the labels, which is the backlog's label-glitch item.
- **Evidence:** `results.json` (every measurement, the closures under `picked`), `shots/`. To redo: `node field-guide/probes/tools/run.mjs beer-bottle`.
- **Pages read beyond the spec, shared lists and map:** the spun profile recipe page (the `recipe` line), and the [bottle cap](../../../library/docs/specs/bottle-cap.md) spec, draft 0.4, which the spec names for its crown cap. The build reads the cap's sizes, sheet, flute count and tint from `bottle-cap/spec.json`.
- **Earlier rounds:** [report-1.md](report-1.md), [report-2.md](report-2.md), [report-3.md](report-3.md).

## Result

| Check | Result | Measured |
|---|---|---|
| Triangles (small: 100 to 300; glass 1.75 times, so 525) | fail for 2 closures | Opened: 504. Sealed with a crown cap 492, foil 468, wax 516. **Over:** the corked Belgian, 588, and an opened wax dip, 576. See "Triangles". |
| Damaged (twice the top, 1050) | pass | Snapped 264, shattered 192, chipped 504, cracked and shot 492 to 588 |
| Texture (small: 512, one set) | pass | 512. Foil, cracked and shot add a normal map to the same set. |
| Sizes within 1 mm | pass | All sizes on all 22 models, the closures' own sizes included: cork proud and top width, foil reach, wax reach, thickness and drip length |
| Pivot at base center, front +Z | pass | Base at y = 0, centered. Front is the label's middle. |
| One material unless glass | pass | 2 on every model: glass, and one opaque material for the labels and every closure |
| Readable at 0.6 m | pass | Every closure, sealed and opened, reads at arm's length (checked at 0.6 m, not only in the hero shots). See "The closures". |
| Damage keeps the texture layout | pass | No damage uses a texel the whole bottle doesn't use in some state, except the broken-edge spot |
| Variants from sizes alone | pass for 5 of 5 | The Belgian's cork comes from its own block's pick. The build never asks a variant's name. |
| Range corners | fail | 18,432 of 32,768 corners. Two problems; see "What failed", 2 and 3. |
| Range ends | fail at one end | Finish height at 8 mm: the cap's skirt stops 1.8 mm short of the lip's underside |

Shots: `hero-longneck-12-oz-{sealed,opened}-{crown-cap,foil-wrap,wax-dip}.png`, `hero-belgian-750-ml-{sealed,opened}-cork.png`, and the usual `sheet`, `sheet-damaged`, `near`, `far-10m`, `hero-*`, `top-*`, `ends`, `texture`.

## The closures

| Closure | What the build does | How it reads |
|---|---|---|
| Crown cap | The bottle cap's 26 mm variant (29 mm on the Belgian's finish), crimped, from its own spec: 3 rings, flutes shaded light and dark, a printed ring on top. 60 triangles. | A silver fluted cap. Clear at 0.6 m. |
| Cork | In the bore and mushroomed over the lip, the wire cage printed on it: four legs and a top plate. 108 triangles. | Clearly a cork. At 0.6 m the cage is faint: one or two pale lines and a spot on top. |
| Foil wrap | The neck's own faces from the foil's reach up, then over the cap. Creases in the normal map. No neck label, as the spec says. Opened: the foil stays on the neck, its top torn ragged in the texture. | Sealed: a gold foil neck. Opened: the torn edge reads well. |
| Wax dip | The neck's own faces pushed out 2 mm, from the wax's reach up and over the top, with four drips in the outline. The glass under it is left out. Opened: the wax stays on the neck, its top jagged in the outline. | Sealed: the drips read as wax. Opened: a jagged red band, a little like a ribbon. |

**The labels now follow the shared lists' rule.** Each is the bottle's own faces where it covers them, with a plain back facing in. Nothing overlaps, so nothing flickers (`sheet.png`). Shattered now keeps the bottom of the label up to the break, which reads better than bare glass (`hero-longneck-12-oz-shattered.png`).

## Triangles

| Part | Opened | Crown cap | Cork | Foil | Wax |
|---|---|---|---|---|---|
| Glass outside, labels' fronts in it | 300 | 252 | 300 | 204 | 228 or 300 |
| Glass inside | 156 | 132 | 132 | 132 | 132 or 156 |
| Labels' backs | 48 | 48 | 48 | 24 | 48 |
| Closure | | 60 | 108 | 108 | 108 or 72 |
| **Total** | **504** | **492** | **588** | **468** | **516 sealed, 576 opened** |

Two things use up the room:
- **Labels as the glass's own faces cost 48 more than labels laid over it.** Each label needs its two edges as rings, which splits one band of glass into three. The 1.75 allowance was worked out for the old way.
- **A closure adds its own parts.** The crown cap and foil fit only because the glass they hide is left out (guess 29). The cork can't hide much, and an opened wax dip leaves the glass whole under it.

**Recommendation:** count a closure's triangles apart from the bottle's, as the map already does for the size class. Give it a tiny object's budget, up to 100. Then every bottle fits at 504 or under, the cap (60) and foil (84 over the cap) fit, and the cork and wax would need trimming from 108 to about 84.

## Guesses

Numbers carry over. 3, 5, 11 and 12 are settled; 19 and 20 were never used; 21 to 29 are new. The code marks each one (`// guess 3`).

| # | What the spec didn't say | The guess |
|---|---|---|
| 1 | The foot's shape | One slanted band, shaded smooth |
| 2 | Where the shoulder's middle ring sits, and how far each shoulder bulges | Halfway up; 80% of the way out for rounded, 55% for long and sloped |
| 4 | The inside's shape | The outside's rings, one wall in; the bore straight up through the lip |
| 6 | How a label's plain back is made | Its own faces again, turned inward, on a plain spot of the texture |
| 7 | Whether the neck label switch is on when nothing says | On |
| 8 | The cap's side count on the bottle | The bottle's 12, not the cap's own 8, so its corners meet the lip's |
| 9 | The texture layout | As before, with spots for the foil, the foil over the cap, the wax and the cork |
| 10 | The art, and the color for each tint word | Placeholders. The tints themselves now come from the spec. |
| 13 | Shattered: how much of the base stays | The body up to a quarter of its height, jagged by snapped's rule |
| 14 | Chipped: where, and how much | A quarter of the lip, on the front |
| 15 | Shattered: what happens to the body label | Its bottom stays, up to the break |
| 16 | Chipped: what happens to the closure | It shows opened: no cap or cork, the foil torn, the wax cracked off |
| 17 | Cracked: how many cracks, and where | Two on the front, down the neck and up the shoulder |
| 18 | Shot on glass | One hole in, a larger one out at the back, each with six short cracks, printed |
| 21 | How many drips, where, and how long each | Four, one on the front, from 0.45 to 1 times the drip length |
| 22 | How high foil and wax may start on a short reach | Never above 1 mm under the lip's underside |
| 23 | Whether foil has a back, and whether the glass's inside under it stays | No back, and the inside goes, as the spec says for wax, since foil wraps all round |
| 24 | What the foil does between the neck's top and the cap | Runs flat out under the cap's skirt edge, then over the cap |
| 25 | How deep the cork goes, its mushroom's shape, and the bore under it | As deep as it stands proud. Flat on the lip, widest a little under halfway up, rounded over the top. The bore inside the lip is left out, since the cork fills it. |
| 26 | Opened wax: where the jagged top runs | 1 to 4 mm under the lip's underside, alternating. The glass under it stays. |
| 27 | Opened foil: where the torn edge runs | From the lip's underside down to a quarter of the foil, glass-colored above it |
| 28 | The foil's creases | A dozen short ones down the neck, a few over the cap |
| 29 | Whether the glass a cap hides is modeled | Left out: the lip's side, the top and the bore inside the lip, as the spec does under the wax. The lip's underside still shows below the skirt. |

## What failed

1. **Triangles, for the cork and an opened wax dip** (see "Triangles").
2. **The cap is short on a tall finish.** The finish height runs 5 to 8 mm; the cap is 6 mm. Above about 6 mm the cap's skirt stops short of the lip's underside, where the spec says it crimps. That is half of all range corners (every one with the finish at 8), and the high end of the finish height.
3. **The wax doesn't clear the lip on the shortest bottles.** At a 150 mm bottle with the wax reach at its low share (0.05), the wax reaches 7.5 mm, less than the finish height plus the wax's thickness. 6,144 corners. The probe still builds it, starting 1 mm under the lip (guess 22).
4. **The crimped cap doesn't grip the lip.** The cap's crimped diameter (28.9 mm) is wider than the 26 mm finish, so its edge stands 1.4 mm out from the lip all round. From the hero angle the skirt hides it; from below a gap shows.

## What the spec could add

These are suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Count a closure's triangles apart, at a tiny object's budget (up to 100), as the size class already is. Or raise the glass allowance to about 2 times, since own-face labels cost more than the old ones. | Shared lists, beside the closure line in map part 3 |
| 2 | Tie the cap's height to the finish height, or end the finish height's range at 6 mm | The beer bottle, or the bottle cap |
| 3 | Raise the wax reach's low end to 0.08, or say "at least the finish height plus 5 mm" | The spec |
| 4 | Say what the crimped cap's edge does on a bottle: tucks under the lip to the finish diameter, or stays at its own crimped diameter | The bottle cap, under "On a sealed bottle" |
| 5 | A shared rule: faces wholly hidden by a closure, or by anything opaque that wraps all round, are left out. The spec says it only for the wax. | Shared lists, under Labels |
| 6 | The cork: how deep it goes, where the mushroom is widest, and that the bore under it isn't modeled | The spec |
| 7 | Opened wax: how far below the lip it breaks, and whether the glass under it stays | The spec |
| 8 | The drips: how wide each is. At 12 sides a drip in the outline is two sides wide, about 15 mm. | The spec |
| 9 | Say the cap on a bottle takes the bottle's side count | The bottle cap, under "On a sealed bottle" |
| 10 | Shattered keeps the bottom of the body label: say so | The spec |
| 11 | "The cork is the Belgian's, only with the 29 mm finish" can't be written in the block, like the cap's "unused is never bent" | The template |

Number 1 matters most: without it, every closure that adds parts needs an exception.

## Since the third round

| Then | Now |
|---|---|
| Guess 3: the lip's underside | **Settled:** the spec says a flat ledge |
| Guess 5: how far labels stand proud | **Settled:** labels are the glass's own faces now |
| Guess 8: the cap | **Mostly settled:** built from the bottle cap's spec. Only its side count is a guess. |
| Guess 15: shattered's label | **Changed:** its bottom now stays, since the label is part of the glass |
| Guess 16: chipped's cap | **Widened** to every closure |
| Shattered and shot (suggestions 1 and 5) | **Still open** in this draft |

### Tool changes in this round

- `probe.html`: builds each option of each pick, in each state, and checks them like the variants (`results.picked`).
- `probe.html`: the texture check compares a damage with what the whole model covers in any of its states, so a chipped bottle's open top isn't counted against it.
- `run.mjs`: a hero shot for each pick option.
- `README.md`: both checks are described.
