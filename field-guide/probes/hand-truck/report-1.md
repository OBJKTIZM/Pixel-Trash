# Probe: Hand truck

- **Spec:** `library/docs/specs/hand-truck.md`, status "draft 0.2, 2026-12-04"
- **Spec commit:** `55b9e32`, repo at `164d0af`. The spec, shared lists, map and template had no unsaved changes. The shared probe tools did.
- **Built:** 4 variants (5 models: the convertible has two states), plus "bent" and "deflated" on all 4 variants. Probed 2026-12-04.
- **Sources:** the spec, the shared lists and map part 3. The [tube frame recipe page](../../../library/docs/recipes/tube-frame.md) was not read, since the probe rules don't list recipe pages. It may already answer some of the guesses below.
- **Evidence:** `results.json` (every measurement), `shots/`. To redo: `node field-guide/probes/tools/run.mjs hand-truck`, then `node field-guide/probes/hand-truck/extra-shots.mjs` for the extra views.

## Result

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500; the appliance truck is large: 500 to 3,000) | pass | 944 standard and tall, 1,328 convertible, 1,216 appliance. Bent 1,016 to 1,400. Deflated the same as whole. |
| Texture (medium 1024, large 2048, one set) | pass | 1024, and 2048 for the appliance truck |
| Sizes within 1 mm | pass, but see "What failed" 1 | All 8 sizes on all 5 models, measured from the mesh. Wheels are measured at the corners, as the shared lists say. |
| Pivot at base center, front +Z | pass | Base at y = 0, centered. The nose plate leads, which is the direction of travel (map part 3). |
| One material | pass | 1 on every model |
| Readable at 2 m (appliance: 3 m) | pass | 667 px tall, appliance 497 px. All three must-haves read: nose plate, wheels, two rails. So do the cross straps, grips, and the appliance's strap. |
| At 10 m | pass | 133 px: a red frame on two black wheels |
| Damage keeps the texture layout | pass | All 8 damaged models cover exactly the same texels as their whole ones (0 differ, at 128 × 128) |
| Variants from sizes alone | pass | No variant is known by name. Parts, picks and states come from the block. |
| Range corners | fail | 196 of 256 corners of the size ranges can't be built as the layout describes |

Shots: `line-up.png` (all 5 models, properly spaced), `hero-*` and `top-*` for every variant and state, `back.png`, `side.png`, `near-whole.png` (2 m), `near-appliance.png` (3 m), `far-10m.png`, `deflated.png` and `bent-front.png` (each beside a whole one), `sheet-damaged.png` (bent), `picks.png` (p-handle, aluminum channel with solid tires, guards off), `texture.png`. `sheet.png` and `near.png` come from the shared runner and don't work at this size: see "For the probe tools".

## What the numbers mean

**Passing sizes can hide a broken layout.** Every size measures right, but only because the build moved the rails. The layout says the wheels are outside the rails, the nose plate width sets how far apart the rails are, and the width is measured across the wheels. On two variants those three can't all be true:

| Variant | Nose plate | Width across wheels | Width needed for wheels outside rails at the plate's edges | Rails in this build, outside to outside |
|---|---|---|---|---|
| standard | 356 | 508 | 484 | 356 |
| tall | 356 | 502 | 484 | 354 (1 mm in, for the probe's 10 mm gap) |
| convertible | 457 | 508 | 585 | 360, so the plate sticks out 48.5 mm past each rail |
| appliance | 610 | 610 | 738 | 462, so the plate sticks out 74 mm past each rail |

**The ranges.** 160 corners fail for the same reason: the plate is too wide for wheels outside its edges. 96 fail because the nose plate depth plus the wheel diameter is more than the whole depth (60 corners fail both ways). The second number depends on guess 4.

**Wheels and corners.** A low-poly wheel is a polygon, not a circle. The 254 mm wheel is 254 corner to corner and 245 across two flat sides. The appliance truck's 16-sided wheel loses 4 mm. The shared lists settle this (corners), so it passes.

**Where the triangles go.** The two wheels take 504 of the standard truck's 944.

## Guesses

Each guess is the smallest one that let the build go on. The code marks each one (`// guess 3`).

| # | What the spec didn't say | The guess |
|---|---|---|
| 1 | Which pick is the default | The first listed: dual handles, pneumatic tire, painted steel tube |
| 2 | Whether the wheel guards switch starts on | On, since they are also listed as a fixed detail |
| 3 | Where the nose plate depth is measured, its thickness and bevel | The plate's own front to back; the rails stand on its back edge. 6 mm thick, the last 25 mm sloping to a 1 mm edge. |
| 4 | Where the axle is, front to back ("just behind the nose plate") | One wheel radius behind the plate, so the wheels' fronts reach its back edge. That fits "the wheel diameter sets ... with the nose plate depth, most of the depth". |
| 5 | The handle's bend: where it starts and how far back it goes | Rails straight to 72% of the height, back in two steps, then level. The grip ends are the rearmost point, so they fill the rest of the depth (51 to 76 mm behind the wheels). |
| 6 | What "height to the top of the handle" counts | The top of the grips |
| 7 | How far apart the rails are when the wheels don't fit outside them | At the plate's edges where possible, otherwise pulled in to leave 10 mm to each wheel |
| 8 | The tube's cross-section, and the aluminum channel | 6 sides (shared lists, thin tubes). Channel: a square U as wide as the tube, 5 mm walls, open to the back. The cross straps stay flat. |
| 9 | The cross straps: three or four, their size, height and bow | Three, 40 mm tall and 6 mm thick, bowing 60 mm back, at 15%, 40% and 65% of the height |
| 10 | The axle and brackets | A 16 mm rod. A flat 6 mm plate from each rail's foot back to the axle. |
| 11 | Wheel sides within the class range | The lower number (12, appliance 16), with a corner touching the ground |
| 12 | The shared wheel's shape | Hub 55% of the wheel's diameter. Pneumatic: a rounded tire and a small box for a valve. Solid: a square-edged tire, no valve. |
| 13 | The wheel guards' shape and mounting | A 6 mm strip from the rail to the wheel's outer face, from just ahead of the top to 60° back, on a short flat stay |
| 14 | The handle grips' size, and where they go on a loop, which has no ends | Sleeves 8 mm wider than the tube, on the level run at the top (on a loop, the two backward legs) |
| 15 | The p-handle (no variant uses it) | A bar across the rails at 72%, with one loop half as wide rising from it |
| 16 | The continuous loop's shape | Both rails bend back and one run of tube crosses at the rearmost point |
| 17 | The shared caster's size and shape | 100 mm (the smallest), 32 mm wide, in a fork, 125 mm from mount to ground |
| 18 | The caster bar: pivot height, how it sits behind the rails, arm length | Pivots on short lugs 75 mm behind the rails at 68% of the height. Folded, the arms hang down. Swung out, they point back and down, 108 mm long. |
| 19 | How it lies back as a cart | On its wheels and casters, the handle clearing the ground by about 20 mm, so the frame slopes 3.9°. The nose plate stays at the front (+Z). |
| 20 | The appliance strap and ratchet | A 50 mm belt straight across the front at 55% of the height, a 90 × 60 mm box right of the middle |
| 21 | The stair glides | One 40 mm belt behind each rail, 15 mm off it, from 28% to 66% of the height, on a block at each end |
| 22 | How far "deflated" goes, which tire, and whether the truck leans | One tire (+X side). The rim drops 20 mm, the bottom goes flat and 60% wider. The frame stays upright. |
| 23 | How far "bent" goes, and which of its three forms | The rails and handle above half height lean 150 mm to one side |
| 24 | Tint colors and where a label goes (`labels: true`) | Placeholders: red frame, off-white hubs, black grips. No label placed. |
| 25 | How steel, aluminum, rubber and plastic look on one material | One shine for all. Looks aren't written yet. |

## What failed

1. **The convertible and appliance sizes contradict the layout.** See the table above. The appliance's nose plate is as wide as the whole truck, so nothing can sit outside rails at its edges. The build pulled the rails in. The range allows the same thing for any truck (`nose plate width` up to `width`).
2. **Most range corners can't be built** (196 of 256), for the reason above and because short depths can't hold a deep nose plate and a big wheel.
3. **The convertible can't lie level.** To fill its depth, the handle reaches 63 mm behind the wheels. Lying back, "behind" is "below", so casters level with the wheels would leave the grips under the ground. The casters have to reach farther, and the cart slopes (`side.png`). Wheel guards that curve all the way down the back would also hit the ground (16 mm below it), so the build stops them early. Both depend on guesses 5 and 13.
4. **Deflated is easy to miss.** Beside a whole truck the tire looks wider and flat at the bottom (`deflated.png`). At 2 m the 20 mm drop is about 10 px, and nothing else about the truck changes.
5. **Bent can pass for a design.** Both rails leaning together make a smooth curve (`bent-front.png`). A sharp kink in one rail, or the folded nose plate, would probably read better. Neither was tried.
6. **Two details read weakly.** The stair glides sit behind the rails and barely show from the hero angle. At 2 m the pneumatic tire's valve is a dot, so the two tire picks look nearly alike.

Not tested: snapped, flattened and melted; looks; labels; normal maps; paint chips and rust.

## What the spec could add

Each says where it belongs, using the map's "How we keep it clean" table. These are suggestions for the owner; the probe changed nothing in the library. Check the tube frame recipe page first: some may already be there.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Give the rail spacing its own size, apart from the nose plate width, or say the plate may stick out past the rails (or past the wheels' inner faces). As written, the convertible and appliance can't be built. | The spec |
| 2 | Say how the depth is made up: where the axle sits behind the plate, what the nose plate depth is measured from, and what the rearmost point is. Add where the handle's bend starts. | The spec, on the layout lines |
| 3 | Describe the shared wheel and caster: hub size against the wheel, the two tire outlines, the valve, the caster's fork height. Every wheeled object will guess these. | Shared lists, shared details |
| 4 | For the convertible: a caster diameter, where the bar pivots, how long its arms are, and whether the cart lies level. Name the state with its angle, as map part 3 asks for states that open. | The spec |
| 5 | Pick the cross strap count (three or four, by variant or as a choice) and give their width and bow | The spec |
| 6 | Say how far "deflated" goes: how far the rim drops, which tire, and whether the object leans | Shared lists, damage shapes |
| 7 | Say what "bent" bends here, as one clear kink | The spec |
| 8 | Say which pick is the default, and whether a switch starts on | The template |
| 9 | Add the strap, ratchet and stair glides to the appliance's layout, with their heights | The spec |
| 10 | Say where the grips go on a continuous loop, or take them off that variant | The spec |
| 11 | Describe the p-handle, or give it a variant | The spec |
| 12 | Say where a label goes, since `labels: true` | The spec |
| 13 | Drop "whether lying on its back is a pose" from Open: map part 3 already says it is the scene builder's | The spec |
| 14 | Say whether probes read recipe pages. The map says a recipe holds the defaults a spec would otherwise leave to guessing, but the probe rules leave recipes out. | The probe README |

The first two matter most: the first is a contradiction in two of four variants, and the second decides the whole side view.

## For the probe tools

Nothing in `tools/` was changed.

1. `read-spec.mjs` looks for "twice the triangles", but the shared lists now say "twice the top". So `spec.json` has `damageFactor: 1`. The damaged trucks pass either way.
2. The sheet puts a second state's row only 0.16 m back. The lying cart is drawn through the standard truck in `sheet.png`. Spacing rows by each model's depth would fix it.
3. The near view is cropped to 480 × 360, which cuts off a 667 px tall object (`near.png`).
4. Only the first damage gets its own shot, so deflated needed `extra-shots.mjs`.
5. `resolve()` doesn't return a variant's `layout` or `recipe` changes.
6. The page never tries the other picks or switches off. The build accepts them in `picks`, and `extra-shots.mjs` draws them.
7. The range test runs on the object's sizes only, so it can't catch a named variant's contradiction like failure 1.
