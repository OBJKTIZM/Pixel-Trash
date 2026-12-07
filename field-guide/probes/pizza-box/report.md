# Probe: Pizza box, first round

- **Spec:** `library/docs/specs/pizza-box.md`, status "draft 0.2, 2026-12-07", format 7.
- **Spec commit:** none yet, the spec is new and not committed. Repo at `253aa54`. The probe built from the working tree as it stands, with the folded sheet recipe's mailer steps marked *(proposed)*. The probe tools were committed (cdddf5f).
- **Why:** the first probe of the pizza box. It is the folded sheet recipe's second object and its first mailer style: a lid on a hinge, with a tuck flap and side flaps. The mailer steps are new, so this round also tests whether they are enough to build from.
- **Built:** 6 variants × 3 states (shut, lid open at lid angle, unfolded flat): 18 models. "Flattened", "torn" and "sagged" on all 6. Each whole model at every step of its ladder. In `extra-shots.mjs`: the lid at 45° and 180°, the open box from the side, the 10 inch box at 0.6 m, the open box and the step-down box at 2 m, the notch from the front as built and printed, brown board with black print, and the flat sheet from the front. Probed 2026-12-07.
- **Evidence:** `results.json`, `shots/`. To redo: `node field-guide/probes/tools/run.mjs pizza-box`, then `node field-guide/probes/pizza-box/extra-shots.mjs`.
- **Pages read** beyond the spec, shared lists, builder notes and map (parts 3, 5 and 6): the [folded sheet](../../../library/docs/recipes/folded-sheet.md) recipe page (the spec's recipe line) and the [template](../../../library/docs/specs/template.md). The spec also links the [cardboard box](../../../library/docs/specs/cardboard-box.md) spec, only to compare triangle counts. The probe didn't need it.

## Result

Every size measures right in every state. The box reads as a pizza box at 2 m, by its flat square shape and its lid print. The thumb notch hardly reads when the box is shut.

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500; the 10 inch is small: 100 to 300) | pass, 15 under | Shut 136; open and flat 228; the same on every variant. Under the floor on every medium box, in range on the 10 inch. Damaged: flattened 408, torn 258, sagged 532 (cap 3,000 medium, 600 small). |
| Texture (one set) | pass | 1024 on the medium boxes, 512 on the 10 inch |
| Sizes within 1 mm | pass | Inside length, width and height, board, lid angle (100.0°), the outside sums when shut (368 × 365 × 57 mm on the 14 inch), the notch width (= height), and the lid print's band read back from the texture (213.6 across, 125.6 from the front edge, 107.7 deep). Every model. |
| Pivot at base center, front +Z | pass, with a note | Shut and flat are centered. Open keeps the shut box's base center (map: at rest), so the outline's middle moves back 22 to 40 mm as the lid leans behind. |
| One material | pass | One, cardboard |
| Readable at the judging distance | pass, weakly | 134 px tall at 2 m. Reads by its flat square shape and the framed print. The notch is a thin curve (finding 6). The 10 inch at 0.6 m is 358 px, notch and print clear. |
| At 10 m | pass | 27 px: a flat white slab |
| Damage keeps the texture layout | pass, 18 of 18 | No new texels. Torn's ragged edge uses the broken-edge spot (150 texels there). |
| Picks | none | The spec has none |
| Named parts | pass, 36 of 36 | `body`, `corrugated edges`, `thumb notch` and `lid print` (a marker) |
| Outline points | none (recipe) | A folded sheet has none |
| Triangle steps | **fail, 0 of 18** | The one step (rule 1, the notch printed) fills the notch's hole and uses 6 to 59 new texels at 128 px (finding 7). Parts and sizes are kept. |
| Variants from sizes alone | pass | No variant known by name |
| Range ends | pass, 0 of 10 broken | Every ranged size at both ends, shut |
| Range corners | pass, 0 of 32 broken | |

Shots: `hero-*` and `top-*` for the 14 inch, 10 inch and 17 by 12 inch in every state; `hero-14-inch-flattened.png`, `-torn.png`, `-sagged.png`; `sheet.png`, `sheet-damaged.png`, `ends.png`, `near.png`, `far-10m.png`, `texture.png`. From `extra-shots.mjs`: `open-45.png`, `open-180.png`, `open-side.png`, `near-10-inch.png`, `near-open.png`, `near-step-down.png`, `notch-front.png`, `notch-front-step-down.png`, `tints-brown-black.png`, `flat-from-front.png`.

## What the numbers mean

**How it is built.** Every piece is a slab one board thick, laid out on the flat sheet outside face up, in the recipe's order. Then one turn and shift per piece folds it into each state, so nothing stretches and every piece keeps its size. The flat sheet is the texture (`texture.png`): outside faces on top, inside faces under them, then the cut-edge strip, a fold-edge strip and the broken-edge spot.

**What the folding gives for free.**
- The front and side walls are two layers rolled over their top, so their room-facing side is the white outside face.
- The floor and the lid's underside are brown.
- The notch is a round hole straddling the roll's fold on the flat sheet (`top-14-inch-unfolded-flat.png`).

**Where the triangles go**, 14 inch:
- Shut, 136: the floor's bottom, the front wall with its notch, the side walls, the back wall, the lid's top, the tuck flap's face seen through the notch, and the edges. The side flaps and inner faces are left out: nobody sees them.
- Open and flat, 228: every face, inside included.

**The ladder** (first variant):

| Step | What | Shut | Open or flat |
|---|---|---|---|
| −1 | the thumb notch printed dark on the front wall (rule 1) | 94 *under* | 144 *under* |
| **0** | as built: the notch cut, a half of a 12-sided circle | **136** *under* | **228** *under* |

Nothing goes up: there are no rings, rounds or round parts. On the 10 inch box (small, 100 to 300) step −1 shut is 94 *under*, and the rest are in range. Nothing is over or skipped.

**Damage.**
- **Flattened:** the front and side walls fall outward, the back wall and flaps crumple under the lid, and three random ridges cross the lid. About 476 × 419 mm and 11 to 17 mm tall on the 14 inch: about 1.3 times as wide along the hinge, 1.15 front to back.
- **Torn:** the lid and its flaps are gone. A ragged strip 6 to 20 mm deep stays on the back wall's top, and the inside shows.
- **Sagged:** the lid bows in 25.5 mm (half the height, the spec's cap), and the walls belly out 14 mm. From the hero angle it reads only faintly.

## Range ends

None broke. Length from 178 to 610 mm, width share 0.7 to 1.0, height 38 to 64, board 1.5 to 4: each builds, measures within 1 mm, and stays at 136 triangles. The lid angle ends (45°, 180°) change nothing in the shut state the check builds. Both were built open in `open-45.png` and `open-180.png`, and both look right. At 180° the lid lies flat behind the box at its top height, flaps pointing up.

## Guesses

| # | Guess | Why |
|---|---|---|
| 1 | The lid lies flush between the double walls, so the walls stand from the floor's top to the lid's top (inside height + 1 board). The back wall stands from the floor to the lid's underside (inside height). The lid reaches from the back's outside to the front wall's inside face (inside width + 1 board). | Steps 1 and 3 clash: "one board for the lid" in the height puts the lid on the walls, but then its flaps can't fold down inside them. Flush keeps both, and the outside sums. |
| 2 | The front wall runs the whole outside length. The side walls run from the back's outside to the front wall's inside face. The back wall and lid fit between the side walls. The corners aren't joined. | Step 2 names no corner flaps and doesn't say which wall runs through |
| 3 | "As wide as the box is tall" is the height size (inside, 51 mm), not the outside 57 | The spec doesn't say |
| 4 | The side flaps run along the lid between the back wall and the tuck flap, one board short at each end | Step 2 and Defaults give their depth, not their length |
| 5 | The lid print's "width" runs across the lid (along the hinge) and its "height" front to back, on the lid's own face | The spec's size `width` runs front to back |
| 6 | The notch is a half of a 12-sided circle, 6 pieces | No rule gives a cut's sides |
| 7 | Flat, the sheet lies outside up, turned so the lid print reads from the front: the tuck flap toward +Z, the front wall's layers at the back | Step 4 says outside up, not which way round. The map's front is where the label reads. |
| 8 | Fold edges map to their own plain strip, a shade darker than the outside | Step 6 gives a strip only for cut edges |
| 9 | The placeholder print reads "HOT AND FRESH" in a 5 mm frame on its band | The spec's own example words |
| 10 | What white, brown, red, black and green look like; the board's core at a cut edge; the printed notch's dark | Color words only |
| 11 | The only triangle step is rule 1, the notch. Nothing goes up. | No rings, rounds or round parts |
| 12 | Damage splits only what bends: the lid 6 by 6, the walls 6 along by 2 up for sagging, the rest whole | Recipe Defaults say every big face 6 by 6, which would pass the small box's 600 |
| 13 | Torn leaves a strip 6 to 20 mm deep, ragged in 12 steps. The tuck flap and side flaps go with the lid. | The spec says "ragged strip" |
| 14 | Flattened: the front and side walls fall outward, the back wall and flaps crumple under the lid, floor and lid keep their board | Shared lists give the height and width only |
| 15 | Flattened's random creases: three straight ridges, 3 to 6 mm, across the lid | The recipe's cuts along crease lines are simplified |
| 16 | The clashes `fits` looks for: notch wider than the front, tuck flap above the notch, side flaps on the floor, print band under 25 mm | None happens in range |
| 17 | The flat sheet is centered on its own footprint | The map's "at rest" pivot is for the shut box |
| 18 | Sagging's "its width" is the smaller of the inside length and width. The walls' 4% belly applies too. | The spec names only the lid's bow |

## What failed

- **Triangle steps, 0 of 18.** Rule 1 moves the notch into the texture. A cut leaves a hole in the sheet, so printing it fills new texels (6 to 59 at 128 px). This breaks "the texture layout never changes". It is the rule's gap, not the build's: no step can print a cut without covering its hole (finding 7).

Nothing else failed.

## What the spec could add

| # | What the probe met | Suggestion | Goes to |
|---|---|---|---|
| 1 | Steps 1 and 3 clash: a lid that adds a board on top can't tuck its flaps inside the walls | Say the lid sits flush between the walls, or that it lies on them with its flaps folded in from the walls' inside faces | Folded sheet recipe, step 1 or 3 (mailer) |
| 2 | Piece sizes on a mailer sheet are left out: wall heights, lid depth, side flap length, and how the corners meet | Give them in Defaults, as for the regular slotted box | Folded sheet recipe, step 2 and Defaults |
| 3 | "Outside face up" doesn't say which way round | Say which end faces +Z flat (the lid, so its print reads from the front?) | Folded sheet recipe, step 4 |
| 4 | The lid print's "width" and "height" clash with the spec's `width` (front to back) | Write "across" and "from the front edge" for a label on a face lying flat | Pizza box spec; shared lists, Labels |
| 5 | Must-have 2 says "a lid as wide as the box". A flush lid is 4 boards narrower than the outside, and 6 mm wall rolls show round it. | Say "as wide as the inside", or accept the rolls | Pizza box spec |
| 6 | Shut, the notch shows the white tuck flap behind it, so it hardly reads. Printed dark (`notch-front-step-down.png`) it reads clearly. | Print a shadow on the tuck flap behind the notch, or accept that the notch reads only when open | Pizza box spec, Shape; or folded sheet recipe, step 5 |
| 7 | Rule 1 can't print a cut without new texels | A cut that shapes the outline never moves into the texture; or the layout keeps a cut's area covered | Builder notes, Triangle steps |
| 8 | No side count for a round cut | Say a cut takes the small round parts' count | Builder notes, or shared lists Size classes |
| 9 | "As wide as the box is tall": inside or outside height? | Say which | Pizza box spec |
| 10 | Sagged: which width, and do the walls belly? | Say "the lid bows by 8% of its length, up to half the height; the walls don't belly" or similar | Pizza box spec |
| 11 | Flattened: which walls fall out, and how the 1.3 times holds when they don't fall the same way | Say the front and sides fall outward and the back folds under the lid | Folded sheet recipe, step 7 |
| 12 | Torn: whether the flaps go with the lid, and the strip's depth | Say so | Pizza box spec |
| 13 | Fold edges have no spot on the layout | Add a fold strip, or say fold edges take the outside face's color at the fold | Folded sheet recipe, step 6 |
| 14 | "Spots for the floor seen from inside" fits a tube style, not a mailer, whose floor is a panel | Say it is for tube styles | Folded sheet recipe, step 6 |

## Tool suggestions

- **Range ends:** an angle size is only tried in the first state, where it changes nothing. Build it in the state that names it ("lid open at lid angle").
- **Pivot:** an open state's outline moves by design. Show the shut box's base center as the pivot, rather than only the box center numbers.
- **Shots:** in `sheet.png` the large flat sheets crowd into their neighbors' rows; in `ends.png` the 178 mm box overlaps its 610 mm pair.
- **Triangle steps:** list which mesh a step's new texels come from, to tell a filled cut from a layout that grew.
