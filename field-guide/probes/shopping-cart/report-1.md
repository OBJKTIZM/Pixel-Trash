# Probe: Shopping cart

- **Spec:** `library/docs/specs/shopping-cart.md`, status "draft 0.2, 2026-12-04"
- **Spec commit:** `55b9e32`, repo at `164d0af`. The spec, shared lists, map and template had no unsaved changes. The probe tools had unsaved changes.
- **Built:** 4 variants × seat folded and seat open (8 models), plus "bent" and "snapped" on all 4. Probed 2026-12-04. This is the first probe of an assembly and of a tube frame.
- **Sources:** the spec, the shared lists and map part 3. The tube frame recipe page wasn't used for the build. It was read afterwards, only to sort the findings (see "The recipe page").
- **Evidence:** `results.json` (every measurement), `extra.json` (nesting, range counts, capacities), `shots/`. To redo: `node field-guide/probes/tools/run.mjs shopping-cart`, then `node field-guide/probes/shopping-cart/extra.mjs`.

## Result

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500) | pass | 790 (802 with the coin lock). Bent 950 to 962, snapped 682 to 694. |
| Texture (medium: 1024, one set) | pass | 1024, one texture |
| Sizes within 1 mm | can't tell | Every measured size passes on all 8 models, with diameters at the polygon's corners. But length passes only because of guess 6, width only because it is measured across the rear casters (guess 5), and the nest step isn't something one model has. |
| Pivot at base center, front +Z | pass | Base at y = 0, centered on x and z on all 8. The front is the ad panel (guess 25). |
| One material | pass | 2: one opaque, plus the see-through panels' own, which the shared lists allow |
| Readable at 2 m | fail for 1 of 3 must-haves, 1 weak | 700 px tall. The basket, wire, handle, casters, label and seat read. The back gate doesn't. The narrow front is weak at the hero angle. |
| At 10 m | pass | 138 px: the outline, the red handle, seat and label read. The wire turns into a pale haze. |
| Damage keeps the texture layout | pass | All 8 damaged models use no texels the whole models don't (at 128 × 128) |
| Variants from sizes alone | fail for 1 of 4 | The European trolley needs its name, for the coin lock |
| Range corners | fail | 1,608 of 2,048 corners of the size ranges give parts that don't fit |

Shots from the run: `sheet.png`, `sheet-damaged.png` (bent), `hero-*`, `top-*`, `near.png`, `far-10m.png`, `texture.png`. Added by `extra.mjs`: `near-whole.png` (2 m, uncut), `sheet-spaced.png`, `side.png`, `hero-snapped.png`, `nested-side.png`.

## What the numbers mean

**It looks like a shopping cart.** The spec's sizes and five layout lines are enough for a model anyone would name. What they don't hold together is how the cart is built (the back of the frame) and how it works (nesting).

**Carts can't slide into each other.** `nested-side.png` shows three standard carts one nest step (252 mm) apart, with the front two gates swung in 80°. 22 pairs of parts run through each other between one cart and the next. 14 of them don't involve the gate or seat, so no gate angle fixes it: the base frames, bottom racks, side tubes and basket floors are all at the same heights. The gate has a problem of its own: it swings up toward the rim, and the next cart's rim is at exactly that height.

**The variant names don't match the baskets.** Only the basket's own sizes set how much it holds. Worked out from them, with the taper:

| Variant | Name says | Spec's basket holds | Basket compared with standard |
|---|---|---|---|
| Standard | 6.3 cu ft | 198 L, or 7.0 cu ft | |
| Compact | 3.5 cu ft | 163 L, or 5.7 cu ft | Narrower only |
| Large | 8.5 cu ft | 198 L, or 7.0 cu ft | Identical |
| European | 180 L | 198 L | Identical |

Large, European and standard carry the same basket (800 × 421 × 672). The large cart is only a longer frame and a taller handle, with its basket floor 76 mm higher (`sheet-spaced.png`). Without the taper all the figures are higher still. The spec's Open list already says the basket sizes are unchecked.

**The widest and longest points aren't what the sizes say.** The handle (591) is wider than the cart's width (579) on the standard cart, and by 42 mm on the compact (521 against 479). So "width is an outside size" can't be true for both. For length: the first run assumed the corner bumpers were the front end, and came out 38.5 mm too long, because a 127 mm wheel under the front corner sticks out further than a small bumper.

**The compact cart is squeezed.** It keeps the object's 800 mm basket inside an 849 mm cart. The handle fits only by moving to 36 mm behind the basket, and the basket then sticks 64 mm out past the front corners, where the bumpers are. On the standard cart it's the other way round: the frame sticks 91 mm out past the basket.

**The range corners.** Counted over 2,048 corners; one corner can have several problems.

| Problem | Corners | Why |
|---|---|---|
| No room for the handle behind the basket | 1,024 | The basket length can reach the whole length |
| Basket wider than the space between the side tubes at the handle | 768 | The basket width can reach 620 while the handle is 450 |
| Bottom rack lower than the top of the casters | 512 | Rack height is 0.15 of the height (143 on a 950 cart); casters reach 152 |
| No room between the basket floor and the base frame | 384 | A 700 mm deep basket under a rim at 855 puts the floor at 155 |

The third comes from the spec's numbers alone. The others also rest on where the probe put the tubes and the handle.

## Guesses

Each guess is the smallest one that let the build go on. The code marks each one (`// guess 3`).

| # | What the spec didn't say | The guess |
|---|---|---|
| 1 | What holds up the back of the base frame | Nothing but what the layout says: the side tubes meet it at its front corners only |
| 2 | The side tubes' path. A straight line from handle to front corner would leave the basket floating between them, not resting on them. | Two bends: down the back of the basket, forward under its floor edges, then down to the front corner |
| 3 | What "front taper" measures | The basket's width at the front (316 on a standard cart), not the amount it narrows |
| 4 | Where the basket sizes are measured, and the floor's slope | Outside the rim wire. Depth is straight down from the rim top. A flat floor, a level rim, upright front and back. |
| 5 | What the width is measured across | The outside of the rear casters. The handle may be wider. |
| 6 | Which parts are the cart's front and back ends | Back: the handle grip. Front: whatever sticks out most at the front corners, which is the wheel under them. |
| 7 | How far behind the rim "just behind" is | 40 mm, less if the basket would pass the front end |
| 8 | What "height to the top of the handle" includes | The grip |
| 9 | The grip's thickness and length | 3 mm thicker than the tube all round, covering the bar between the side tubes |
| 10 | How much the base frame narrows | By the same share as the basket |
| 11 | Where the wheelbase sits along the length | Casters right under the base frame's corners, the front pair at the front end. So the rear wheels sit 125 mm in front of the handle. |
| 12 | How high the base frame is | Its underside 12 mm above the wheel |
| 13 | The caster: wheel width, fork, plate, swivel bearing, which way it faces | Wheel a quarter of its diameter wide, two 8 mm fork plates, a top plate, a round bearing on the front pair, no trail, facing ahead. Gray rubber tire. |
| 14 | The corner bumpers' size and shape | A 6-sided upright drum, twice the tube across, 41 mm tall |
| 15 | How many sides a caster wheel gets (thin tubes take 6; a wheel isn't a thin tube) | 12 |
| 16 | How the tubes bend | Sharp mitred corners |
| 17 | Which variants have the coin lock. The block gives it to all of them. | European only, from the prose, by name |
| 18 | Where a panel sits against the rim wire, and which edges get wire | 1 mm inside the rim wire's middle. No wire along the floor's edges, since the spec names only the top and corners. |
| 19 | The wire grid's spacing | Square openings, wires 50 mm apart, the same on every panel and the rack |
| 20 | Whether the back gate has its own frame, and how it is drawn | One wire panel, shut, no frame of its own |
| 21 | How the texture is shared between the two materials | One 1024 texture: wire grid on the top three quarters, solid colors below. The see-through material cuts out the empty texels (cutoff 0.3). |
| 22 | The bottom rack's extent. "Between the side tubes just above the casters": the side tubes are that low only at their front ends. | A wire panel between the base frame's side rails, over its whole length |
| 23 | The child seat flap: size, hinge height, thickness, wire or plastic, where the leg holes are | A solid plastic flap, 90% of the gate wide, 200 deep, hinged 240 mm under the rim, with two square holes. The holes show in both states. |
| 24 | Where "seat open" leaves the flap | Level, reaching forward into the basket |
| 25 | Which of the ad panel's two places, and its size | On the front of the basket, three quarters of its width, 150 mm tall |
| 26 | The coin lock's size and shape | A 70 × 40 × 24 box under the middle of the handle |
| 27 | How far "bent" goes, and whether frame or basket | The right side of the basket caves in by 30% of its width |
| 28 | Which thing "snapped" breaks, and how the cart settles | The front right caster comes off whole. The cart rocks until that corner touches ground: 19.5°. |
| 29 | Which finish to build | Plated, the first of the pick. One metal-like surface for steel, plastic and rubber. |
| 30 | Tint colors (the basket has no tint zone) and label art | Placeholders: pale steel, red grip and seat, dark bumpers. The basket takes the frame's color. |

## What failed

1. **Nesting, the third must-have.** See "Carts can't slide into each other". The spec says carts slide into each other, but nothing in its sizes or layout lets one cart's floor, rack, base frame or side tubes clear the next one's.
2. **The back gate doesn't read.** It is a wire panel exactly like the other four sides. Nothing in the spec gives it anything to see: no frame, hinge or gap (`hero-standard-cart-6-3-cu-ft-seat-folded.png`).
3. **The narrow front barely reads at the hero angle.** The front is nearer the camera, so it looks about as wide as the back, which cancels the 25% taper. The top shots show it better. From the side the basket is a plain box (`side.png`).
4. **The back of the frame hangs in the air.** The rear casters sit on a loop of tube that is held only at its front corners, nearly the whole cart's length away (`side.png`). It is built as the layout says.
5. **Variants.** The European trolley needs its name for the coin lock. Three variants have the same basket, and none of the four basket sizes matches its name.
6. **Range corners.** About 4 in 5 don't fit.
7. **The bottom rack doesn't read as a rack.** At 0.15 of the height it is within 1 mm of the base frame's middle on the standard cart, so it looks like the frame's floor.
8. **Tires look like metal.** This is the probe's shortcut (guess 29): one material, one shine for steel, plastic and rubber.

What worked: the see-through panels make the basket read at once, "bent" is obvious at the hero angle, and the tipped cart shows the spec's "a missing caster leaves the cart tipped on one corner". The whole cart uses about half its triangle budget.

Not tested: crushed from the side, flattened, melted, a snapped-off handle, the hard plastic wheel and painted finish, a cart with no casters or no child seat, normal maps, looks.

## The recipe page

The probe rules don't list recipe pages as a source, so the build didn't use `library/docs/recipes/tube-frame.md`. Read afterwards, it already has a default for several guesses:

| Guess | The recipe page says |
|---|---|
| 9 grip | A fifth thicker than its tube: 30 mm, close to the probe's 31 |
| 13 caster | A quarter as wide as its diameter (the same). Top plate 1.3 diameters above the ground, and a swiveling wheel trails a quarter of its diameter. |
| 15 wheel sides | 12 (the same) |
| 16 bends | Curved, round twice the tube's thickness |
| 18 panels | In the middle plane of the tubes round them, edges just inside (about the same) |
| 19 wire spacing | Openings about eight wires across: 40 mm |
| 21 texture | See-through patterns on the top half |

One of its defaults clashes with this spec: a 127 mm caster with its top plate 1.3 diameters up reaches 165 mm, above the standard cart's bottom rack at 152. The spec says the rack is just above the casters.

## What the spec could add

Each says where it belongs, using the map's "How we keep it clean" table. These are suggestions; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Say what lets carts nest: how one cart's basket floor, rack, base frame and side tubes clear the next one's, and where the swung gate goes. That needs sizes or layout lines (such as heights or slopes that differ from front to back). Then the nest step can be checked. | The spec |
| 2 | Give each variant its own basket length, width and depth, matched to its name, or take the capacities out of the names | The spec |
| 3 | Complete the layout: the side tubes' bends, what holds up the back of the base frame, and where the bottom rack starts and ends | The spec |
| 4 | Say what the width and length reach to (handle or casters, bumper or wheel) and where the wheelbase sits along the length | The spec |
| 5 | Tie the ranges together: basket length as less than the length, basket width under the handle width, basket depth as a share of the rim height, rack height from the caster diameter | The spec |
| 6 | Move the coin lock into the European trolley's own `loose parts`, so no build needs the name | The spec |
| 7 | Rename "front taper" to "front width", or say it is one | The spec |
| 8 | Give the back gate something that reads at 2 m, like its own rim wire, hinge or a different tint | The spec |
| 9 | Child seat: size, hinge height, which part has the leg holes, and which way it opens | The spec |
| 10 | Make the ad panel's place a pick (front, or under the handle), and give sizes for it, the bumpers and the coin lock | The spec |
| 11 | Add a wire spacing size, or let the recipe's "eight wires across" stand and let probes read it | The spec, or probe rules |
| 12 | Add the basket to the tints, or say the frame tint covers it | The spec |
| 13 | Say how far bent and snapped go: which side, how deep, which caster | The spec, Goes together |
| 14 | Check the recipe's caster height against the spec's rack height, and change one | Map part 5, recipes |
| 15 | Say how a see-through pattern holds up at a distance (cutoff, or a minimum wire width on the texture). It decides whether wire shows at 10 m. | Map part 3, beside wire mesh |
| 16 | Say whether "one material" may carry a shine map, so steel, plastic and rubber can look different | Shared lists, size classes |

Numbers 1 and 2 matter most: one is a must-have that can't be built, the other makes three of the four variants nearly the same cart.

## For the probe tools

The probe changed no tools.

- The probe rules should say whether a recipe page is a source. Map part 5 says recipe pages hold the defaults specs would otherwise guess.
- `probe.html`'s sheet puts rows 0.16 m apart, made for cans: two rows of 1 m carts sit inside each other in `sheet.png` and `sheet-damaged.png`. Space rows by the object's depth.
- `run.mjs` cuts `near.png` to 480 × 360; a medium object is about 700 px tall at 2 m, so about half of it is lost.
- `run.mjs` shoots only the first damage in the list.
- A side view in every run would have shown the frame problem at once.
