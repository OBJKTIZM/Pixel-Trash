# Probe: Oil drum, first round

- **Spec:** `library/docs/specs/oil-drum.md`, status "draft 0.2, 2026-12-07", format 7.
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
