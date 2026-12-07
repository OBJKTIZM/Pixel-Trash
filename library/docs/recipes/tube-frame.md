# Tube frame

Part 5 of the [map](../map.md). Words are defined in [words.md](../../../docs/words.md). Agreed unless marked *(proposed)* or *(open)*. What every model shares, like triangle steps, piece names, texture layout and damage, is in the [builder notes](../builder-notes.md).

## What it makes

A frame made of tubes. Each tube is a line of points through space, its path, and a small cross-section shape, its profile, is run along that path like toothpaste squeezed along a line. Where paths meet they join, and flat panels fill the gaps between them: see-through, like wire mesh or woven straps, or solid, like a steel plate. Wheels or casters go underneath when the object rolls.

It carries the [shopping cart](../specs/shopping-cart.md), the [hand truck](../specs/hand-truck.md) and the [lawn chair](../specs/lawn-chair.md), and could also carry the wheelbarrow, wire shelf and bike frame. *(proposed)* Its sweep also lends a step to other recipes, like the [spun profile](spun-profile.md)'s wire handle.

## What the spec writes

- **Recipe line:** two choices, in the shared lists' [words](../shared-lists.md#recipes):
  - `panels`: `see-through`, `solid`, `both` or `none`. The cart's are see-through, the hand truck's solid, the lawn chair's see-through.
  - `rolls on`: `casters`, `wheels`, `both` or `nothing`. The cart rolls on casters, the hand truck on wheels (the convertible on both), the lawn chair on nothing.
- **Layout lines:** the frame's paths, one line each: where each tube starts, bends and ends and what it joins, like `handle: across the back at the top, joining both side rails`. A tube's piece takes its layout line's name (`handle`). *(proposed)*
- **Shape prose:** which sizes drive the others, like the wheelbase or the rail spacing. The builder reads this to place the paths. *(proposed)*
- **Sizes:** each profile's thickness, `tube` and `wire`. A profile a material brings, like the hand truck's aluminum channel, is a pick. *(proposed)*
- **"Just"** (just inside, just above, just below) means about 5 mm, measured edge to edge, unless the spec gives its own number.
- **Folding.** A folding layout has to be able to move. Three bars pinned to each other in a triangle are stiff, so a frame that folds needs a loop of four bars or more, and a part listed as loose can't be the only thing holding a frame together. Turn each pivot through its range before building; if nothing moves, the layout is wrong, not the build.
  - A frame that must close flat is laid out as a kite, two pairs of equal bars, which always folds flat. The layout names each pair, and the sizes of one folding loop are shares of one size, so every range corner is the same frame scaled.
  - A folding assembly names its tubes across, from the outside in, so a builder knows which passes inside which.
  - A folding piece says which side of the frame it lies on when folded, not only where it pivots, since that decides what it must clear.
- **States and poses.** A state the object is built in, like folded or lying back, is the spec's; a pose a scene puts it in, like a cart on its side, is the scene builder's. A state that lays the object on another face checks that nothing reaches past what it rests on. *(proposed)*
- **Over casters.** Anything built over a caster, like a rack, sits above the caster's top plate; a spec whose rack is lower puts it between the casters.
- **Grips.** A grip the spec lays over a whole bar, like the cart's handle grip, runs the bar's length.
- **Nesting.** An object that nests, like a cart, checks each part against its twin one nest step on, so one slides into the next without parts passing through. Its spec names the margin, measured middle to middle, and a part as thick as the margin clears its twin by it. A part pushed aside in a nest, like a cart's gate, swings until it rests on its neighbor, and the spec says what it rests on. *(proposed)*

## Build steps

1. **Paths.** Lay each tube's path as a line of points, from the spec's `layout` lines and the sizes. Most frames match left and right, so build the left half and mirror it, then add what sits on one side only. The lowest point, a wheel, a brace or a plate, rests on the ground.
2. **Sweep.** Run a profile along each path. A corner in the path is a bend, not a sharp joint: one tube curves round it. Four profiles:
   - **Round tube** (frames, rails, handles, legs), on six sides like any thin tube.
   - **Wire** (the paint can's bail, a basket's rim), a round tube only thinner, also six sides. A wire under the [thin-part limit](../shared-lists.md#size-classes) goes in the see-through texture instead.
   - **Flat bar** (the hand truck's straps, a strip arm rest), a thin rectangle.
   - **Channel** (the aluminum hand truck's rails), drawn as a square tube, to save triangles. Its open side and groove go in the normal map. *(proposed)*
3. **Joins and ends.** Where one tube meets another's side, it stops at the other's middle, overlapping; no hole is cut. Where two tubes cross, they overlap. A pivot, where folding parts turn, is two tubes side by side, touching. A bracket, like the hand truck's axle brackets, is a small flat bar. A tab or bracket may bolt flat to a slab's side, like a loop arm's tab on a chair back. *(proposed)* An open tube end is closed by a flat face with its dark hole printed, unless a grip or plug covers it.
   - A weld is a bump in the normal map at most, and a pivot's rivet head is in the normal map too. *(proposed)*
4. **Panels.** A see-through panel is one flat face, seen from both sides, with the wire, grille or woven straps in a see-through texture. It lies in the middle plane of the tubes round it, its edges just inside them. On a frame that folds, it lies on the face that ends up outside when folded instead, so two panels folding together never meet. A solid panel, like the nose plate, is a thin slab with its edges finished; a beveled edge, like the nose plate's front, takes one bevel.
5. **Wheels and casters.** Both are [shared details](../shared-lists.md#shared-details), and both borrow the spun profile: the tire and hub are a short profile spun round the axle. A wheel sits on an axle, a thin rod at the height of its radius. A caster is a narrower wheel in a fork of two flat bars under a small top plate, bolted under the frame; a twin-wheel caster is two wheels under one hood instead. *(proposed)* A swiveling caster's wheel trails behind its stem; a fixed one sits right under it. On a still model a swiveling caster trails as if last pushed toward its object's front.
   - Tread goes in the normal map. *(proposed)*
6. **Moving parts.** A grip is a sleeve: a short, slightly thicker tube on the same path. A part that moves but stays on, like the cart's back gate, the child seat or the lawn chair's frames, is its own piece turning on a hinge line or pivot.
7. **Texture layout.** See-through patterns get the top half of the sheet, since they need the most pixels to stay readable. Where the real spacing would draw a wire thinner than two pixels of the sheet, the pattern repeats across the panel instead of stretching. Tubes, unwrapped as long strips side by side, share the bottom half with solid panels, wheels and small parts. A label goes on a solid panel's spot.
8. **Damage.** Bent bends a tube between joins, adding rings at the bend, and folds any panel on it along a crease. Snapped breaks a tube at a join, where welds and pivots fail. Torn opens gaps in a see-through panel's texture, with a few loose strips hanging as two-sided faces. Deflated sags a tire at the bottom.
   - Flattened squashes the tubes to ovals and folds the frame down. *(proposed)*
9. **Triangles.** Going up, a tube frame gains bend pieces, not sides: its thin tubes and rods stay at 6.

## Defaults

Every number here is a working guess, and a spec overrides one only when it must, by naming a size. *(proposed)* Agreed rows say so. The caster's and wheel's sizes and hub are in the shared lists' [Caster and Wheel rows](../shared-lists.md#shared-details).

| Default | Value | Status |
|---|---|---|
| Flat bar | As wide as the spec's tube, a fifth as thick, but never thinner than its size class's thin-part limit | Built in a probe |
| Channel | As wide and deep as the spec's tube | Built in a probe |
| Solid panel thickness | A fifth of the tube | Built in a probe |
| Bend | Curved round twice the tube's thickness, or a flat bar's own thickness, measured to the tube's middle; a right angle in three straight pieces, a shallower bend in fewer, never less than one | Built in a probe |
| Grip sleeve | A fifth thicker than its tube, and 120 mm long from the tube's end, a hand's width with room to spare | Built in a probe |
| Wire grid openings | About eight wires across | Built in a probe |
| Tire section | The [spun profile](spun-profile.md#defaults)'s tire section | Built in a probe |
| Caster | As wide as a quarter of its diameter; a top plate 0.7 of its diameter long, along the wheel; a swivel trail of a quarter of its diameter | Built in a probe |
| Sides on wheels and casters | 12, the small class's count for parts their size | Built in a probe |
| "Just" | About 5 mm, edge to edge. Agreed | Built in a probe |

## Open

- **Frames this recipe doesn't cover:** the wooden hand truck, and the lawn chair with flat vinyl straps, both open in their specs. *(open)*
