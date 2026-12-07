# Tube frame

Proposed, 2026-12-04. Part 5 of the [map](../map.md). Words are defined in [words.md](../../../docs/words.md).

It follows the headings of the [spun profile](spun-profile.md), the first recipe page. Like every recipe, it stays words: it is written down here and never built in the library, and the code that builds throwaway models from it stays in the Field Guide's probes. No probe has built a tube frame yet, so every default below is only written.

## What it makes

A frame made of tubes. Each tube is a line of points through space, its path, and a small cross-section shape, its profile, is run along that path like toothpaste squeezed along a line. Where paths meet they join, and flat panels fill the gaps between them: see-through, like wire mesh or woven straps, or solid, like a steel plate. Wheels or casters go underneath when the object rolls.

It carries three objects so far: the [shopping cart](../specs/shopping-cart.md), the [hand truck](../specs/hand-truck.md) and the [lawn chair](../specs/lawn-chair.md). The map names the wheelbarrow, wire shelf and bike frame as others it could cover. Its sweep step also lends itself to other recipes: the [spun profile](spun-profile.md) borrows it for the paint can's wire handle.

## What it reads from a spec

The recipe reads the spec's facts block, the Shape prose, the [shared lists](../shared-lists.md) and part 3 of the map. The block's fields are explained in the [template](../specs/template.md).

| From the spec | What the recipe does with it |
|---|---|
| `recipe` | Which panels to fill, and what it rolls on (the main choices, after step 6) |
| `layout` | The paths: where each tube starts, bends and ends, and what it joins, one line each (agreed 2026-12-04, format 5) |
| Shape: Which sizes drive the others | Which sizes place the paths, like the wheelbase or the rail spacing |
| `sizes` | The outline, the parts' sizes, and each profile's thickness: `tube`, `wire`. A generated version picks inside the ranges |
| `variants` and `each variant` | Which sizes and parts change, and the states to build, like seat folded and seat open, or folded flat |
| `picks` and `switches` | Choices of design, like the handle or the tire, and a profile a material brings, like the hand truck's aluminum channel |
| Parts and details | Each piece's phrase says where it sits or what it joins (step 7) |
| `material` | Which finish ages the tubes; which parts are plastic or rubber |
| `damage`, `tints`, `labels` | What gets bent or broken afterward, and what the texture holds |
| `exceptions` | A spec's own hero angle or triangle budget |

## Steps

1. **Sizes.** Take the variant's sizes, work out the shares, and check that the parts fit, as the template asks of ranges. The outline's longest side gives the size class, and the class gives the triangle budget and the texture size.
2. **Paths.** Lay each tube's path as a line of points, from the spec's `layout` lines and the sizes. Most frames match left and right, so build the left half and mirror it, then add what sits on one side only. The lowest point, a wheel, a brace or a plate, rests on the ground. It faces the way it is used, by the rule in map part 3.
3. **Sweep.** Run a profile along each path. Four profiles:
   - **Round tube** (frames, rails, handles, legs), six sides, from the shared lists' thin-tube rule.
   - **Wire** (the paint can's bail, a basket's rim), a round tube only thinner, also six sides. A wire too thin for the mesh, by the limit in the shared lists' size classes, goes in the see-through texture instead.
   - **Flat bar** (the hand truck's straps, a strip arm rest), a thin rectangle.
   - **Channel** (the aluminum hand truck's rails), drawn as a square tube with its open side and groove in the normal map, to save triangles.

   A corner in the path is a bend, not a sharp joint: one tube curves round it. The spun profile borrows this step for the paint can's bail, a wire swept along a path through the two ears.
4. **Joins and ends.** Where one tube meets another's side, it stops at the other's middle, overlapping; no hole is cut, and the weld is a bump in the normal map at most. Where two tubes cross, they overlap. A pivot, where folding parts turn, is two tubes side by side, touching, with the rivet head in the normal map. A folding layout has to be able to move: three bars pinned to each other in a triangle are stiff, so a frame that folds needs a loop of four bars or more, and a part listed as loose can't be the only thing holding a frame together. Turn each pivot through its range before building; if nothing moves, the layout is wrong, not the build (agreed 2026-12-05, from the probe reports). A frame that must close flat is laid out as a kite, two pairs of equal bars, which always folds flat; the layout names each pair, and the sizes of one folding loop are shares of one size, so every range corner is the same frame scaled. A folding assembly names its tubes across, from the outside in, so a builder knows which passes inside which. *Proposed 2026-12-05, from the spec revisions.* A bracket, like the hand truck's axle brackets, is a small flat bar. An open tube end is closed by a flat face with its dark hole printed, as the map's rule for unseen openings says, unless a grip or plug covers it. A folding piece says which side of the frame it lies on when folded, not only where it pivots, since that decides what it must clear (the hand truck's caster bar, proposed 2026-12-06, from the second revision of the six older specs).
5. **Panels.** A see-through panel is one flat face, seen from both sides, with the wire, grille or woven straps in a see-through texture, as the map's wire mesh rule says. It lies in the middle plane of the tubes round it, its edges just inside them; on a frame that folds, it lies on the face that ends up outside when folded instead, so two panels folding together never meet (the lawn chair, proposed 2026-12-06, from the second revision of the six older specs). A solid panel, like the nose plate, is a thin slab with its edges finished; a beveled edge, like the nose plate's front, takes one bevel.
6. **Wheels and casters.** Both are shared details from the shared lists, and both borrow the spun profile: the tire and hub are a short profile spun round the axle. A pneumatic tire has round shoulders and a printed valve; a solid tire has squarer shoulders; tread goes in the normal map. A wheel sits on an axle, a thin rod at the height of its radius. A caster is a narrower wheel in a fork of two flat bars under a small top plate, bolted under the frame. A swiveling caster's wheel trails a little behind its stem; a fixed one sits right under it. Casters are built facing straight ahead.

   **Main choices.** The spec's `recipe` line names two, in the words of the [shared lists](../shared-lists.md#recipes) (agreed 2026-12-04, format 5):
   - **`panels`:** see-through, solid, both, or none. The cart's are see-through, the hand truck's solid, the lawn chair's see-through.
   - **`rolls on`:** casters, wheels on an axle, both, or nothing. The cart rolls on casters, the hand truck on wheels (the convertible on both), the lawn chair on nothing.

7. **Details and moving parts.** Build each loose part and fixed detail as its own piece, where its phrase puts it. A grip is a sleeve: a short, slightly thicker tube on the same path. A part that moves but stays on, like the cart's back gate, the child seat or the lawn chair's frames, is its own piece turning on a hinge line or pivot, so a state only turns pieces and nothing stretches. How far a state opens is an angle size in degrees (format 6, agreed 2026-12-05). A state that lays the object on another face checks that nothing reaches past what it rests on. *Proposed 2026-12-05, from the spec revisions.*
8. **Texture layout.** See-through patterns get the top half of the sheet, since they need the most pixels to stay readable. Where the real spacing would draw a wire thinner than two pixels of the sheet, the pattern repeats across the panel instead of stretching. Tubes, unwrapped as long strips side by side, share the bottom half with solid panels, wheels and small parts. A label goes on a solid panel's spot. Every damage keeps this layout.
9. **Damage.** Only after the whole model is built, and keeping every piece on its spot of the sheet. On a frame, bent bends a tube between joins, adding rings at the bend, and folds any panel on it along a crease. Snapped breaks a tube at a join, where welds and pivots fail, with its broken ends on the spot kept for broken edges. Flattened squashes the tubes to ovals and folds the frame down. Torn opens gaps in a see-through panel's texture, with a few loose strips hanging as two-sided faces. Deflated sags a tire at the bottom. How far each damage goes is in the [shared lists](../shared-lists.md#damage-shapes); bent is one sharp kink in one tube, since a smooth bend of the whole frame reads as a design.

## Measurements

The defaults marked here are this recipe's, proposed and unchecked: general knowledge, to be tried by a probe. A spec overrides one only when it must, by naming a size.

| Measurement | Where it comes from |
|---|---|
| Outline: length, width, height, depth | The spec's anchors and ranges |
| Round tube and wire thickness | The spec's `tube` and `wire` sizes |
| Flat bar | This recipe: as wide as the spec's tube, a fifth as thick |
| Channel | This recipe: as wide and deep as the spec's tube |
| Solid panel | The spec's sizes for width and depth; thickness from this recipe: a fifth of the tube |
| Bend | This recipe: curved round twice the tube's thickness, measured to the tube's middle; a right angle in three straight pieces, a shallower bend in fewer, never less than one |
| Grip sleeve | This recipe: a fifth thicker than its tube, and 120 mm long, a hand's width with room to spare, from the tube's end; a grip the spec lays over a whole bar, like the cart's handle grip, runs the bar's length instead (proposed 2026-12-06, from the hand truck's second probe) |
| See-through openings | The spec's `wire` and `webbing width`; a wire grid's openings, from this recipe, about eight wires across |
| Wheel and caster diameter, tire width | The spec, inside the shared details' ranges |
| Wheel hub | This recipe: 0.4 of the wheel's diameter |
| Tire section | This recipe: a pneumatic tire rounds each shoulder over 0.35 of its width, leaving a flat tread band 0.3 of its width between; a solid tire takes one bevel of a tenth of its width (proposed 2026-12-06, from the hand truck's second probe) |
| Caster | This recipe: as wide as a quarter of its diameter, 1.3 times its diameter from the ground to the top plate (anything built over a caster, like a rack, sits above that; a spec whose rack is lower puts it between the casters (agreed 2026-12-05, from the probe reports)), a top plate 0.7 of its diameter long, along the wheel, and no wider than its fork (proposed 2026-12-06, from the cart and hand truck, as in the shared lists' caster), and a swivel trail of a quarter of its diameter |
| Sides | Six on tubes, wire and axles by the shared lists; wheels and casters 12, the small class's count for parts their size |
| Triangles and texture | The size class in the shared lists; a spec's exception overrides them |
| Front, hero angle, camera | Map part 3 and the shared lists |
| "Just" (just inside, just above, just below) | This recipe: about 5 mm, measured edge to edge, unless the spec gives its own number (agreed 2026-12-06, from the lighter rebuild of the ten revised specs) |

## Style rules

The rules in [map part 3](../map.md#3-specs) and the [shared lists](../shared-lists.md) hold here and aren't repeated. The ones a tube frame meets every time: wire mesh, grilles and woven webbing as a see-through texture seen from both sides; thin tubes on six sides; every outside face finished, tube ends included, with unseen openings printed; outline in the mesh, welds, rivets and tread in the normal map, paint and labels in the texture; shared details named from the shared lists; and a gap round every piece of the texture layout, with a spot kept for broken edges. Joins overlap rather than cut holes, following the Field Guide's lesson of no cutting one shape with another.

## What it leaves open

- **Untested.** No probe has built a tube frame. The defaults in Measurements and the texture layout are only written, and so are the thin-part limit and the facing rule, now in the shared docs.
- **How a generator picks a version** inside the ranges, and **how a prompt is put together** from a spec and this page.
- Frames this recipe doesn't cover: the wooden hand truck, and the lawn chair with flat vinyl straps, both open in their specs.
