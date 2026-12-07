# Probe: Car tire, first round

- **Spec:** `library/docs/specs/car-tire.md`, status "draft 0.4, 2026-12-07", format 7 (the first round was on draft 0.2; see "Quick check on draft 0.3" and "Quick check on draft 0.4" at the end).
- **Spec commit:** none yet, the spec is new and not committed. Repo at `253aa54`. The shared lists, map and template it reads also have changes in the working tree that aren't committed; the probe built from them as they stand. The probe tools were committed (cdddf5f).
- **Why:** the first probe of a new spec. It builds the spun profile closed into a ring (`top: hole through the middle`, proposed), lying flat. It also tests five things new to the rules: variants with their own anchor and range, the `sides: 24` exception, tread in the normal map, molded lettering as relief, and the new Burned damage. The owner asked: are 24 sides needed?
- **Built:**
  - 5 variants, one state each (5 models), and the 3 tread picks;
  - torn and burned on all 5 variants;
  - each whole model at all 7 ladder steps;
  - in `extra-shots.mjs`: the tire at 12, 16, 20 and 24 sides (and 96, as a true circle), with the outline's roundness measured on screen at 2 m and 1 m, plus close shots of the picks, the whitewall, white lettering and the damages.
  - Probed 2026-12-07.
- **Evidence:** `results.json`, `extra.json`, `shots/`. To redo: `node field-guide/probes/tools/run.mjs car-tire`, then `node field-guide/probes/car-tire/extra-shots.mjs`.
- **Pages read** beyond the spec, shared lists, builder notes and map (parts 5 and 6): the [spun profile](../../../library/docs/recipes/spun-profile.md) recipe page (the spec's recipe line) and the [template](../../../library/docs/specs/template.md).

## Result

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500) | pass | 864 on every variant, at 24 sides. Torn 956, burned 912 (damaged top 3,000). |
| Texture (medium: 1024, one set) | pass | One 1024 color texture and a 1024 normal map made from one height map |
| Sizes within 1 mm | pass | Every size on every variant, at the corners. At the flats the outer and hole diameters are 3.5 to 7 mm under (finding 1). The tread depth is the normal map's groove depth, not in the mesh. |
| Pivot and orientation | pass | Base at y = 0 (the lower bulge), centered; the tread's front point on +Z |
| One material | pass | Rubber |
| Readable at 2 m | pass, with notes | 284 px tall. The ring, the hole and the tread band read; the tread pattern reads. The bulge reads only weakly (finding 8). |
| At 10 m | pass | 56 px: a black ring with a hole |
| Damage keeps the texture layout | pass, 10 of 10 | No new texel; torn and burned use the spot for broken edges |
| Picks | pass, 3 of 3 | All season, highway ribs, all terrain. No pick changes the mesh. |
| Named parts | pass, 18 of 18 | body, tread, beads, inner liner, and markers for the sidewall lettering (and the whitewall when on) |
| Outline points | pass, 5 of 5 | The spec's 12 rings, all draggable; 4 curve middles |
| Triangle steps | pass, 5 of 5 | 336 to 1,248 in 7 steps, all in range |
| Variants from sizes alone | pass | No variant known by its name |
| Range ends | pass, 0 of 10 broken | Passenger only (tool suggestion 2) |
| Range corners | pass, 0 of 32 broken | Object ranges only |

Shots:
- `hero-*` and `top-*` for every variant, and `hero-*-<tread>` for the picks;
- `hero-passenger-torn.png`, `hero-passenger-burned.png`;
- `sides-<variant>-hero-2m.png`, `-hero-1m.png`, `-above-2m.png`, `-low-2m.png` (12, 16, 20 and 24 sides side by side, at real pixel size);
- `treads-1m.png`, `treads-2m.png`, `whitewall-lettering-1m.png`, `whitewall-lettering-2m.png`, `damage-2m.png`, `variants-2m.png`;
- `sheet.png`, `sheet-damaged.png`, `ends.png`, `near.png`, `far-10m.png`, `texture.png`, and `curve-*` for each curve middle at its straight and round ends.

## What the numbers mean

**The ring.** The profile is one closed loop of the spec's 12 rings:
- the outside: down the bottom bead's face, out across the bottom, up the tread, in across the top, down the top bead's face;
- then the inner liner, one wall in, back to the start (guess 1).

The bulges are halfway from the hole to the tread (the recipe's Defaults). The tire is open between the two toes, so the liner shows through the hole.

**Where the triangles go:** 36 per side. The outside's 11 bands make 22, the inner liner's 7 bands make 14. So 864 at 24 sides; the spec estimated about 770.

**The ladder,** the same on every variant:

| Step | What | Triangles |
|---|---|---|
| −4 | 16 to 12 sides, the class's lowest (rule 6) | 336 |
| −3 | 20 to 16, the class's top (rule 6) | 448 |
| −2 | 24 to 20 sides (rule 6) | 560 |
| −1 | the inner liner from each toe straight to the tread's inside (rule 4) | 672 |
| **0** | as built: 24 sides, the spec's 12 rings | **864** |
| +1 | each shoulder gets a ring each side of its middle (rule 2) | 1,056 |
| +2 | each sidewall's curve the same (rule 2) | 1,248 |

All 12 outside rings are named in the spec, so rule 2 drops none on the way down. Rule 5 has no rounded edge to take apart, because the shoulders are named rings. Rule 1 has nothing to move: the tread and lettering are already in the normal map. Going up, the sides are already past the class's top, so only smoother curves are left.

### Are 24 sides needed?

The medium class gives 12 to 16 sides. 20 and 24 come only from the exception.

Each column below is how much the outline wobbles on screen, seen from straight above (the outline a tire standing on its tread shows): the spread of 720 edge readings, in pixels. A 96-sided "true circle" shows the measuring noise. "Corner" is how far each corner stands out, worked out from the geometry.

| Sides | Triangles | Corner, passenger | Passenger 2 m | Passenger 1 m | Light truck 2 m | Light truck 1 m |
|---|---|---|---|---|---|---|
| 12 | 432 | 10.8 mm | 1.57 | 3.26 | 2.08 | 4.22 |
| 16 | 576 | 6.1 mm, about 3 px at 2 m | 0.89 | 1.89 | 1.19 | 2.50 |
| 20 | 720 | 3.9 mm, about 1.9 px | 0.62 | 1.19 | 0.80 | 1.65 |
| 24 | 864 | 2.7 mm, about 1.3 px | 0.48 | 0.83 | 0.57 | 1.20 |
| 96 (true circle) | 3,456 | — | 0.37 | 0.18 | 0.30 | 0.26 |

By eye (`sides-*`):
- **At 2 m, 16 sides:** corners on the outline, and above all on the hole's rim, which is edged against the background. The sidewall shades in bands, and the grooves running round kink at each side edge.
- **20 sides:** nearly round at 2 m. At 1 m a few corners still show on the hole.
- **24 sides:** round at 2 m, with only faint corners at 1 m.

**Answer:** more than 16 sides earns its triangles. 20 gives the biggest gain per triangle. 24 costs 144 more (+20%) for a small further gain at 2 m, and a clear one at 1 m and on the light truck, whose corners are a third larger. 864 is 58% of the medium top, so 24 fits easily. **Keep 24; 20 is the fallback if the budget ever matters.**

## Range ends

Each ranged size at its low and high end on the passenger: no problems, no stops, 864 triangles each (`ends.png`). At the range corners, the sidewall height over the section width runs from 0.33 (hole 0.72, width 0.42) to 0.92 (hole 0.56, width 0.24). Both are believable: a low-profile tire and a space-saver shape.

## Guesses

| # | Guess |
|---|---|
| 1 | The inside joins the outside at the two toes, so the tire is open between them (a tire off its rim) |
| 2 | The shoulders' middle rings bow toward the outer diameter like a can's shoulder (halfway up, three quarters out). The Defaults' rule is written only for a sidewall. |
| 3 | The inner liner keeps the bulges and shoulders. Each inner shoulder sits where the outer one does, between its own inner bulge and tread edge. |
| 4 | Tread patterns. All season: 4 grooves round, 10 mm wide, blocks cut every pitch by 5 mm grooves. Highway ribs: 5 ribs and 4 zigzag grooves 7 mm wide. All terrain: 3 grooves 14 mm wide, 12 mm gaps, shoulder blocks over the outer 12% of the sidewall. |
| 5 | The lettering's tops face the tread, raised 1 mm. The brand reads "PROBE TIRE"; the size code is worked out from the sizes. |
| 6 | Torn: the quarter runs from the front toward +X. The strip is the tread depth thick. |
| 7 | The torn strip leaves along the tread's direction, curls a little outward, sinks to the ground and twists flat |
| 8 | Burned: three holes on the upper sidewall, each 30° round, from the sidewall's curve to the shoulder. The beads and tread keep their outline. Charred in the texture with gray ash. |
| 9 | Burned adds an inner ring under the sidewall's curve, to close the holes' edges |
| 10 | What "black" and "white" look like |
| 11 | One rubber material: the steel inside never shows whole |
| 12 | The texture spots' sizes, with gaps of 20 px or more |
| 13 | The sidewall's strip takes v by how far out a point is: 0 at the tread's edge, 1 at the hole |
| 14 | The size code is rounded to 5 mm and 5 percent |
| step | 4 sides a step going down. Rings added by a smoother curve are kept inside the outline. |
| camera | 60° field of view on 1920 by 1080, as every probe |

## What failed

Nothing failed. Two things read weakly:
- the sidewalls' bulge at 2 m (finding 8);
- all terrain, which reads as thin stripes rather than big blocks (finding 2).

## What the spec could add

| # | What the probe met | Suggestion | Goes to |
|---|---|---|---|
| 1 | The hole diameter is measured at the corners, so its flats are 3.5 mm smaller at 24 sides (7.8 at 16). A rim of the code's size wouldn't fit through. | Measure a hole at its flats | builder notes |
| 2 | "Blocks repeat about every 30 mm" makes all terrain read as stripes, not big blocks with wide gaps | Give each tread pick its own pitch, perhaps 45 to 60 mm for all terrain | spec |
| 3 | With the letters' tops toward the tread, the front brand reads upside down from the hero angle. White lettering makes it obvious. | Say which way the letters face, or center the brand at the back | spec |
| 4 | The whitewall is "on one side only", but the lower sidewall shares the upper's spot, so it gets the white band and lettering too | Give the lower sidewall its own spot, or accept both sides | spec |
| 5 | Burned: the shared row says rubber burns away, but thick parts keep their outline. The spec's References want a burned tire's wires. | Say how much of a tire burns: holes in the sidewall, or all the rubber gone leaving bead wires and the belt | spec, shared lists |
| 6 | The torn strip's thickness isn't given | Give it, or say "the tread depth" | spec |
| 7 | Every variant and every range check gives 864 triangles, not the spec's estimated 770. The difference is the inner liner. | Update the estimate | spec |
| 8 | Must-have 3: the bulge stands only 24 mm above the tread's edges on the passenger, and reads weakly at 2 m | Accept it, or let the bulge sit lower on the sidewall | spec |
| 9 | Which inner rings the liner keeps, and where it meets the outside, took guesses 1 and 3 | Say so in the tire section's Defaults | recipe |
| 10 | Deflated: correctly left out, since a loose tire holds no air | Nothing | — |

## Tool suggestions

The probe tools were committed (cdddf5f).

1. `smoother` overshoots the wider end by about 3% of the curve's span when the middle sits 0.75 out, as the Defaults put it. This build keeps the added rings inside the outline. The can's and bottle's up steps may overshoot the same way.
2. `ends()` and the range corners test only the object's ranges. The SUV's and light truck's own anchor and range aren't tested at their ends.
3. `resolve` lists the object's switches as on, but the template says a switch starts off. The build turns the whitewall on only when it is asked for.
4. `probe.js` doesn't export its camera, and `show()` takes no distance, so `extra-shots.mjs` draws its own views and finds the outline from the picture.
5. No check looks at a normal map. This build makes its own from a height map.

## Quick check on draft 0.3 (2026-12-07)

Rebuilt on draft 0.3 (spec not committed yet), repo at `499a09b`, with the probe tools as they stand in the working tree (fixed picks, holes at their flats, slides; not committed). Changed only what the draft changed: the tread pitches, where the lettering sits, the lower sidewall's strip, burned, the hole at its flats and the torn strip's thickness. Then every view and the extra shots.

`car-tire: 5 models, range ends broken 0 of 10, triangles pass 5, 10 damaged, 3 pick builds (triangles pass 3), ranges broken 0 of 32, named parts pass 18 of 18, outline points pass 5 of 5, 12 points, 12 dragged, triangle steps pass 5 of 5, 336 to 1248 in 7 steps (7 in range), errors 0`

| Fix | Holds? | Measured or seen |
|---|---|---|
| Each tread pick has its own pitch: all terrain 45 to 60 mm | Yes | Built at 52.5 mm, the middle of the range. On the light truck that is 50 blocks round, 52.3 mm each. At 2 m all terrain now reads as rows of big blocks, not stripes (`treads-2m.png`). It looks like a coarser all season more than a chunky off-road tread, but it reads as blocks. |
| Lettering tops toward the tread, the brand at the back | Partly | From the hero angle the brand now reads upright and the right way round, across the hole (`lettering-hero*.png`). But the letters run from 0.3 to 0.7 of the way out, past the bulge. On the back sidewall their tops curve away and are cut by the tire's top edge, at 2 m and at 1.2 m. The size code sits at +X and reads sideways, as placed. |
| Both sidewalls share one spot, the lower strip running the other way | Yes | Seen from below and behind, the lower brand reads upright and isn't mirrored (`sidewalls-below.png`). Whitewall and lettering show on both sides. One effect: the lower size code lands a quarter turn the other way, at −X, because the strip is mirrored. |
| Whitewall and lettering together | Weak | The lettering band (0.3 to 0.7) overlaps the whitewall (0.4 to 0.8). White letters vanish into the band, and black letters lose their parts below 0.4 (`lettering-hero.png`, `sidewalls-below.png`). |
| Burned: bead wires and belt mesh | Yes | All the rubber is gone (`burned-1m.png`, `burned-above-2m.png`, `damage-2m.png`). Two bead wires, each 8 mm with 6 sides, lie one over the other with their inner faces at the hole diameter. The belt is a see-through mesh band 0.9 tread widths high, a little out of round, torn through in three places. Five charred lumps sit on the wires. 686 triangles: the wires take 576. It reads at 2 m as wire remains. The shared lists' new Burned row agrees with the spec. |
| The hole measured at its flats | Yes | `measure` returns the hole with `at: "flats"`. Every variant at 12, 16, 20 and 24 sides measures its exact size at the flats (406.40 on the passenger). The corners stand 3.5 mm over at 24 sides and 14.3 mm over at 12. Every triangle step keeps its sizes, and the range ends and corners break nothing. |
| The spun profile recipe's inner liner text | Yes | It settles guesses 1 (the liner joins the outside at the two toes, open between them) and 3 (the liner keeps the bulges and shoulders, each inner shoulder where the outer one is). Nothing changed in the build. |
| Triangle estimate: "24 costs 864" | Yes | 864 on every variant, every pick and every range end. Torn is 956 and burned 686; the spec gives no estimate for those. |
| Torn strip about one and a half tread depths thick (new in the draft) | Built | 13.5 mm on the passenger, 18 on the light truck, still inside the 20 mm wall under the tread |

**Guesses settled:**
- 1 and 3: by the recipe's inner liner default.
- 6: the strip's direction and thickness are now in the spec.
- 8 and 9: the old burned holes and the inner ring for their edges are gone.
- 4, in part: all terrain's pitch, and its shoulder blocks on the outer eighth of the sidewall.
- 5, in part: which way the letters' tops face. The brand still reads the made-up "PROBE TIRE".
- 11 still holds for the whole tire. Burned adds a second material, "steel mesh", for the belt, as the see-through rule allows.

**New guesses:**
- 15: highway ribs' zigzag keeps a 30 mm pitch, which the spec doesn't give. All terrain is built at the middle of 45 to 60.
- 16: each bead wire's inner face sits at the hole diameter, the two stacked straight, on the tire's 24 sides.
- 17: "a little out of round" is up to about 3% off the outer radius, kept inside the outer diameter. Three tears, each about 25 mm across. The mesh is two layers of 2 px wires crossing at 25° to the band, frayed along both edges.
- 18: five lumps, squashed six-sided double cones 24 to 40 mm across.
- 19: the burned steel's colors.

**What still fails:** nothing fails. Two things read weakly:
- the brand's tops, cut by the back of the tire from the hero angle;
- lettering over a whitewall.

**What the spec could add:**

| # | What the probe met | Suggestion | Goes to |
|---|---|---|---|
| 1 | Seen from the hero angle, the brand's tops curve past the bulge and get cut off | Narrow the lettering to the inner part of the sidewall, perhaps 0.25 to 0.55 | spec |
| 2 | The lettering (0.3 to 0.7) and whitewall (0.4 to 0.8) overlap, so white letters vanish and black ones lose their feet | Keep them apart, or say letters on a whitewall are black | spec |
| 3 | Torn "starts at the front" but "hangs by its back end": which end stays on the tire? | Say which end stays attached. The probe keeps it fixed at the front (guess 7). | spec |
| 4 | Highway ribs have no pitch | Give one, perhaps 30 mm | spec |
| 5 | The mirrored lower strip puts the lower size code at −X | Accept it, or say so | spec |
| 6 | Burned's bead wires and lumps sit on the material named "rubber" | Say a burned tire's main material is the steel's, or accept it | spec |

## Quick check on draft 0.4 (2026-12-07)

Rebuilt on draft 0.4 (spec not committed yet), repo at `1c97930`, with the probe tools as committed (1c97930). Changed only what the draft changed: where the lettering and the whitewall sit, and burned's material. Then the lettering from the hero angle at 2 m and 1 m, the bias ply with whitewall and white lettering, and both sidewalls.

`car-tire: 5 models, range ends broken 0 of 10, triangles pass 5, 10 damaged, 3 pick builds (triangles pass 3), ranges broken 0 of 32, named parts pass 18 of 18, outline points pass 5 of 5, 12 points, 12 dragged, triangle steps pass 5 of 5, 336 to 1248 in 7 steps (7 in range), errors 0`

| Fix | Holds? | Measured or seen |
|---|---|---|
| Lettering from 0.25 to 0.55 of the sidewall | Yes | From the hero angle the brand at the back reads whole and upright at 2 m and at 1 m. Its tops are no longer cut (`lettering-hero.png`, `lettering-hero-1m.png`). The upper sidewall is highest at the bulge, 0.5 out, then slopes down 10 to 14° toward the shoulder (`extra.json`, `upperSidewall`). That is under the hero angle's 30°, so the letters' tops past the bulge stay in sight. At 1 m on the passenger they sit just inside the tire's back edge. |
| Whitewall from 0.6 to 0.9, clear of the lettering | Yes | White letters now sit on black between the hole and the white band, and never on white. On the bias ply the gap between the band and the letters is 0.05 of the sidewall, about 8 mm. At the back, from the hero angle, it shrinks to about 1 px at 2 m, but the letters stay whole and readable. The bias ply with whitewall and white lettering reads as both at 2 m and 1 m. Black letters show only faintly, as relief (`lettering-hero-black-1m.png`). The whitewall now reads strongly at the front, as a wide white ring next to the tread. |
| Builder notes: shared mirrored spots (the lower sidewall) | Yes | Unchanged from draft 0.3. Seen from below and behind, the lower brand reads upright and not mirrored (`sidewalls-below.png`). The lower size code lands at −X, as the notes now say off-center print does. The spec accepts it. |
| Builder notes: broken ends on the spot for broken edges (torn) | Yes | Already built so. The strip's free end, its torn underside and edges, the casing under it, and the torn end wall at +X all take the spot for broken edges: 276 texels there, no new texel (`hero-passenger-torn.png`). |
| Torn: which end stays on | Yes | The spec now says it stays on at its front end and peels from its +X end. That is how the probe built it. |
| Highway ribs' pitch | Yes | About 30 mm in the spec. The probe already used 30. |
| The lower size code at −X | Yes | Accepted in the spec. Nothing to change. |
| Burned's remains take the steel's material | Yes | The burned build's materials are now "steel" (the bead wires and the charred lumps) and "steel mesh" (the belt). The look is unchanged by eye (`damage-2m.png`, `burned-1m.png`). |

**Guesses settled:**
- 7: which end of the torn strip stays on, and how its free end lies, are now in the spec.
- 15: highway ribs' pitch, about 30 mm.
- 11 now covers only the whole tire: burned's remains take the steel's material by the spec.

**New guesses:** none. The steel's sheen when burned (a little metallic, mostly rough) falls under guess 19, the burned steel's colors.

**What still fails:** nothing. One thing reads weakly: at the back, from the hero angle at 2 m, the gap between white letters and the whitewall is about 1 px.

**What the spec could add:**

| # | What the probe met | Suggestion | Goes to |
|---|---|---|---|
| 1 | The draft puts the white band near the tread and the lettering near the hole. From general knowledge, not the probe's pages (so only a prompt to check): on most real whitewalls the white band sits nearer the rim, and raised letters nearer the tread. The probe didn't read the reference page, so this needs a look at photos. | Check the two bands against a photo. If they are swapped, a white band near the hole keeps the letters on black only if the letters stay where the hero angle can see them. | spec (reference) |
| 2 | The lettering runs to 0.55, just past the bulge at 0.5. The Shape prose says it "stays inside the bulge". It reads fine from the hero angle, because the far slope is only 10 to 14°. | Say 0.25 to 0.5, or keep 0.55 and drop "inside the bulge" | spec |

**Tool suggestion:** the damaged models' results don't record their material names, so `extra-shots.mjs` checks burned's materials itself.
