# Probe: Range

- **Spec:** `library/docs/specs/range.md`, status "draft 0.2, 2026-12-04"
- **Spec commit:** `55b9e32`, repo at `164d0af`. The spec, shared lists, map and template had no unsaved changes. The probe tools did have unsaved changes.
- **Built:** 5 variants × closed and oven door open (10 models), plus "crushed from the side" and "shattered" on all 5. Probed 2026-12-04.
- **Evidence:** `results.json` (every measurement), `shots/`. To redo: `node field-guide/probes/tools/run.mjs range`, then `node field-guide/probes/range/views.mjs` for the extra shots and per-variant numbers. To look by hand: `http://localhost:4173/probes/tools/probe.html?object=range` with the Field Guide's server running.
- **One thing to know:** while reading around I also opened the panel box recipe page. A probe may not use it, and no number in `build.js` is taken from it. See [The recipe page](#the-recipe-page).

## Result

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500) | pass | 720 to 1,192. Damaged 726 to 1,744, under the 3,000 allowed. `results.json` allows damaged models only 1,500, which is a tool fault (suggestion 14). |
| Texture (medium: 1024, one set) | pass | 1024, one texture set |
| Sizes within 1 mm | pass, but two lean on guesses | Width, height, depth, cooktop height, edge round, oven door, drawer, oven window and leg height all match. Depth passes because I counted the handle in it (guess 5). The European height passes because the burners are sunk into the top (guess 17). |
| Pivot at base center, front +Z | pass closed, fail open | Closed: base at y = 0, centered. With the oven door down the center moves 188 to 209 mm forward. Nothing says whether an open door counts. |
| One material | pass | 3 on most models: steel, glass and see-through (grates and racks). 2 on the early range, which has no glass. The shared lists allow both extras. |
| Readable at 2 m | pass | 710 px tall. All three must-haves read, and the early range on legs reads as its own shape (`at-2m.png`). The pale handle is faint on white enamel. |
| At 10 m | pass | 142 px: a white box, a dark window, four dark burners and knob dots. The handle is gone. |
| Damage keeps the texture layout | pass | All 10 damaged models use no texels the whole model doesn't |
| Variants from sizes alone | fail for 2 of 5 | Apartment 20 inch and wide 40 inch need facts that are only in the prose |
| Range corners | fail: 24 of 32 | 8 have a cooktop higher than the whole range. The other 16 depend on my guessed clock and backguard sizes. |

Shots: `sheet-spaced.png` (all variants, closed and open), `at-2m.png`, `picks-cooktop.png` (gas, coil, glass top), `damage-crushed.png`, `damage-shattered.png`, `far-10m.png`, `hero-*` and `top-*`, `texture.png`. The runner's own `sheet.png`, `sheet-damaged.png` and `near.png` don't work for an object this big (suggestions 15 and 16).

## What the numbers mean

**Triangles are not the problem for a range.** A whole range uses about half to four fifths of its budget. The top takes the most: a round well and a ring per burner. A glass top drops the model to 330 to 568 triangles, coils sit at 808 to 1,286.

**Damage is where the cost is.** A flat panel can't bend until it is cut into smaller pieces. How small decides everything: cutting to 26 cm pieces put the crushed early range at 3,038, over the limit; 30 cm pieces put it at 882.

**Range corners.** A generator picks sizes anywhere inside the ranges, so every corner should build. Height may be as low as 900 while the cooktop may be as high as 940, which leaves less than no room for the backguard. The template says ranges must fit together at every corner. The other failures are softer: a 70 mm backguard (height 900, cooktop 830) is too low for the 90 mm clock I guessed, and a 50 mm edge round can't go round a backguard I guessed at 60 mm thick.

**Burner sizes** came out inside the shared 120 to 230 mm on all five variants: 230, 201, 230 (six burners), 188 and 181.

## Guesses

Each guess is the smallest one that let the build go on. The code marks them (`// guess 3`).

| # | What the spec didn't say | The guess |
|---|---|---|
| 1 | Which choice of a pick a variant gets when it fixes none | The first one listed: gas burners, four of them, knobs and a tall backguard, enameled |
| 2 | The apartment's backguard and knobs, and the wide 40 inch's burner count. Only the prose says. | Apartment: low backguard, knobs along the front. Wide 40: six burners, no griddle. Both go by variant name. |
| 3 | The gap round doors and drawers, and how the seam shows | 6 mm, with dark print on the face behind. The door edges are dark too, or the print is hidden behind the door below. |
| 4 | Door and drawer thickness | 30 mm, laid on the front of the body |
| 5 | The handle, and whether depth takes it in | A 6-sided bar 25 mm thick, 80% of the door's width, 30 mm off the door, 45 mm below its top, on two square posts. Depth includes it. Only oven doors get one: the drawer and broiler door have none. |
| 6 | Whether the early range has an oven window. The block leaves the switch on. | No window when the era ends before 1950, from the prose's "early and cheap ones don't" |
| 7 | The window's height | 45% of the door's height, one window on each oven door |
| 8 | Which edges the edge round rounds, and how finely | Top and upright edges, three steps to a quarter circle. Bottom edges, doors and the inner sides of the early range's boxes stay sharp. |
| 9 | How many knobs, their size and shape | One per burner, 45 mm across, 30 mm out, 8 sides. None for the oven. |
| 10 | The backguard's thickness | 60 mm, the full width, flush with the back |
| 11 | How the early range's boxes split the width, and whose left | Equal halves (the spec's Open line says so), oven box on the left as seen from the front |
| 12 | The clock | A 90 mm face in the middle of the backguard, printed |
| 13 | Heights of the parts the layout gives no size: toe kick, top strip, broiler door | What the oven door and drawer leave is split evenly between toe kick and top strip (about 122 mm each). The broiler door takes all that is left of the oven box (283 mm). |
| 14 | How far the toe kick is recessed | 50 mm |
| 15 | The legs | Four straight 50 mm square posts, flush with the outside of the whole range |
| 16 | How big the burners are and where they sit | Two rows of equal cells on the box that cooks. Each burner 85% of its cell, at most 230 mm. |
| 17 | What "set into the top" means, and what the cooktop height measures | The cooktop height is the flat top. Gas and coil burners sit in round wells 25 mm deep, with the grate or coil flush with the top. The glass top is one flat pane just above it. |
| 18 | The burner designs, and which part "120 to 230 mm" measures | The whole burner: a square grate or round drip pan that wide. Gas ring half that, 18 mm tall. Coil a flat ring 84% of it. |
| 19 | The grate's pattern | A see-through square with a frame and a cross, bars 14 mm wide |
| 20 | The oven vent's size and place | A printed slot 300 mm long at the foot of the backguard, or at the back of the oven's own top |
| 21 | The oven inside | A box 40 mm in from the door's edges, stopping 100 mm short of the back |
| 22 | The racks | Two per oven, evenly spaced, see-through with thin bars. Built only when the door is open. |
| 23 | The texture layout | Door fronts, body front and door insides across the top half; backguard, cooktop and oven inside below; sides, glass, small colors, grate and rack at the bottom, with gaps |
| 24 | How far "oven door open" opens, and which doors | Flat, 90°. Both oven doors on the wide 40 inch. The broiler door stays shut. |
| 25 | How far "crushed from the side" goes | The right side pushed in 20% of the width at mid height, the top corner dropped 4%, every grate and every other knob gone |
| 26 | What "shattered" leaves | The window pane gone but for eight shards round its edge, showing the printed inside |
| 27 | How glass is drawn | Dark and 55% solid over a printed inside |
| 28 | Tints, art and where the badge goes | White enamel, black knobs and grates, pale metal handle. 25 mm letters on the backguard, or on the oven door when there is none. No model plate: the drawer never opens. |

## What failed

1. **The early range's oven window is wider than its oven door.** The window is 0.6 of the whole width, 610 mm. The oven box is half the width, so its door is 496 mm. The window is gone from my model only because of guess 6. The wide 40 inch lowers the ratio for its two doors; the early range doesn't.
2. **The ranges don't fit together.** 8 of 32 corners have the cooktop above the top of the range. A backguard of none also drops the height to the cooktop height, which goes down to 830, below the height's own range.
3. **Two variants go by name.** The apartment's low backguard and front knobs, and the wide 40 inch's six burners, are in "Why they differ" and not in the block. The early range's missing window and the clock rule are in the prose too; the build could work those out from the era and the backguard.
4. **Nothing may stand above the European cooktop.** Its height equals its cooktop height, so grates that sit on top of it would break the height. I sank them into the top. They read well from above (`top-european-60-cm-closed.png`), but flat from a low angle.
5. **Broken glass reads weakly.** The shards over the printed inside look like a pattern in the glass, not a hole (`damage-shattered.png`). On the early range "shattered" changes nothing at all, since it has no glass.
6. **The early range's legs bend like rubber when crushed.** Nothing says what the legs are made of, and cast iron, one of the range's materials, doesn't bend (`damage-crushed.png`).
7. **The open door moves the pivot.** The same range has a different center when its door is down.

Not tested: normal maps, looks, the painted and stainless finishes, colors by era, the griddle, a freestanding range with its backguard picked as none or low, six burners on the early range, and the other four damages.

## The spec's open question about grates

"Whether see-through grates look too thin from above": with 14 mm bars (my guess) they don't. They read from above, at the hero angle and at 2 m, and as dark squares at 10 m. Narrower bars were not tried.

## The recipe page

The [panel box recipe page](../../../library/docs/recipes/panel-box.md) is not one of the sources the probe rules list, so `build.js` doesn't use its numbers. It already answers many of the guesses above, with other values:

| Guess | Mine | The recipe page |
|---|---|---|
| 3 gap | 6 mm | 4 mm |
| 4 door thickness | 30 mm | 40 mm, drawer front 20 mm |
| 5 handle stand-off | 30 mm of air behind a 25 mm bar | stands 50 mm off its door |
| 7 window height | 45% of the door | half the door |
| 10 backguard thickness | 60 mm | 0.1 of the depth (73 mm) |
| 13 and 14 toe kick | about 122 mm, 50 mm back | 80 mm, back half its height, at most 50 mm |
| 15 legs | 50 mm | 40 mm |
| 22 racks | two | about one every 300 mm |

It matches mine on: depth taking in the handle, the handle across the top of a drop-down door, which edges are rounded and in how many steps, equal cells for burners, dark print behind the gaps, and drop-down doors falling flat. I had seen the page, so don't count those as independent guesses.

It doesn't answer burner and grate designs, which picks a variant gets, knob count and size, the clock, the vent or how far damage goes. The spec itself leans on it once, for "the plain strip the recipe leaves at the top of the front".

## What the spec could add

Each says where it belongs, using the map's "How we keep it clean" table. These are suggestions for the owner; the probe changed nothing in the library or the tools.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Put the variants' own choices in the block: apartment `backguard: low strip` and `knobs: along the front`; wide 40 inch `burner count: six in two rows`; early `without: [oven window, clock]`. Say what a variant gets when it fixes no pick. | The spec; the default rule in the template |
| 2 | Make the height's range start at the cooktop height, like `[cooktop height, 1270]`, and give the least height of a backguard, with and without a clock | The spec |
| 3 | Give the early range its own window size, or drop its window | The spec |
| 4 | Say whether grates stand above the cooktop height or sit in the top, and whether a range's height counts them | The spec |
| 5 | Let probes read the spec's recipe page, since the map says a spec and its recipe are the generator. It would settle most of guesses 3 to 15. | The probes README (build manager) |
| 6 | How many knobs, and whether the oven has one; the clock's and vent's sizes | The spec |
| 7 | Say which part of a burner "120 to 230 mm" measures, and add grates to the see-through panels | Shared lists, shared details; map part 3 |
| 8 | Say what the early range's legs are made of, and which parts are cast iron | The spec |
| 9 | A knob size and a handle's size in the shared details (the knob's 30 to 65 mm is a range with no default) | Shared lists |
| 10 | Say what shows behind a broken window, and that shattered needs glass | Shared lists, damage shapes; the spec's Goes together |
| 11 | Say that pivot and outline sizes are measured with doors shut | Map part 3 |
| 12 | The seam round a door needs more than dark print behind the gap when the door stands proud: darken the door's edges too | The panel box recipe |
| 13 | One line per damage shape on how far it goes | Shared lists, damage shapes |
| 14 | `read-spec.mjs` looks for the words "twice the triangles" and the shared lists now say "twice the top of their class's triangle range", so every `spec.json` gets a damage factor of 1 | Probe tools |
| 15 | The sheets put rows 0.16 m apart, so big objects overlap. Space rows by the models' depth. | Probe tools |
| 16 | `near.png` is a 480 × 360 crop, but a range is 710 px tall at 2 m. Size the crop to the object. | Probe tools |
| 17 | `resolve` doesn't return a variant's changes to `layout` or the `recipe` line, so each build merges them itself | Probe tools |
| 18 | Let a view pass picks like the cooktop to `build`, so every pick can be shot. `views.mjs` here does it by hand. | Probe tools |

The first two would fix the failed variants and the worst range corners.
