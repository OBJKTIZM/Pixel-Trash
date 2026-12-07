# Probe: Oil drum, first round

- **Spec:** `library/docs/specs/oil-drum.md`, status "draft 0.3, 2026-12-07", format 7 (the first round was on draft 0.2; see "Quick check on draft 0.3" at the end).
- **Spec commit:** none yet, the spec is new and not committed. Repo at `499a09b`. The shared lists, builder notes, map and template were also read from the working tree, with changes not yet committed. The probe tools were committed (cdddf5f), with changes in the working tree: fixed picks, holes at their flats, slides, a ground pivot, plural names like "notches", and switches a variant drops.
- **Why:** the first probe of a new spec. It tests the spun profile's new top, `lid under a clamp ring` (proposed). It also tests 16 sides on a drum seen at 2 m (the spec's Open question), the shared lists' new Burned and Rusted through rows, and two switches. The spec has no picks.
- **Built:** 3 variants: 55 gallon, open head (sealed and opened) and 30 gallon, 4 models in all. All six damages on every variant, 18 damaged models. Each whole model at every step of its ladder. In `extra-shots.mjs`:
  - the drum at 12, 16, 20 and 24 sides (and 96 as a true circle), from the hero angle, from above and from low down, at 2 m and 1 m, with the top's roundness measured on screen;
  - both switches, missing bungs, and the switches where the spec says they can't come;
  - every damage on every variant at 2 m, and close-ups at 1 m;
  - the dents at 1 to 4 times the shared depth;
  - the open head at the ends of the object's ranges, measured back;
  - the seven drum colors.
  Probed 2026-12-07.
- **Evidence:** `results.json`, `extra.json` (roundness, the open head's range ends), `shots/`. To redo: `node field-guide/probes/tools/run.mjs oil-drum`, then `node field-guide/probes/oil-drum/extra-shots.mjs`.
- **Pages read** beyond the spec, shared lists, builder notes and map (parts 5 and 6): the [spun profile](../../../library/docs/recipes/spun-profile.md) recipe page (the spec's recipe line) and the [template](../../../library/docs/specs/template.md).

## Result

The drum reads as an oil drum at 2 m on every variant, and the open head reads as an open head. Every check passes. What doesn't work is seen by eye: corners at 16 sides, dents too shallow to see, and a side crush that looks designed.

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500) | pass | 512 (closed head and 30 gallon, plus 96 for the two bungs counted apart as closures); open head 528 sealed, 512 opened. Damaged 528 to 1,776 (top 3,000). |
| Texture (medium: 1024, one set) | pass | One 1024 texture, one material |
| Sizes within 1 mm | pass | Every size on every model, the open head's ring, lid and curl sizes included |
| Pivot at base center, front +Z | pass | Base at y = 0, centered on the axis. The open head's lever shifts the box 3.9 mm toward +Z, which a loose part may do (map part 3). |
| Readable at 2 m | pass | 535 px tall. Hoops, chimes, stencil and both bungs read. The open head's ring and lever read. |
| At 10 m | pass | 107 px: a blue cylinder with two hoops and the white stencil as a smudge |
| Damage keeps the texture layout | pass | All 18 damaged models use no new texel. Rusted through and Shot use 117 texels of the spot kept for broken edges. |
| Picks | none | The spec has no picks |
| Named parts | pass, 22 of 22 | Every mesh by the spec's words. The lever is part of `clamp ring`; the opened inside wall is `body` and its floor `bottom head`. |
| Outline points | pass, 4 of 4 | The 12 named rings on every model, all draggable |
| Triangle steps | pass, 4 of 4 | 3 steps on each model, all in range |
| Range ends | pass, 0 of 16 broken | And the open head at all 32 ends (both states): nothing breaks |
| Range corners | pass, 0 of 256 broken | |

Shots:
- from the runner: `hero-*` and `top-*` for every variant and state; `hero-55-gallon-<damage>` for all six damages; `sheet.png`, `sheet-damaged.png`, `ends.png`, `near.png`, `far-10m.png`, `texture.png`;
- from extra-shots: `sides-<variant>-hero-2m`, `-hero-1m`, `-above-2m`, `-low-2m`; `switches-2m`, `switches-1m`; `damage-<variant>-2m`; `damage-close-1m`; `dent-depths-2m`; `open-head-1m`; `tints-2m`.

## What the numbers mean

**Where the triangles go,** at 16 sides:
- the wall's three body pieces: 96;
- each hoop: 64;
- each chime: 128, made of four flat bands (the drop and recess walls included);
- each head: 16;
- each bung: 48, counted apart.

The open head swaps the top chime and head (144) for the ring (128), the lid (16) and the lever (16). Opened, it has the curl (96), the inside wall (32) and its floor (16).

**The ladder** (every variant the same, the open head sealed +16):

| Step | What | Triangles |
|---|---|---|
| −1 | 16 sides to 12, the medium class's lowest (rule 6); the bungs follow | 384 |
| **0** | as built: 16 sides (the spec's Open), the 12 named rings | **512** |
| +1 | each hoop gets a ring each side of its peak (rule 2) | 640 |

The ladder is short:
- **Rule 1:** has nothing to move. The bungs and lever are must-haves, and the stencil is already printed.
- **Rule 2:** drops no ring, since all twelve are named.
- **Rule 3:** has nothing. The bungs are closures, which take no steps of their own (guess 9).
- **Rule 4:** has nothing. The opened inside is already one band and a floor.
- **Rule 5:** has nothing to take apart, since nothing is a rounded edge.
- **Going up:** the drum is already at the class's top, 16.

### Do 16 sides read round? (the spec's Open)

The top's outline seen from straight above, measured on screen (`extra.json`): how far it swings in and out round the drum, in pixels. Lower is rounder. 96 sides stands in for a true circle; its swing is the method's noise.

| Sides | Triangles (drum + bungs) | 55 gal 2 m | 55 gal 1 m | Open head 2 m | 30 gal 2 m | 30 gal 1 m |
|---|---|---|---|---|---|---|
| 12 | 384 + 72 | 6.5 | 13.6 | 9.8 | 5.3 | 12.8 |
| 16 | 512 + 96 | 3.9 | 9.7 | 7.0 | 3.1 | 9.2 |
| 20 | 640 + 120 | 2.7 | 9.1 | 5.8 | 2.8 | 7.5 |
| 24 | 768 + 144 | 2.1 | 8.2 | 5.8 | 2.7 | 6.1 |
| 96 | 3,072 + 576 | 0.9 | 4.6 | 5.7 | 2.3 | 3.2 |

The open head's numbers include its lever poking out of the outline, so its noise floor is high.

By eye (`sides-*`):
- **16 sides at 2 m:** the top chime's rim shows its corners. Both hoops, seen at the hero tilt, show a kink at each side edge, which a plain can's wall wouldn't. The hoops make corners easier to see.
- **20 sides:** round at 2 m, with faint kinks on the hoops at 1 m.
- **24 sides:** round at 2 m, and nearly so at 1 m.
- **From low down** (`-low-2m`): the outline is straight sides at every count. Corners show only on the chimes' and hoops' edges.

**Answer:** 16 is enough to read as a drum, but not as round. **Recommend 20**, as a spec exception like the tire's: 640 triangles, 43% of the medium top, with the biggest gain per triangle. 24 (768) gives a small further gain, seen mostly at 1 m.

Either way, the bungs need a ruling. As closures they follow the drum's count, and two bungs come to 120 at 20 sides and 144 at 24, over a closure's 100. Kept as small round parts at 12 sides, they'd be 72 at any count.

## The new top: lid under a clamp ring

What the recipe and spec gave, and what was built (`open-head-1m.png`, `hero-open-head-*`):
- **Sealed:** the clamp ring takes the top chime's two rings, at the height less the ring height and at the height, standing 17 mm out from the body wall. That's 6 mm past the hoops, so the must-have reads. The lid sits inside it, 10 mm under the ring's top. The lever lies along the ring across the front.
- **Opened:** the ring and lid are off. The curl's two rings take their place, standing out as far as a chime with its top 6 mm under the height. Below it, an inside wall one sheet in drops to the bottom head as its floor, in the inside tint.
- **Flattened:** the open head takes the opened top, as the spec says.

**Enough to build from?** Yes for the outline and the states. Six guesses filled what the shape needed:
- the curl's height (guess 2);
- the ring's lip (guess 5);
- the lid between its edge and its middle (guess 6);
- the sheet's thickness (guess 4);
- the hidden body under the ring (guess 1);
- the lever (guess 7). The lever is part of a must-have and has no size at all.

One effect to know: opened, the drum's top is the curl, 6 mm under the height. So the outline loses 6 mm when the lid comes off. The probe measures the height opened as the curl's top plus 6.

## Range ends

None broken, on the 55 gallon at all 16 ends and the open head at all 32 (both states). At the low diameter end (470) the stencil's words are squeezed to fit their 100 degrees, but still read.

## Guesses

| # | Guess |
|---|---|
| 1 | Sealed, the body wall stops at the clamp ring's bottom. The part under the ring and the curl are hidden all round and left out (builder notes, hidden faces). |
| 2 | The curl's own height is a chime height (13 mm), since it "stands out as far as a chime" |
| 3 | The bottom chime's underside is a flat ring as wide as its stand-out, mirroring the top's. The recess walls belong to the chimes. |
| 4 | "One sheet in" is 1 mm (the recipe says under 1 mm) |
| 5 | The clamp ring is a channel: a flat step out at its bottom, its outside face, a flat top lip reaching in to the body wall, and a drop to the lid |
| 6 | The lid is built flat at its middle's height, inside the ring's lip. Its rise to the curl is hidden, and its two pressed rings are printed at 0.86 and 0.93 of its radius. |
| 7 | The lever is a flat bar 160 mm long, 20 mm tall and 8 mm thick, lying on the ring's two faces either side of the front corner, at the ring's middle height |
| 8 | Each hoop is its three named rings, smoothed over its peak, with a hard edge where it meets the body |
| 9 | The bungs are closures (a plug is a cap): counted apart, no steps of their own, following the drum's side count |
| 10 | A missing bung's printed hole is 0.75 of the plug across. The bung leaves a marker on the top head. |
| 11 | The bungs are bare gray steel; no tint zone covers them |
| 12 | A missing loose part is asked for as `switches: {"large bung": false}`. The build API has no other way. |
| 13 | The texture layout: the spots' sizes, gaps of 6 px or more, the broken-edge spot |
| 14 | What each color word looks like. One painted-steel material. Heads, chimes and hoops painted like the drum, on a clean base (no wear). The stencil's made-up words and their sizes. |
| 15 | Dented: two dents, each a fifth of the body's diameter across and a tenth of that deep, as cones with a sharp middle. One between the hoops right of the front, one low on the left. |
| 16 | Crushed from the side: squeezed to 50% across X, bulged 17.5% along Z, with a kink at the middle height. The chimes stay stiff. |
| 17 | Flattened: creases every eighth of the wall's height, bulging more on some sides than others. The top parts drop as one piece. |
| 18 | Rusted through: four ragged holes 56 to 76 mm across low on the body, and three runs along the bottom chime. A dark inside one sheet in shows through. |
| 19 | Shot: three bullets straight through toward the back between the hoops. Entry holes about 14 mm across, pressed in 5 mm. Exit holes about 45 mm, pushed out 8 mm in petals. |
| 20 | Burned: the top head's bulge is a dome on two extra rings, its middle at the chime's top. The bungs ride on it. An open head's lid doesn't bulge; the spec speaks only of a closed head. |
| step | At 12 sides a disc's UVs shrink inside the 16-sided one. A hoop's "rounded ridge" gets a ring each side of its peak going up. |
| camera | 60° field of view on 1920 by 1080 (builder notes) |

## What failed

No check failed. What doesn't read, by eye:
1. **Dented doesn't show.** At the shared depth (11.5 mm on a 573 mm drum), the dents can't be seen at 2 m or 1 m. At 2, 3 and 4 times that depth, only the lower dent starts to show (`dent-depths-2m.png`). Smooth shading on a big, plain painted face hides a shallow dish.
2. **Crushed from the side reads as an hourglass.** The shared numbers squeeze the whole height evenly, so the drum looks shaped rather than crushed. The kink at the middle helps a little.
3. **16 sides show corners** on the chimes and hoops at 2 m (above).
4. **The open head's lever** moves the bounding box 3.9 mm toward +Z. That is allowed for a loose part.

## What the spec could add

| # | Finding | Suggestion | Goes to |
|---|---|---|---|
| 1 | 16 sides show corners at 2 m, made worse by the hoops | A `sides: 20` exception (or 24, like the tire) | spec |
| 2 | Are the bungs closures? As closures they follow the side count, and at 20 or 24 sides they pass a closure's 100 | Say they are small round parts at 12 sides, not closures; or let a closure keep its own count | spec, builder notes |
| 3 | The lever, part of the open head's must-have, has no size | Give its length, height and how far it stands off the ring in its phrase | spec |
| 4 | The curl's height and the clamp ring's lip (how far it reaches in) aren't given | Add both to the curl's and ring's phrases | spec |
| 5 | The lid's middle sits 4 mm below the curl's top. How the lid gets there, and where its two rings are, isn't said. | Say the rings are printed (or in the normal map), and where | spec or recipe |
| 6 | Opened, the outline drops 6 mm | Say it's expected, or measure the opened height to the curl | spec |
| 7 | Dents at the shared depth don't read on a drum | Give the drum its own dent numbers (deeper, or a crease line), or print scuffs where a dent sits | spec or shared lists |
| 8 | Crushed from the side reads as a waist | Say where a drum is crushed: one side caved in at the middle, the hoops buckled | spec |
| 9 | "A fifth of the face across" has no meaning on a cylinder | Say what the face is for a round object | shared lists |
| 10 | Does an open head's lid bulge when burned? | One line in Goes together | spec |
| 11 | The bungs' color | A `bungs` tint zone, or say they take the drum's | spec |
| 12 | The 30 gallon's height share has no range, so its height can't be dragged | Give it its own range, if it should move | spec |
| 13 | Rusted through and Shot give no hole sizes or counts | Fine while the rows say *Guess*. A first number would settle the probe's guesses 18 and 19. | shared lists |
| 14 | The bottom chime's underside isn't described (the top's is) | "Its bottom a flat ring", as the top chime says | spec |

## Tool suggestions

- The build API has no way to say a loose part is missing. The probe used `switches: {name: false}`. A `missing: [...]` option, and the runner building each missing loose part, would test the printed holes.
- The runner's damaged models use only each variant's first state. A damage that takes another state's parts, like the flattened open head losing its lid, is checked only because the layout check unions the states.
- The runner's range ends use only the first variant. The open head's were checked in `extra-shots.mjs`.
- The probe tools were committed (cdddf5f), with changes in the working tree: fixed picks, holes at their flats, slides, a ground pivot, plural names like "notches", and switches a variant drops.

## Quick check on draft 0.3 (2026-12-07)

Checked what draft 0.3 changed: the `sides: 20` exception; the bungs as small round parts at 12 sides, no longer closures; dents at the shared lists' new depth; the one-sided crush; the clamp ring's curl and lip and the lever's size; no lid bulge on a burned open head; and the spun profile recipe's clamp ring defaults and "one sheet in" at 1 mm. Spec status "draft 0.3, 2026-12-07", spec not committed yet. Spec read at `1c97930`, repo now at `c66c9af`. The probe tools as committed (1c97930). Shared pages read from the working tree: builder notes, shared lists, the spun profile recipe.

`oil-drum: 4 models, range ends broken 0 of 16, triangles pass 4, 18 damaged, 0 pick builds (triangles pass 0), ranges broken 0 of 256, named parts pass 22 of 22, outline points pass 4 of 4, 12 points, 12 dragged, triangle steps pass 4 of 4, 420 to 872 in 5 steps (5 in range), errors 0`

| Fix | Holds? | Measured or seen |
|---|---|---|
| `sides: 20` | Yes | Built at 20. Drum 640 + bungs 72 = 712 (closed head and 30 gallon); open head 656 sealed, 640 opened. The top's outline from above at 2 m swings 2.65 px (16: 3.89, 24: 2.06, true circle: 0.91), the same as the first round. At 2 m from the hero angle the top chime and both hoops read round; a faint corner shows only on the near chime rim (`sides-55-gallon-hero-2m.png`, `hero-2m.png`). At 1 m faint kinks show on the hoops. |
| Ladder at 20 | Yes | Down: bungs 12 to 6 (rule 3), then 20 to 16, then 16 to 12 (rule 6). Up: hoops smoothed. 420, 548, 676, **712**, 872. Every step in range, sizes and parts kept, no new texels. |
| Bungs: small round parts at 12 sides, not closures | Partly | 12 sides as built and going up: 36 triangles each, counted in the drum's 712 (closure count now 0). But the builder notes' rule 3 drops small round parts to 6, so the first step down makes them 6-sided. At 2 m that still reads; at 1 m the large bung reads as a hex plug, not a round cap (`bungs-sides.png`). So they don't keep 12 at every step. |
| Dents: between the hoops, about three times deeper, darkened | Yes | 34 mm deep, 115 mm across (a fifth of the body's 573 mm). Both dents read at 2 m and 1 m by shape alone; the darkening makes them plainer (`dent-depths-2m.png`, `dents-crushed-2m.png`, `dents-crushed-1m.png`). The draft 0.2 depth (11 mm) still doesn't show. A dent on the stencil hides under the print, so the upper dent now sits 55° right of the front, just past it. |
| Crushed from the side: one side caved in, hoops kinked, far side and chimes round | Partly | Measured: across the deepest point 0.49 of the diameter (292.8 mm on 595); cave 279 mm deep; the other way 668 mm (1.17 of the body, 1.12 of the diameter); the far quarter moves at most 6.5 mm; the chimes don't move. From the hero angle it reads as one side pushed in with the hoops bent down across it: damage, not the first round's hourglass (`dents-crushed-2m.png`, `-1m.png`). But the cave is one smooth, even V, so at 2 m it still looks somewhat shaped. Facing the cave, the bulge the other way makes the drum look like a barrel with a fold. |
| Clamp ring sizes (curl height, ring lip) | Yes | The curl is a chime's 13 mm. The ring's lip reaches in to the body wall. All the ring's sizes measure exactly, sealed and opened. |
| Lever: flat bar bent to the face, 180 mm (150 to 220), about 25 tall, 10 off, middle on the front | Yes | 180.0 mm measured along the ring, 25 tall, 10 mm out, bent over the front corner: 16 triangles. At 220 it crosses a corner each side: 28 triangles, measures right. At 1 m it reads as a bar across the front at every length and side count (`lever-1m.png`). The bounding box moves 5.1 mm toward +Z (was 3.9), which a loose part may do. The open head's 36 range ends, the lever's included, break nothing; 640 to 668 triangles. |
| Burned open head: no lid bulge | Yes | Flat lid, its pressed rings and the lever still there; the closed head bulges and its bungs ride on it (`burned-1m.png`, `burned-2m.png`). 656 and 792 triangles. |
| Spun profile: the clamp ring's hidden parts | Yes | The recipe's default matches what was built: the wall stops at the ring's bottom, the curl is as tall as a chime, the lip reaches the wall, the lid shows only at its middle. |
| "One sheet in" is built 1 mm thick | Yes | The opened inside wall and the holes' inner band sit 1 mm in. |
| Lid's pressed rings in the normal map at 0.86 and 0.93 | Yes | Built as the drum's only normal map: two raised beads. They show at 1 m, faintly at 2 m: fainter than round 1's printed rings (`burned-1m.png`, `lever-1m.png`). |
| 30 gallon height range 1.5 to 1.6 | Yes | Both ends build and measure right (714 and 761.6 mm). The runner's range ends still test only the first variant, so the probe checks this in `extra-shots.mjs`. |

Shots: `hero-2m.png` (every variant at 2 m from the hero angle), `dents-crushed-2m.png` and `-1m.png`, `crushed-above-2m.png`, `dent-depths-2m.png` (the draft 0.2 depth, the new depth plain and darkened, a dent on the print), `lever-1m.png`, `burned-1m.png`, `burned-2m.png`, `bungs-sides.png`, and the runner's and first round's shots remade at 20 sides.

**Guesses.** Settled and dropped:
- 1: the wall under the ring is left out;
- 2: the curl's height;
- 4: a sheet is 1 mm;
- 5: the ring's channel and lip;
- 9: the bungs are small round parts at 12 sides, not closures;
- 11: the bungs are bare plated steel.

Narrowed:
- 3: only the recess walls belonging to the chimes is left; the bottom chime's flat underside is now in the spec.
- 6: the lid's own radius reaches the curl's outside; each pressed ring is a raised bead 10 mm wide and 1.5 mm high.
- 7: "standing 10 mm off" is the lever's outer face, 10 mm from the ring's face, solid back to the ring.
- 15: two dents, a fifth of the body's diameter across (not over the hoops); darkened up to 45% at the middle; the upper one placed past the stencil.
- 16: the cave faces 60° right of the front; pushed straight in, weighted cos² round the drum and as a V up it, with a hard crease at the middle height; the bulge only on the near half, fading out by 150°.
- 20: only the dome's shape is left.

New:
- 21: the drum steps down 4 sides at a time (20, 16, 12), as the car tire's ladder does.

**What still fails, by eye** (no check failed):
1. At the first step down the bungs go to 6 sides and read as hex plugs at 1 m: rule 3 of the builder notes against must-have 3 ("reads as a round cap").
2. The side crush reads as damage but still looks smooth and molded, and the bulge makes the cave side look like a barrel.
3. A dent on the stencil hides under the print.
4. The lid's pressed rings in the normal map are faint at 2 m.

**What the spec could add**

| # | Finding | Suggestion | Goes to |
|---|---|---|---|
| 1 | Rule 3 drops the bungs to 6 sides at the first step down; at 1 m the large one reads as a hex plug | Say a small round part set into a face keeps 12 (or stops at 8), or that a must-have round part doesn't drop below 12 | builder notes |
| 2 | The side crush reads as one smooth V | Give the cave two or three creases, or a darker crease line in the texture, as dents now get | spec or shared lists |
| 3 | The shared row's 15 to 20% bulge the other way makes the cave side look like a barrel, and pulls a little on the far side | Say whether the bulge applies to a drum, and whether it's measured against the body or the diameter | spec |
| 4 | A dent on the stencil is hidden by the print | Say dents go beside the print, or that the print is darkened with the dent | spec |
| 5 | The lid's radius isn't given, so "0.86 and 0.93 of its radius" needs a guess | Say the lid reaches the curl's outside (or give a size) | spec |
| 6 | "Standing 10 mm off" could mean the bar's thickness or a gap behind it | Say "its face 10 mm out from the ring's face" | spec |
| 7 | The 30 gallon's new height range isn't tested by the runner | (Tool) range ends for every variant with its own ranges | probe tools |

Tool suggestions: the summary line doesn't count damaged models that pass the 3,000 top (a first try here went to 3,996 without showing in the line). The range ends still use only the first variant.
