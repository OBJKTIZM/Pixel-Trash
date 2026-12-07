# Probe: Shopping cart, third round

- **Spec:** `library/docs/specs/shopping-cart.md`, status "draft 0.6, 2026-12-06", format 7. See the quick check at the end; the rest of this report is on draft 0.5.
- **Spec commit:** `f3ce093` (draft 0.4), repo at `0e3e90c`. Draft 0.5 and a change to the template are in the working tree, not yet committed; the probe built from them as they stand. The probe tools had this round's own change, not yet committed: a model under its triangle range's bottom passes, marked under.
- **Why:** a re-probe on the revision that answered the second round. The back gate now owns the basket's back top wire and swings up and in on a hinge rod above the rim. The caster plates are as wide as the tube, the tube is a share of the width, and the shares were reset so carts nest at every corner.
- **Built:** 4 variants × seat folded and seat open (8 models), 12 pick builds, and "bent" and "snapped" on all 4. Each whole model at every step of its ladder. In `extra.mjs`: rows of three nested carts, with real triangles tested between every pair, on every variant with the rack on and off, and at 64 range corners. Probed 2026-12-06.
- **Evidence:** `results.json`, `extra.json` (nesting), `shots/`. To redo: `node field-guide/probes/tools/run.mjs shopping-cart`, then `node field-guide/probes/shopping-cart/extra.mjs`.
- **Pages read** beyond the spec, shared lists and map (parts 3 and 6): the [tube frame](../../../library/docs/recipes/tube-frame.md) recipe page (the spec's recipe line) and the [template](../../../library/docs/specs/template.md).
- **Earlier rounds:** [report-1.md](report-1.md), [report-2.md](report-2.md). Their screenshots are in git history.

## Result

Two carts nest now, on every variant and at every range corner. A row of three doesn't: the second cart's swung gate runs into the front cart's handle.

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500) | pass | 1,246; 1,258 with the coin lock. Bent 1,272 to 1,284, snapped 1,114 to 1,126. |
| Texture (medium: 1024, one set) | pass | One 1024 texture; a solid and a see-through material, as the shared lists allow for wire |
| Sizes within 1 mm | pass | Every size on every model and pick build, the new gate hinge rise included. The wire is read from the texture. |
| Pivot at base center, front +Z | pass | Base at y = 0, centered on the whole footprint (guess 33); the basket's front faces +Z |
| Readable at 2 m | pass | 695 px tall at the spec's hero angle (turn 160, tilt 30). Handle, hinge rod, gate frame, seat, ad panel and the narrowing basket read. |
| At 10 m | pass | 137 px: the frame, the red handle and seat, the wire as a haze |
| Damage keeps the texture layout | pass | All 8 damaged models use no new texel |
| Picks | pass, 12 of 12 | Both caster wheels, both finishes, both ad panel places |
| Named parts | pass, 28 of 28 | As before, plus the new `hinge rod`. The gate's top wire is part of `back gate`. |
| Outline points | pass, 8 of 8 | 30 points on each model, every one draggable |
| Triangle steps | pass, 8 of 8 | No step goes the wrong way, loses a part or size, or uses a new texel. One step up now fits. |
| Tints | read | The object's colors, a variant's own `tints` over them, and colors sent as picks by zone name |
| Nesting, two carts | pass | No triangles cross, on all 4 variants with the rack on and off, and at 64 range corners |
| Nesting, three in a row | **fail** | The second cart's swung gate meets the front cart's handle grip, on all 4 variants (finding 1) |
| Range ends | fail, 10 of 16 | Only the three-in-a-row problem, also at the anchor (finding 1) |
| Range corners | fail, 144 of 256 | Only the three-in-a-row problem. Every one-cart and two-cart check passes at every corner. |

Shots: `hero-*` and `top-*` for every variant and state; `hero-*-<pick>` for the picks; `hero-standard-cart-bent.png`, `hero-standard-cart-snapped.png`; `side.png`, `near-whole.png`, `rack-on.png`; `nested-side.png` and `nested-back.png` (three carts, rack on, gates swung); `nested-gate.png` (two carts, the gate over the next basket); `nested-european.png` (the gate swung by the coin lock); `sheet.png`, `sheet-spaced.png`, `sheet-damaged.png`, `ends.png`, `near.png`, `far-10m.png`, `texture.png`.

## What the numbers mean

**The new back.** A hinge rod runs across between the uprights, 51 mm above the rim. The gate hangs straight down from it, and its top wire is the back of the rim. The basket's back lies in the rod's plane, and the uprights pass beside the basket, which is narrower than the width (`side.png`). Swung by 100°, the gate lies over the next basket with the folded seat on top (`nested-gate.png`).

**Where the triangles go.** Casters 576 (wheels 384, forks 192), basket edges 196 (rim wire 116, corner wires 80), back gate 138, side tubes 136, brackets 48, bumpers 40, the rest 112 (hinge rod, base front, handle, grip, seat, ad panel, panels). The open rim and the gate's own frame cost about 140 fewer than last round's two closed loops.

**The ladder** on the US carts:

| Step | What | Triangles |
|---|---|---|
| −3 | the caster wheels' bevel goes hard (rule 5) | 910 |
| −2 | each bend to one piece (rule 2) | 1,102 |
| −1 | the coin lock into the texture (rule 1): nothing here | 1,246 |
| **0** | as built: casters 12 sides, a 4 mm bevel, bends by the recipe | **1,246** |
| +1 | casters to 16 sides (rule 6) | 1,374 |
| +2 | a ring each side of each bend's middle (rule 2) | 1,518, *over*, skipped |

The European trolley: 910, 1,102, 1,246 (lock printed over the handle), **1,258**, 1,386, then 1,530 *over* and skipped. Thin tubes and wires stay at 6 sides going up. Nothing is under the range.

**Nesting room per nest step**, middle to middle, from `extra.json`. The spec asks for two tubes on the runs and plates, and one tube elsewhere:

| Variant | Tube | Nest step | Runs and plates close in | Sides close in | Floor and rack rise | Hinge rod over the next rim | Grip over the next rim |
|---|---|---|---|---|---|---|---|
| standard | 24.9 | 302 | 62.1 | 29.1 | 34.4 | 46.8 | 71.7 |
| compact | 20.6 | 255 | 51.0 | 23.8 | 32.9 | 44.5 | 72.3 |
| large | 25.4 | 318 | 63.4 | 29.7 | 37.3 | 51.0 | 79.5 |
| European | 25.8 | 318 | 64.4 | 30.2 | 35.3 | 48.0 | 73.0 |

Over all 256 corners, the closest calls are still on the right side:
- runs and plates: 5.1 mm more than two tubes (long, narrow, low);
- sides: 1.5 mm more than a tube (long, narrow, tall);
- floor and rack: 3.1 mm more than a tube (long, wide, low).

The rack sits at least 68 mm over the next base, and the floor 77 mm over the next rack.

**A row of three.** The least gate swing at which three carts clear: 101° (standard, large, European), 102° (compact). At the default 100° the second cart's gate meets the front cart's grip by 4.6 mm on the standard cart.

## Range ends

Each ranged size at both ends, one at a time, the rest as the standard cart. Every one-cart and two-cart check passes at every end. The anchor itself has the three-in-a-row problem: the next gate meets the grip by 4.6 mm, and the ad panel behind it by 3.5 mm.

| Size | Low | High |
|---|---|---|
| length | 800: grip 15.3 mm, ad panel 14.2 | 1,100: clears, just |
| width | 450: grip 4.2, ad panel 3.7 | 620: grip 4.7 |
| height | 950: grip 1.3, ad panel 0.2 | 1,110: grip 9.3, ad panel 8.2 |
| handle width | 550: as the anchor | 637: as the anchor |
| tube | 20.3: grip 4.3, ad panel 3.6 | 27.2: grip 4.8 |
| wire | 4: as the anchor | 7: as the anchor |
| rim wire | 7: grip 4.1, ad panel 3.0 | 10: grip 5.6, ad panel 4.5 |
| gate swing | 95: grip 29.9, ad panel 28.1 | 105: clears |

Every end is 1,246 triangles.

## Guesses

Numbers carry over from earlier rounds where the subject is the same; settled ones are gone. The code marks each (`// guess 9`); step guesses are marked `// step guess:`.

| # | What the spec didn't say | The guess |
|---|---|---|
| 4 | Where the basket's back sits | The gate hangs straight down from the hinge rod, so the basket's back lies in the rod's plane (changed) |
| 4a | The basket's brackets | Flat bars at the rim and floor, from each upright to the back corner |
| 7 | How far "just" is | 10 mm; also how far the bumpers reach past the front caster plates |
| 9 | Where the handle's ends and grip go | Ends flush with the uprights' outsides; the grip between the uprights |
| 11 | What the wheelbase measures | Axle to axle; the back casters fixed under the bends |
| 13 | The caster's plate and fork | 5 mm plates, a round bearing under a swivel's plate (no wider than the plate), a 4 mm bevel on the wheel |
| 13a | A plate as wide as the tube is narrower than the wheel | The fork still straddles the wheel: about 44 mm across, under a 25 mm plate (new) |
| 15 | Caster sides as built | The class's lowest, 12 (the recipe's too) |
| 22 | The rack's ends | From two tubes plus 10 mm in front of the back bend to 10 mm behind the front wheels |
| 23 | The seat flap's thickness and width | 12 mm; 90% of the gate's inside width, on its inside face |
| 23a | The leg holes' size and place | Each a quarter of the gate wide, 100 mm tall, from 10 mm over the hinge |
| 25 | The ad panel's thickness | 8 mm |
| 25a | Exactly where the ad panel hangs | On the handle: its top level with the bar's top, its front against the grip's back, since the grip covers the bar's middle. On the basket front: its top level with the rim's, its back against the rim wire (changed) |
| 27 | How bent and snapped go, and the hero side | The hero side is +X. Bent kinks the upright outward 30° halfway up the basket; snapped takes the +X back caster. |
| 29 | How the finish looks on one material | Only the shine changes |
| 30 | Tint shades and ad art | Placeholder shades for the tint words; "PROBE" on the ad panel |
| 32 | Where the gate hinge rise is measured, and where the rod meets the uprights | To the rod's middle; the rod ends at the uprights' middles (new) |
| 33 | The pivot when something reaches past the length | The middle of the whole footprint, which reaches 8 mm past the grip's back with the ad panel on the handle (new) |

Step guesses: the 80 mm coin lock is a small part for rule 1. A bend piece turns 30° at most. With more sides, the caster wheel's face print shrinks to fit inside the one as built.

## What failed

1. **A row of three doesn't nest at the default gate swing.** Two carts nest cleanly, but in a row, the middle cart's gate is swung too. It rises from its rod one nest step behind the front cart, at only 10° above level (100° swing), so it has climbed about 53 mm by the time it reaches the front cart's handle. The grip's top is 0.05 of the height (51 mm) above the rod, plus the gate's own wire. So the gate meets the grip, and the ad panel hung behind it (`nested-side.png`). By 1.3 to 15 mm at the ends; 101° clears the standard cart, 102° the compact. At 95° every corner clashes. At 105° the triangle test clears every corner tried; the plan check finds 16 short, tall corners touching within 1.1 mm.

Smaller points:
- **The ad panel sticks out past the length.** Hung behind the handle, it reaches 8 mm past the grip's back, where the length ends. So the model is 1,016 mm long overall, and the pivot centres on that (guess 33).
- **The bends pass the width.** The runs measure 579 at their ends, but they slant outward toward the back, so the bends' outsides reach 598 mm. The back forks reach 619 mm. The spec names only the handle and the back forks as passing.
- **The fork is wider than its plate:** about 44 mm across a 25 mm plate (guess 13a). It sits under the runs' height, so it doesn't touch the next cart.
- **The handle is 4.5 mm behind the hinge rod**, middle to middle: both sit on the leaning uprights, only 36 mm apart in height. "Just behind" (guess 7) would be 10. The grip still clears the rod's top by 17 mm.
- **The European's swung gate passes its coin lock by about 2.7 mm** (1.7 at 105°).
- **The ad panel on the basket front** takes the same height as on the handle, about 75 mm, which the spec ties to the handle.

Not tested: crushed from the side, flattened, melted; a cart with no casters or no seat; looks; normal maps.

## Since the last probe

### Old guesses

| Old # | About | Now |
|---|---|---|
| 4 | Where the basket's back sits | **Changed:** the gate hangs from the hinge rod, so the back is in the rod's plane |
| 4a, 7, 9, 11, 15, 22, 23, 23a, 25, 27, 29, 30 | | **Open,** as before |
| 13 | The caster | **Open;** the bearing narrowed to the plate. The fork's width is new (13a). |
| 14 | Bumpers past the plate | **Settled:** "just past the front caster plates" |
| 25a | Where the ad panel sits | **Mostly:** the spec says where it hangs and how tall. Exactly against what is open (25a). |
| 26 | Where the coin lock sits | **Settled:** on the front of the handle's middle, its top level with the grip's |
| 31 | Where the width is measured | **Settled:** where the bottom runs end at the bends |

### Old failures

| Old # | Failure | Now |
|---|---|---|
| 1 | Carts can't nest: level rims, the gate's hinge, the caster plates | **Fixed for two carts.** The next rim passes 47 mm under the hinge rod, the gate lies over the next basket, and the runs and plates close in 62 mm a step against 50. A row of three is new (finding 1). |
| 2 | The shares miss "more than a tube" | **Fixed:** every margin holds at every corner, the closest 1.5 mm |
| 3 | The ad panel under the handle reaches below the rim | **Fixed:** it stops a tube above the rim |
| — | The folded seat stood above the rim | **Fixed:** 22.7 mm below it |
| — | Caster plates past the width | **Fixed:** the plates are as wide as the tube; the spec lets the back forks pass |
| — | The coin lock stood above the grip | **Fixed:** level with it |
| — | The rack only checked in `extra.mjs` | **Still** (tool) |

### New with the revision

| Change | How it landed |
|---|---|
| The back gate owns the back's top wire, hung from a hinge rod the gate hinge rise above the rim | Built; the rise measures 50.8 mm. The next rim passes under it at every corner. |
| The gate swings up and in on the rod and lies over the next basket, seat on top | Yes for two carts. In a row of three it meets the handle ahead (finding 1). |
| Caster plates as wide as the tube | Built; the plates pass beside the next cart's runs. The fork stays wider (13a). |
| Tube a share of the width (0.035 to 0.047) | 24.9 on the standard cart; the shares hold at every corner |
| New shares: front width, depth, floor rise, base front width, nest step, seat sizes | Each measured within 1 mm; the nesting line holds at every corner |
| Width where the runs end at the bends | Measured 579.0; the bends and back forks pass it |
| Ad panel: height and place | Built; 74 mm tall on the standard cart, a tube over the rim; sticks 8 mm past the grip |
| Coin lock on the handle's front, top level with the grip | Built; level to 0.0 mm |
| Nesting with or without the rack | Both clear for two carts |
| Thin tubes stay at 6 sides going up | Already so; the up steps are casters and bends |
| A variant's own tints | Read, with picks by zone name; no variant sets any yet |

## What the spec could add

Suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Let a row of three nest: a larger gate swing (over 101° at the defaults, and over 105° at the shortest, tallest corners), or say that a swung gate rests on the handle ahead, or tie the hinge rise to the nest step | The spec |
| 2 | Give the ad panel's thickness, and say whether the length reaches it when it hangs behind the grip | The spec |
| 3 | Say that the bends pass the width too, by about 10 mm each side | The spec |
| 4 | Say the caster's fork straddles its wheel, wider than a tube-wide plate | The spec, or shared lists' caster |
| 5 | Say how far the handle sits behind the hinge rod: 4.5 mm as built | The spec |
| 6 | Say whether the ad panel on the basket front keeps the handle's height rule | The spec |
| 7 | Keep the coin lock clear of the swung gate: about 2 to 3 mm as built | The spec |
| 8 | Say where the gate hinge rise is measured to, and where the rod meets the uprights | The spec |

## Tool suggestions

1. The page never builds a switch on, so the bottom rack is only checked in `extra.mjs`.
2. `fits()` gets sizes only, not picks. The ad panel's place is a pick, so the build spots the European by its coin lock's size.
3. No shared tool places a nested row or checks models against each other; `extra.mjs` does both, now with rows of three.
4. `resolve()` lists a variant's switches without saying they start off.
5. The summary line's "N in range" counts the first variant only.
6. The range ends check calls a problem new when only its millimetres differ from the anchor's, so ends that only shift the anchor's problem count as broken.
7. `resolve()` drops a variant's `tints`; each build reads them from the spec itself.

## Quick check on draft 0.6 (2026-12-06)

Rebuilt what 0.6 changed: each gate in a nest rests on what is under it (no fixed swing), the fork-wide caster plate, the coin lock's new height, and "just" at 5 mm. Then re-ran `run.mjs` and `extra.mjs`. Spec commit `47c87ed`.

| Change | Landed? |
|---|---|
| In a row, a gate swings until it rests on the grip ahead, or the ad panel behind it | Yes. It always rests on the grip: 100.5° on the standard cart (compact 101.9°, large 100.8°, European 100.2°), 99° to 104.5° over 64 corners. The ad panel sits lower and never holds it. |
| At the front of a row, the gate lies back down on the next basket's side rims | Lies down at 85.7° (85.6° to 85.8° over the corners), but not on the next basket's rims (finding 1) |
| Rows of three, every pair tested with real triangles | Clear on all 4 variants with the rack on and off, and at all 64 corners (was failing on every variant) |
| Caster plate as wide as its fork | Yes: 43.7 mm plate, 43.7 mm fork (standard). Guess 13a is settled. |
| Ad panel 8 mm thick; the length comment says it passes the length | Yes: 8.0 thick, 1,016 mm overall against a length of 1,008. Guess 25 is settled. |
| Width comment names the bends | Yes: the bends (598), the handle (590.6) and the back forks (619.2) all pass 579 |
| Grip at least 5 mm clear of the hinge rod, edge to edge | 17.2 mm (17.4 to 20.8 mm on the other variants), at least 7.6 mm over 128 corners. The grip is 4.7 mm behind the rod, middle to middle. |
| Hinge rise to the rod's middle; the rod joins the uprights at their middles | Yes: 50.8 mm. Guess 32 is settled. |
| European: the coin lock's bottom 25 mm above the rod's middle | 25.0 mm; the lock is 27 mm tall and 40 mm deep. It clears its own swung gate by 12.5 mm (resting on the cart ahead) and 26.2 mm (front of a row), at least 6.6 mm over 128 corners. |
| A swiveling caster trails | Already so: it trails a quarter of its diameter, behind the stem |
| The triangle range's top is a ceiling | Nothing to change: the ladder already stops below it |

Summary: `shopping-cart: 8 models, range ends broken 0 of 14, triangles pass 8, 8 damaged, 12 pick builds (triangles pass 12), ranges broken 0 of 128, named parts pass 28 of 28, outline points pass 8 of 8, 30 points, 30 dragged, triangle steps pass 8 of 8, 910 to 1518 in 6 steps (4 in range), errors 0`. The ladder hasn't changed.

**New**
1. The front cart's gate is longer than the reach to the next basket's front. It ends 125 mm past it (114 to 175 mm on the other variants), so it lies on its own basket's side rims. They are level with the next basket's, so the angle is the same. But its basket is narrower there than the gate, so the gate's frame sticks out about 52 mm past each side (47 to 55 mm; `nested-back.png`). The spec could let it rest on whatever rims are under it, keep it inside the basket, or make it shorter.
2. To rest on top of the grip ahead, the middle gate must be lifted over it: swinging up from hanging, it would meet the grip's underside first. That's fine for a still pile.

**Guesses:** 13a, 25 and 32 are settled and dropped. 7 changes: "just" is the recipe's 5 mm, edge to edge (was 10), so the bumpers reach 5 mm past the front plates, and the rack's ends (22) and the leg holes (23a) are 5 mm off too. New 34: a gate resting on something sits 0.5 mm off it, so the triangle test can tell resting from crossing.
