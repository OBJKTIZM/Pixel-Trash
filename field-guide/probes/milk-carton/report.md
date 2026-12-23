# Probe: Milk carton, first round

- **Spec:** `library/docs/specs/milk-carton.md`, status "draft 0.3, 2026-12-07", format 7 (first round on draft 0.2).
- **Spec commit:** none yet, the spec is new and not committed. Repo at `710a096`. The probe built from the working tree as it stands. That includes the gable top steps of the folded sheet recipe and the new shared list rows (coated board), all marked *(proposed)*. The probe tools as committed (17b6384).
- **Why:** the first probe of the milk carton. It is the folded sheet recipe's third object and its first gable top. It is also the first thin sheet and the first small object the recipe carries, so this round tests whether the new gable top steps are enough to build from.
- **Built:**
  - All 4 variants × sealed and opened: 8 models.
  - Both `spout` options on the half gallon, sealed and opened: 4 pick builds.
  - "Crushed from the side", "flattened" and "torn" on all 4 variants: 12 damaged models.
  - Each whole model at every step of its ladder.
  - In `extra-shots.mjs`: the screw cap's ladder (the runner steps only whole models), each damage's size, the cap against the fin at a range corner, and texels per mm. Shots: the spout from the right, front and above; the screw cap and the half pint at 0.6 m; each damage at 0.6 m and from another side; brown board with blue print; the back.
  - Probed 2026-12-07.
- **Evidence:** `results.json`, `extra.json`, `shots/`. To redo: `node field-guide/probes/tools/run.mjs milk-carton`, then `node field-guide/probes/milk-carton/extra-shots.mjs`.
- **Pages read** beyond the spec, shared lists, builder notes and map (parts 3, 5 and 6): the [folded sheet](../../../library/docs/recipes/folded-sheet.md) recipe page (the spec's recipe line, gable top style) and the [template](../../../library/docs/specs/template.md). The spec names no other spec.

## Result

Sealed, every variant reads as a milk carton at arm's length. You see a square white tube with a peaked roof, a thin fin, a gable triangle on the right and the front label. Opened, the pull-out spout reads as a small dark-mouthed beak. Every size measures right.

| Check | Result | Measured |
|---|---|---|
| Triangles (small: 100 to 300) | pass, 8 under | Sealed 22, opened 28, on every variant. Screw cap: 46 sealed (+34 for the cap, a closure counted apart), 56 opened. Damaged: crushed 34, flattened 38, torn 66 (cap 600). |
| Texture (one set) | pass | 512 on every variant |
| Sizes within 1 mm | pass | Width, depth, height, wall height, roof height, fin height. The front label's band, read from the texture (76.0 across, 9.5 from the left, 136.1 tall, 27.2 up on the half gallon). The cap diameter (34.2 at the corners), the ring 3.0 proud, the cap 17.1 tall. The spout tip 19.0 out and 35.6 above the eaves. Every model and pick build. |
| Pivot and orientation | pass | Base at y = 0, centred on the base (guess 17), front label facing +Z |
| One material | pass | One, "coated board and hard plastic" |
| Readable at 0.6 m | pass | Half gallon 421 px tall, quart 366, half pint 190. The roof, fin and right gable read on all of them. |
| At 10 m | pass | 25 px: a white block with a peaked top and a red band |
| Damage keeps the texture layout | **fail, torn 0 of 4** | Crushed and flattened add no texels. Torn uses 2,804 to 4,620 new texels: the inside faces (failure 1). |
| Picks | pass, 4 of 4 | Pull-out spout and screw cap, sealed and opened. The half pint drops the screw cap and doesn't offer it. |
| Named parts | pass, 24 of 24 | `body`, `fin`, `gable end 1` and `2`, `spout ring`, `screw cap`, `front label` (a marker); `pull-out spout` by its pick option |
| Outline points | none (recipe) | A folded sheet has none |
| Triangle steps | pass, 8 of 8 | Whole models have nothing to step (see below). The screw cap's steps pass too (in `extra.json`). |
| Variants from sizes alone | pass | No variant known by name |
| Range ends | pass, 0 of 10 broken | Every ranged size at both ends, sealed |
| Range corners | **4 of 32 broken** | The screw cap stands taller than the fin (failure 2) |

## What the numbers mean

**How it is built.**
- The carton is one thin sheet: two faces back to back, with no edge faces.
- Every visible piece is a flat polygon placed from the flat sheet. The panels run back, left, front, right, then the 8 mm glued strip, so the strip joins the back right corner.
- Above the walls is the roof row: the front and back roof panels, and the side panels, each holding its gable end and the part that folds in. The fin strip runs across the top.
- The flat sheet is the texture (`texture.png`): outside faces on the top half, inside faces under them, and spots for the plastic ring and cap in a band at the bottom.

**Where the triangles go**, sealed: 4 walls (8), the bottom's two flaps (4), the two roof panels (4), the two gable ends (2) and the fin's two faces (4). Hidden faces (the inside, the folded-in parts) aren't modeled.
- **Opened:** the right gable loses its top to the spout (3 triangles), plus the spout's two lower faces and its two-triangle mouth.
- **Screw cap:** the ring's side adds 24; the cap is 34 (side and top).

**The ladder.** The carton has no rings, rounds or main round parts. Only the spout ring is a small round part (12 sides).

| Model | Down | As built | Up |
|---|---|---|---|
| Every variant, both states (pull-out spout) | 22, 22 (no change) | **22** *under* (opened 28) | none |
| Screw cap, sealed | 34 (+16 cap) *under*: rule 3, ring and cap to 6 sides; 46 (no change): rule 1, the ring holds the cap | **46** (+34 cap) *under* | none |
| Screw cap, opened | 22 (no change); 22 *under*: rule 1, the ring printed on the roof, leaving a marker | **56** *under* | none |

Nothing is over or skipped. Nothing goes up, because small round parts going up stop at 12, which they already are.

**Damage** (half gallon):
- **Crushed from the side:**
  - The front wall is creased down its middle and across at half height.
  - At half height it leaves 47.5 mm of depth (50%) and bulges to 111.1 mm wide (117%).
  - The base, the roof and the fin don't move.
  - It reads at 0.6 m: the label folds with the crease.
- **Flattened:**
  - Lies on its back, front up: 229 long × 19.4 thick × 157 mm across.
  - The roof is pressed over to the right, with the fin folded down onto it.
  - It reads clearly. Built standing first, it looked like a cereal box (finding 7).
- **Torn:**
  - A ragged hole from just under the fin down through the right gable, to 0.25 of the height below the eaves (bottom at 121.1 mm).
  - Two tabs hang by one end, and the inside shows.
  - From the right it reads (`torn-right.png`). From the hero angle you see the gable almost edge-on, so only a ragged sliver shows (`hero-half-gallon-torn.png`).

**Texels per mm on the 512 texture:** half gallon 0.77, quart 0.89, litre 0.84, half pint 1.72. The tall sheet leaves 41% of the texture's width empty, so the label's text is a little soft at 0.6 m.

## Range ends

None broke:
- width 57 to 100;
- height 1.2 to 3.5 times the width (114 to 332.5 mm on the half gallon);
- roof height 0.4 to 0.5 of the width;
- fin height 0.1 to 0.18;
- cap diameter 0.3 to 0.4.

Each builds and measures within 1 mm at 22 triangles. The cap diameter's ends change nothing here, because the range test builds the default pull-out spout (tool suggestion 2). At a roof height of 0.4 the gable is lower than the recipe's 45° scores allow (finding 1).

## Guesses

| # | Guess | Why |
|---|---|---|
| 1 | The bottom flaps are half the width deep, and the bottom shows the front and back flaps meeting in the middle | The recipe says only "its bottom folded flat" |
| 2 | The gable's apex is the ridge's end, at the roof height | The recipe's 45° scores meet there only when the roof height is half the width; the range goes to 0.4 |
| 3 | Opened spout: its lower faces start halfway up the gable's slant edges and a quarter of the roof height up its middle, and meet at the tip. The mouth runs from the ridge's end to the tip. The roof panels don't move, so the ends' "spread" isn't modeled. The spout's faces take the sheet's folded-in part. | The recipe gives only the tip (Defaults) |
| 4 | The cap is as wide as the ring, and the ring takes the screw cap's colour | The spec gives the ring "the cap diameter wide" and no colour for it |
| 5 | The glued strip is printed as a faint line 8 mm from the back right corner, outside and inside | Step 5 says "printed outside and inside", not how |
| 6 | The label is a 2.5 mm frame with "MEADOW DAIRY / WHOLE MILK" in block print | The spec's own example words, plus a made-up name |
| 7 | The plain bands: across the other walls from 0.75 to 0.88 of their height, and across the middle third of each roof panel | The spec says only "plain bands" |
| 8 | The opened ring's mouth is printed dark across 0.7 of its width | No wall thickness is given |
| 9 | The clashes `fits` looks for: no walls left, the ring wider than its roof panel, the cap past the ridge, the cap taller than the fin | Clashes this layout could have |
| 10 | The coat gives a soft sheen (roughness 0.55) | Coated board's look isn't given |
| 11 | What white, red, blue and the rest look like; the inside is the board's colour at 0.6 of its brightness, standing in for shadow | Colour words only; no inside colour |
| 12 | The ring and cap get their own spots in a band at the texture's bottom | They aren't on the flat sheet |
| 13 | No cut-edge strip, fold strip or broken-edge spot: a thin sheet has no edge faces | Step 6 lists them for every folded sheet |
| 14 | Crushed: the front wall takes it, creased down its middle and at half height. 50% of the depth is left, the front corners go back 15% of the width, the walls bulge to 117% | The recipe says "the walls beside it leaning in", the shared lists "bulging the other way"; the spec names no wall |
| 15 | Flattened lies on its back with its long side to the front. It is pressed to a fifth of its lying height (its depth) and 1.3 times as wide, with the roof sheared over to the right and the fin folded onto it. The front wall gets small random creases. | The spec gives no direction to press in and no pose; built standing, it didn't read |
| 16 | The torn hole's outline: it leaves the gable's edges at 0.8 of the roof height, crosses the eaves at 0.22 and 0.8 of the width, and its ragged bottom runs 0.11 to 0.25 of the height down. Two tabs hang from it. | The spec gives only the depth |
| 17 | The pivot is the middle of the base, the part that touches the ground (`pivot: "ground"`), so the opened spout's overhang doesn't move it | Map part 3, "At rest" |
| Step 1 | The ring is printed (rule 1) only where no cap sits on it | The cap needs the ring to sit on |
| Step 2 | The cap follows the ring's side count | A closure follows its object's side count |

The camera (60° field of view on 1920 by 1080) is the probes' usual guess.

## What failed

1. **Torn's texture layout, 0 of 4.** Only torn shows the inside: opened prints the spout's mouth dark, so no state uses the inside half of the layout. Recipe step 6 lays the inside out anyway, and the check compares a damage only against what the states cover. This is a gap between the rule and the tool, not a bug in the build.
2. **Range corners, 4 of 32.** With the roof height at 0.4 of the width, the fin at 0.1 and the cap at 0.4, the cap's top passes the fin's top: by 1.3 mm at the narrowest corner, more on the taller ones. The spec's height ("the base to the fin's top") is then not the outline's top.

## What the spec could add

| # | What the probe met | Suggestion | Goes to |
|---|---|---|---|
| 1 | The 45° scores meet the ridge only at a roof height of half the width; the range goes to 0.4 | Say the scores run from the eave corners to the ridge's end, or fix the roof height at 0.5 | Folded sheet recipe, gable top; or milk carton spec |
| 2 | The opened spout can't be built from the page: where it leaves the gable, whether the gable tilts, how far the roof ends spread | Give the spout's corners as shares (like the tip), or say the roof ends don't move | Folded sheet recipe, gable top and Defaults |
| 3 | The bottom's flaps have no depth, and nothing says which flaps show | Give a default (half the width?) and say which flaps show from below | Folded sheet recipe, Defaults |
| 4 | Only torn shows the inside, so its layout check fails | Say the recipe's inside half belongs to the whole model's layout even when no state shows it | Builder notes, "One layout for every version" |
| 5 | The inside is the board's colour, and with no shadows drawn the torn hole hardly reads | Print the inside darker, as the pizza box's notch is, or give the inside its own tint | Folded sheet recipe, step 5; or the spec's tints |
| 6 | A thin sheet's torn edge has no faces for the broken-edge spot, and the hole's width isn't given | Say what a thin sheet's torn edge shows, and give the hole's width | Builder notes, Damage; milk carton spec |
| 7 | Flattened: no direction to press in, no pose. Standing, it reads as a thin box. | Say it lies on its back, front up, pressed to about a fifth of its lying height | Milk carton spec, Goes together; shared lists, Damage shapes |
| 8 | Crushed: the recipe's walls "leaning in" and the shared lists' bulge "the other way" disagree, and no wall is named | Pick one, and name the front wall | Folded sheet recipe, step 7; milk carton spec |
| 9 | Screw cap: its width against the ring, the ring's colour, the mouth's size; it can stand above the fin | Say the cap is the ring's width and colour; bound the cap diameter by the roof height, or accept it | Milk carton spec |
| 10 | The glued strip doesn't read on a thin sheet. It lies inside at the back right corner, and its edge line is under one texel. | Say a thin sheet's glued strip is printed only inside, or not at all | Folded sheet recipe, step 5 |
| 11 | The cut-edge and fold strips and the broken-edge spot have nothing to hold on a thin sheet | Say a thin sheet leaves them out | Folded sheet recipe, step 6 |
| 12 | The tall sheet leaves 41% of the 512 texture empty: 0.77 texels per mm on the half gallon | Let a small object whose inside never shows skip the inside half, or place it beside the outside | Folded sheet recipe, step 6 |
| 13 | Flattened lying turns the gable ends round, so `gable end 1` becomes the right one | Number repeats on the whole model, and keep the numbers through damage | Builder notes, Naming and markers |
| 14 | The plain bands' places aren't given | Fine to leave to the looks; say so | Milk carton spec, Labels |

## Tool suggestions

1. **Triangle steps on pick builds.** The screw cap's ladder exists only in a pick, so the runner never checks it. `extra-shots.mjs` did (it passes). Run `stepCheck` on pick builds too.
2. **Range ends with the pick that shows a size.** The cap diameter's ends were built on the default pull-out spout, where nothing uses the size. Build a size at its ends with the first pick option that uses it.
3. **The layout check against the recipe's layout.** Let a build name the inside half as part of the whole layout, so a damage that is the only thing showing the inside isn't failed.
4. **Damage on one state only.** Damage is built only on the first state (sealed). Opened cartons can be torn or crushed too; consider one damaged build per state.

## Quick check on draft 0.3 (2026-12-07)

Checked the spec manager's eight fixes on draft 0.3, 2026-12-07 (spec not committed yet), repo at `6a24fc6`, with the probe tools as committed (17b6384). I built from the working tree, including the folded sheet recipe's new gable top steps, the builder notes and the shared lists, all marked *(proposed)*.

`milk-carton: 8 models, range ends broken 0 of 12, triangles pass 8 (8 under), 12 damaged, 4 pick builds (triangles pass 4), ranges broken 0 of 64, named parts pass 24 of 24, outline points none (recipe), triangle steps pass 8 of 8, 22 to 22 in 3 steps (0 in range, 1 under), errors 0`

| Fix | Holds? | Measured or seen |
|---|---|---|
| 1. The screw cap stays below the fin at every range corner, square to its roof panel | holds | Range corners: 0 of 64 broken (was 4 of 32). In `extra-shots.mjs`, the cap was built at all 16 corners of width, height, fin height and cap diameter. Its top stays 3.3 mm (worst corner: width 57, fin 0.1, cap 0.36) to 19.7 mm under the fin's top; at the default it is 11.8 mm under. The cap's axis is 0.000° off the roof panel's normal. `screw-cap-corner.png` shows it clear of the fin. The cap is 31.35 across and 15.7 tall on the half gallon. |
| 2. The pull-out spout opens as the recipe now says | partly | The page now gives the tip as two sizes (19.0 out, 35.6 above the eaves on the half gallon; both measure right) and the halfway points the lower faces start from. It also gives the mouth from the ridge's end to the tip, and says the roof panels and the fin stay put. The tip moves with its sizes (`spout-reach-low.png`, `spout-reach-high.png`). **It can't quite be built from the page alone.** Taken literally, with the two lower faces starting from the line between the halfway points, they lie in one plane: one flat face, not two. Where their shared crease meets the gable is still guess 3. The recipe and the spec also name different parts of the flat sheet for the spout: "the folded-in part" against "the gable's top". Opened is still 28 triangles. |
| 3. Flattened lies on its back | holds | As the first round built it (guess 15): front up, 229 × 19.5 × 157 mm, 38 triangles. It reads clearly (`hero-half-gallon-flattened.png`). The page now settles the pose; only which way the base points and how far the roof shears are left to guess. |
| 4. Crushed: the front wall caves in, the sides bulge out | holds | The front corners no longer move back. At half height, 47.5 mm of depth is left at the crease's middle (50%), and the walls bulge to 111.1 mm (117%). 34 triangles. It reads at 0.6 m (`near-crushed.png`); from above, the front's V and the bulging sides show (`crushed-above.png`). |
| 5. Bottom flaps half the width deep | holds | The front and back flaps, each 47.5 mm deep on the half gallon, meet in the middle (`bottom.png`). Guess 1 is settled. |
| 6. Roof height fixed at half the width; height range [width, 300] | holds | The roof height has no range now, so the range ends drop it: 12 ends, 0 broken. The scores measure 45.000° and the gable's apex is 0.000 mm from the ridge's end at width 57 and 100, and at height = width and height 300. Guess 2 is settled. At the height's low end (95 on the half gallon, walls 35 mm), the carton reads as a squat box with a roof, not a tall tube (see "What still fails"). |
| 7. Torn reaches the front roof panel; does the layout check pass now? | partly | The hole now takes the front roof panel's right end, from halfway up its slope to the ridge (guess 18). From the hero angle it reads as a ragged bite at the roof's top right corner (`hero-half-gallon-torn.png`, `near-torn.png`; the screw cap carton too, `near-torn-screw-cap.png`). The inside is mid grey, so the bite reads, but softly. 74 triangles (98 with a screw cap), lowest tear 120.9 mm. **The layout check still fails, 0 of 4**, but only because of how the tool compares damage. All 3,362 new texels (half gallon) lie in the inside half. Counted apart, torn adds 0 new texels. No state shows the inside, and the check compares a damage only against the states. |
| 8. The thin sheet leaves off the glued, cut-edge and fold strips | holds | The glued strip is gone from the layout and the print; the cut-edge and fold strips were already left out. On the half gallon the texture is still 0.77 texels per mm (quart 0.89, litre 0.84, half pint 1.72). The layout is bound by the sheet's height, not its width, so dropping the 8 mm strip gains nothing. The flat sheet's two halves fill 54% of the 512 texture, and every version together uses 45%, so 55% stays empty. The sheet spans 58% of the usable width. |

Also rerun: `extra-shots.mjs`, for the screw cap's ladder (unchanged: 34, 46, 46 sealed; 22, 22, 56 opened; no new texels) and the cap against the fin at the range corners (now all 16 corners, above).

**Guesses settled:**
- 1: the bottom flaps.
- 2: the gable's apex at the ridge's end.
- 4: the cap as wide as the ring, the ring in the cap's color.
- 5: the glued strip's print is gone.
- 8: the mouth across 0.7 of the ring.
- 13: no edge strips on a thin sheet.

**Guesses narrowed:**
- 3: now only where the spout's two lower faces meet; I kept a crease from the gable's middle, a quarter of the roof height up, to the tip.
- 14: now only the bulge's spread, 117% at half height fading to the base and eaves.
- 15: now only the pose's direction, the base to the left and the roof sheared 0.7 of its height.
- 16: the hole now leaves the gable's front edge at 0.5 of the roof height and crosses the eaves at 0.2 and 0.8.

**New guess:**

| # | Guess | Why |
|---|---|---|
| 18 | Where torn reaches the front roof panel: its right end is torn away from halfway up its slope to the ridge, the ragged edge 0.12 to 0.22 of the width in from the right | The spec says only "the right end of the front roof panel" |

**What still fails:**
1. **Torn's texture layout, 0 of 4.** The build now follows the builder notes, but the check still fails, because of the tool. Counted apart, the inside half takes every new texel (tool suggestion 5).
2. **The opened spout isn't fully on the page.** One point is missing (fix 2).
3. **The height's low end reads as a squat box.** At height = width, the walls are 0.37 of the width. Must-have 1 asks for "a tall, square tube", and the shortest variant, the half pint, is 1.27 times its width.

## What the spec could add

| # | What the probe met | Suggestion | Goes to |
|---|---|---|---|
| 1 | Taken literally, the spout's two lower faces lie in one plane | Say where their crease meets the gable (a quarter of the roof height up its middle?), or call it one face | Folded sheet recipe, gable top, Opened |
| 2 | The recipe gives the spout's faces "the folded-in part", the spec "the gable's top" | Pick one part of the flat sheet for the spout's faces | Milk carton spec, pull-out spout phrase; or the recipe |
| 3 | At height = width the walls are 0.37 of the width and the carton reads as a squat box | Start the height at about 1.2 times the width | Milk carton spec, sizes |
| 4 | 55% of the 512 texture stays empty: 0.77 texels per mm on the half gallon | Let the inside, which only a damage shows, take a smaller scale than the outside. Outside at 0.75 of the texture's height would give about 1.2 texels per mm | Builder notes, "One layout for every version"; folded sheet recipe, step 6 |
| 5 | The torn bite's inside is mid grey and reads softly | Print the inside darker, or give it its own tint (still open from the first round) | Folded sheet recipe, step 5; or the spec's tints |

## Tool suggestions

5. **A kept spot for the inside.** Let a build name the inside's spot, as `brokenSpot` does for broken edges, so a damage that is the only thing showing the inside isn't failed.
6. **Range ends in the state and pick that show a size.** Extends suggestion 2. `spout reach` and `spout tip` are built at their ends while sealed, where no spout shows, and the cap diameter on the pull-out spout. `extra-shots.mjs` looked at the spout's ends instead.

## The bottom as one square (2026-12-23)

The owner asked for the fewest triangles the shape allows. The bottom's front and back flaps lie in one plane, so they are now one square of 2 triangles instead of two rectangles of 4. The numbers above are from before this change.

| Model | Before | Now |
|---|---|---|
| Sealed, every variant | 22 | **20** |
| Opened, pull-out spout | 28 | 26 |
| Screw cap, sealed (+34 for the cap) | 46 | 44 |
| Screw cap, opened | 56 | 54 |
| Crushed from the side | 34 | 32 |
| Flattened | 38 | 36 |
| Torn (its inside bottom is one square too) | 74 | 70 |

**20 is the fewest for this shape.** A closed surface has twice its corners less four triangles, and the sealed carton has 12 corners: 4 at the base, 4 at the eaves, 2 at the ridge and 2 at the fin's top. Fewer would mean dropping a corner, like the fin's, or drawing the fin from both sides.

- **The look:** the same from every side. The line where the flaps meet is now drawn, in the color and the normal map (`bottom.png`).
- **Checks:** the same results as before. Torn still fails the layout check for the tool's reason (tool suggestion 5).

| # | Guess | Why |
|---|---|---|
| 19 | The square takes the middle of the front flap's place on the texture, at half the scale both ways, with a 1.5 mm line across it where the flaps meet | The flaps' row on the flat sheet is only half the width deep, so the whole square doesn't fit at full scale. The bottom is plain board, so it loses nothing but sharpness |
