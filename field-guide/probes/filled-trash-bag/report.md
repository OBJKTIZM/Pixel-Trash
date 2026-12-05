# Probe: Filled trash bag

- **Spec:** `library/docs/specs/filled-trash-bag.md`, status "draft 0.2, 2026-12-04"
- **Spec commit:** `55b9e32`, repo at `164d0af`. The spec, shared lists, map and template had no unsaved changes. The shared probe tools had unsaved changes from another session.
- **Built:** 3 variants × tied and open (6 models), plus torn, flattened and melted on all 3 tied bags (9 models). On the kitchen bag, also every lump, the corner switch and every closure. Probed 2026-12-04.
- **Evidence:** `results.json` and `picks.json` (the measurements), `shots/`. To redo: `node field-guide/probes/tools/run.mjs filled-trash-bag`, then `node field-guide/probes/filled-trash-bag/picks.mjs`.
- **One break in the rules:** the probe rules leave recipe pages out, but this session opened the [soft lump](../../../library/docs/recipes/soft-lump.md) page while setting up, before writing the build. The build wasn't meant to use it, yet several guesses landed close to its numbers (widest point, pinch, two knot flaps, slump, overstuff). Don't count those matches as a second opinion. The page is also useful here: the guess table says which gaps it already answers.

## Result

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500) | pass | 442 tied, 448 open. Drawstring bow 656, twist tie 528. Damaged 442 to 444. |
| Texture (medium: 1024, one set) | pass | 1024: one color picture and one normal map (a second picture that fakes small bumps) |
| Sizes within 1 mm | pass for the first lump; can't tell for the rest | Filled height, width, depth and neck come out exact on all 6 models. Flat width and length are the empty bag, so a full one can't be measured against them. No other lump has sizes. The corner switch widens the bag from 457.5 to 502.7 mm. |
| Pivot at base center, front +Z | pass | Base at y = 0, centered to 0 mm. The wider side faces front. |
| One material | pass | 1 on every model |
| Readable at 2 m, tied | pass | 312 px tall on a 1920 × 1080 frame. The lump, the gathered neck, the knot and the folds read. |
| Readable at 2 m, open | **fail** | The printed mouth shows only 29 px. The open bag looks like a tied one with a frill on top. |
| At 10 m | pass | 62 px: a dark teardrop with two points on top |
| Damage keeps the texture layout | pass for flattened and melted; **torn fails the check** | Torn uses one extra patch of the texture (496 squares of a 128 × 128 grid): the spot for broken edges that the map asks every layout to keep. The check has no way to know about it. |
| Variants from sizes alone | pass, with a catch | No variant is named in the code, but only because black film and knotted flaps are allowed on all three. Large and contractor bags differ only in height. |
| Range corners | **fail 1 of 4** | A bag 965 mm wide and 430 mm long can't be built: it needs at least 564 mm of film from the bottom's middle to the top of the neck |

Shots: `sheet.png` (all variants, tied and open), `sheet-damaged.png` (torn), `damage-all.png`, `picks-lumps.png`, `picks-closures.png`, `near.png`, `near-open.png`, `near-open-shallow.png`, `near-drawstring.png`, `near-twist-tie.png`, `close-drawstring.png`, `far-10m.png`, `far-drawstring-white.png`, `hero-*`, `top-*`, `texture.png`, `texture-normal.png`.

## The spec's own question: does the open bag's printed mouth read from above?

**Not at the hero angle. It does from higher up.** It was measured by counting how many pixels of the mouth's floor the camera sees, and how bright they are (0 is black, 255 is white).

| View of the open kitchen bag | Mouth floor seen | Brightness: printed dark, not printed, film around |
|---|---|---|
| Black film, 2 m, hero angle (tilt 30) | 29 px | 52, 72, 74 |
| Black film, 2 m, tilt 60 | 1,232 px | 47, 66, 82 |
| Black film, 10 m, hero angle | 0 px | none |
| Black film, 2 m, hero angle, shallow mouth | 475 px | 61, 79, 75 |
| Off-white film, 2 m, hero angle | 29 px | 52, 224, 205 |

- The front edge of the mouth hides its floor. In the main build the floor sits a bit over half the neck's length below the rim. Raising it to about a quarter down showed 16 times as much of it.
- On black film the print adds little: the inside of a black bag is already dark. On light film the print is what makes the mouth.
- These numbers depend on guess 15, since the spec doesn't say what an open neck looks like.

## What the numbers mean

**Girth.** The spec says a full bag's girth is about twice its flat width. The model, built to the filled width and depth, measures 1,202 mm round against 1,220 for the kitchen bag, and 1,651 against 1,676 for the other two. The claim holds.

**Triangles.** A standard tied bag is 442: 336 in the lump and bottom, 64 in the neck, 36 in the knot and 6 in its two flaps. That's comfortably inside the medium budget, with room for more rings if a bag looks too faceted close up.

**Lumps.** Only the first lump has sizes. The sizes the others came out at are this probe's choices, not the spec's.

| Lump (kitchen bag) | Body height × width × depth, mm | Neck, mm |
|---|---|---|
| Full and round | 412 × 458 × 305 | 103 |
| Press out | 412 × 458 × 305 | 103 |
| Press out with a corner | 412 × 503 × 305 | 103 |
| Slump | 249 × 503 × 336 | 97, tipped sideways |
| Overstuff | 445 × 494 × 329 | 51 |

## Guesses

Each guess is the smallest one that let the build go on. The code marks each one (`// guess 3`). The last column says whether the soft lump recipe page already answers it.

| # | What the spec didn't say | The guess | Recipe page |
|---|---|---|---|
| 1 | How many sides | 16 of the class's 12 to 16, all the way up | Yes, but gives the neck 6 |
| 2 | Whether the fixed detail "knot" is on bags closed another way, or open | The closure pick says what closes the neck. An open bag has no knot. | Partly |
| 3 | The shape of the first lump | A teardrop, widest a quarter of the way up, resting on a flat base 72% as wide, narrowing to 24% at the top | Yes |
| 4 | How narrow the neck pinches | A tenth of the filled width (46 mm on the kitchen bag) | Yes |
| 5 | The neck's shape | A short cone with 8 gathers, pinched 0.4 of the way up | Yes |
| 6 | Where the body ends and the neck begins, and what the neck's length covers | The neck starts where the lump is 24% as wide, and includes the knot and its flaps | Partly |
| 7 | What "press out" looks like | Three bulges and two flat spots, up to 17% out and 15% in, scaled back to the first lump's sizes, with creases round them | Yes |
| 8 | What "slump" looks like and measures | 0.65 of the height, 1.1 of width and depth, the top half leaning right, the neck tipped 60 degrees | Yes |
| 9 | What "overstuff" looks like and measures | 1.08 of all three sizes, rounder, neck half as long, fewer folds, shinier | Yes |
| 10 | Where the corner presses out, and how far | One point on the right side, where it shows in the outline, an eighth of the filled width | Partly |
| 11 | The knot | A six-sided blob a bit wider than the pinch, with two pointed flaps up to the neck's top | Partly |
| 12 | The drawstring bow and the twist tie | Both leave a frill of loose film. The bow is a 14 mm band, two loops and two tails in a 12 mm strap. The twist tie is thinner than 6 mm, so it is printed: a pale band about 8 mm wide. | Partly |
| 13 | Which colors the tints take | Black film on all three, a red drawstring | No |
| 14 | Which closure a bag gets by default | Knotted flaps | No |
| 15 | What the open neck looks like | It stands the full neck length and flares to a ragged mouth 46% as wide as the bag, with a dark floor a bit over halfway down | Yes, differently: folded down, with a shallow dip |
| 16 | The texture layout | The bag's film wraps the top two thirds, front in the middle. Neck, bottom, mouth, knot, drawstring and broken edge share the rest, with gaps. | Yes, differently: front and back halves side by side |
| 17 | How shiny the film is | One shine for all, shinier when overstuffed | No |
| 18 | Where folds and creases run, and how deep | Long folds down from the neck, short creases on the sides, wrinkles above the ground, all in the normal map, depth judged by eye | Yes, except depth |
| 19 | Where the pivot goes on a lopsided bag | The center of the whole box, neck included | No |
| 20 | What "torn" looks like | One ragged split on the front right, a flap peeled out, a dark inside behind. Nothing spills. | Partly |
| 21 | How far "flattened" goes | To about a fifth of the height, 1.3 times as wide, the neck lying out to one side | No |
| 22 | How far "melted" goes | To under half the height, the base spreading into an uneven skirt, the neck shrunk and tipped. No holes. | Partly |
| 23 | Whether the corner switch starts on, and with which lumps (added when the library browser began sending switches) | On, like every listed switch, but it shows only with press out, as "Corner pressing out goes with press out" reads. The first run had it off. The default bag is unchanged. | Partly |

## What failed

1. **The open bag doesn't read.** At the hero angle the mouth is hidden (see above), and the neck looks much like a drawstring or twist tie frill. Compare `near-open.png` with `near-twist-tie.png`.
2. **The block contradicts itself on the knot.** `fixed details` puts a knot on every bag. The closure pick offers a drawstring bow or a twist tie instead, and the prose says an open bag takes no closure. A builder reading only the block would knot an open bag.
3. **The open state is never described.** The only hint is the "printed mouth" in the Open list, which a builder doesn't read.
4. **Rules that decide what a bag gets are only in the prose.** Under Goes together: which variants take a drawstring, which colors each variant comes in, that the corner goes with press out, that open takes no closure. The block would allow a drawstring on a contractor bag. The block names the tint zones but no colors.
5. **Only one lump has sizes.** The other three are one phrase each, so two builders would make quite different bags. The corner also pushes past the filled width, and nothing says whether it may.
6. **One range corner is impossible.** The ranges let the bag be far wider than it is long. By the spec's own account of the length (rounding under the bottom, body, neck), that can't be built whenever the flat width is over the flat length.
7. **Contents barely press through.** The first lump is "smooth", but the third must-have asks for the shapes of what's inside. The default bag shows folds and no shapes. Press out reads as lumpy at best, not as boxes and bottles (`picks-lumps.png`).
8. **Flattened and melted barely read as bags.** Both become dark puddles. Flattened is told apart only by the neck lying out to one side (`damage-all.png`). Torn reads well, though it looks more cut than torn.
9. **Torn fails the layout check** because of the broken-edge spot (see the tools section).

What worked: the tied bag reads at once at 2 m and 10 m. The red bow on black is the clearest detail of all. Folds in the normal map read on black film; on off-white film they are faint, partly because of the probe's flat lighting. The two knot flaps look more like spikes than film, which is the probe's own weakness.

Not tested: looks, other dark and light film colors, the picks and switch on the large and contractor bags, and combinations of damage with the other lumps.

## What the spec could add

Each says where it belongs, using the map's "How we keep it clean" table. These are suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Describe the open state in the block: a neck folded down round a wide, shallow mouth, so its floor shows at tilt 30. Then update the Open line with this probe's answer. | The spec |
| 2 | Drop the fixed detail `knot`, or reword it so the closure pick alone decides what closes the neck, and open bags have none | The spec |
| 3 | Put the Goes together rules in the block. A variant can fix a pick to one choice today; contractor bags need to narrow it to two. Colors need a place too, per tint and per variant. | The template, then the spec |
| 4 | Keep flat width at or under flat length at every corner, for example by writing the width's top as the length | The spec |
| 5 | Say where the neck starts and what its length includes (knot, flaps, bow) | The soft lump recipe (map part 5) |
| 6 | Say where the corner presses out, how far, and that it may pass the filled width | The spec, or the recipe |
| 7 | Settle "smooth" against the third must-have: either the first lump shows a few soft shapes, or the must-have belongs to press out | The spec |
| 8 | One line each on how far flattened and melted go, and what keeps them readable as a bag: the knot lying out, holes with beaded edges | Shared lists, damage shapes |
| 9 | Decide whether probes read recipe pages. This spec leans on its recipe ("holds what every bag shares"), and the recipe answers many of the guesses above, so a probe that skips it tests only half of the generator. | The probe rules (`field-guide/probes/README.md`) |
| 10 | If probes do read recipes, a second probe should test the recipe's open neck and layout, which differ from what this one guessed | The probes |

The first two matter most: they fix the one readability failure and the one contradiction.

## For the probe tools

Nothing in `tools/` was changed.

1. `read-spec.mjs` looks for "twice the triangles", but the shared lists now say "twice the top of their class's triangle range". So `damageFactor` is 1, and damaged models are held to 1,500 triangles here instead of 3,000. No result changes for this object.
2. The layout check needs a way for `build` to declare its broken-edge spot, so using it isn't a failure.
3. The sheet puts rows a fixed 0.16 m apart. Bags are 0.3 to 0.4 m deep, so in `sheet.png` the open bags hide behind the tied ones. The spacing could follow the deepest model.
4. The runner can't ask for a pick or a switch, so this folder has its own `picks.mjs`. For irregular objects, which vary mostly by picks, the shared runner could take a list of extra versions to draw.
5. `texture.png` saves only the color picture. A normal map, when a build makes one, isn't saved.
