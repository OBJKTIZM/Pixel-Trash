# Panel box

Proposed, 2026-12-04. Part 5 of the [map](../map.md). Words are defined in [words.md](../../../docs/words.md).

This page follows the headings of the [spun profile](spun-profile.md), the first recipe page. Like it, it stays words: the code that builds throwaway models stays in the Field Guide's probes. No probe has built a panel box yet, so everything here is untested.

## What it makes

An upright box with rounded edges whose front is cut into panels, some of them doors or drawers that open, with shared details like handles, knobs and grilles placed on them. A kitchen appliance seen from across a room is mostly this: a plain box, and the lines on its front.

It carries two objects so far: the [refrigerator](../specs/refrigerator.md) and the [range](../specs/range.md). The map names more it could carry, from the washer to the locker. Most of their variety is how the front is cut, not the box.

## What it reads from a spec

The recipe reads only the spec's facts block, the [shared lists](../shared-lists.md) and part 3 of the map. The block's fields are explained in the [template](../specs/template.md).

| From the spec | What the recipe does with it |
|---|---|
| `recipe` | Which boxes there are and how they join (step 2) |
| `sizes` | The outside box, the edge round, and each panel's share of its face. A generated version picks inside the ranges |
| `variants` and `each variant` | Which sizes, panels and parts change, and the states to build, like closed and door open |
| `picks` and `switches` | Designs of details, like the handle, which side a door hinges on, how many burners, and things present or missing, like an oven window |
| `layout` | The front's rows and columns, top to bottom, and each panel's kind (step 4) |
| Parts and details | Doors and drawers are cut from the faces (steps 4 and 5); the rest are built apart and set where their phrase says (step 6) |
| `material` | Glass for windows and glass tops; a finish says how the surface ages |
| `damage`, `tints`, `labels` | What gets bent or broken afterward, and what the texture holds |
| `exceptions` | A spec's own hero angle or triangle budget |

## Steps

1. **Sizes.** Take the variant's sizes and work out the shares. Width, height and depth are the outside, legs and raised boxes included, with doors and handles inside the depth unless the spec says otherwise. The longest of the three gives the size class, and the class gives the side count, the triangle budget and the texture size. A part on a door that has no size of its own, like a handle on a main door that is just what's left over, is a share of the whole height or width, kept under the shortest door. *Proposed 2026-12-05, from the spec revisions.*
2. **Boxes.** Build the main box, then any others, each joined to a named face of the one before. One of three joins, named in the spec's `recipe` line:
   - **Raised slab** (the range's backguard): a thin box standing on the top face, full width, flush with the back. Its height is what the outside height leaves above the box under it, so a spec never writes the sum. The spec writes the outside height as a share above 1 of the box under it, so the slab can never shrink below nothing (the range). *Proposed 2026-12-05, from the spec revisions.*
   - **Side by side** (the early range on legs): boxes standing next to each other, flush at the back, splitting the width equally unless the spec gives a share. The taller one takes the height.
   - **On legs** (the early range): the boxes stand on four straight legs at the corners of their footprint, flush with its outside edges, as tall as the spec's leg height.
3. **Edges.** Round the edges round the top face and the upright corners by the edge round. The bottom edges stay sharp, since they meet the floor. A round gets a quarter of the class's side count, like any round part. A round under the chamfer size in Measurements is one flat bevel, its softness in the normal map. Doors and slabs round their own front edges by at most half their thickness, whatever the body's round (the refrigerator and range both broke on this). *Proposed 2026-12-05, from the spec revisions.* The inside's opening sits one door thickness in from the outside, so the spec writes the edge round as a share of the door thickness, never more than 1 (proposed 2026-12-06, from the second revision of the four fixed specs, where half the fridge's corners cut the round).
4. **Faces.** Cut the front into rows, top to bottom, as the spec's `layout` front line says, and a row into columns where it splits it, like a side by side's two doors. A panel with a size takes it, and a fixed panel without one takes the default in Measurements; doors and drawers without one share what is left equally. Where every panel has a size, what is left becomes a plain strip at the top of the front, which carries the knobs when they sit along the front. Where two or more panels in one face are shares with ranges, the spec checks them together: at their high ends they must still leave the toe kick and a strip deep enough for the knobs. *Proposed 2026-12-06, from the range's revision for outline editing.* The strip must hold a knob plus the edge round above it, since a round eats the strip under it (proposed 2026-12-06, from the second revision of the four fixed specs). Each panel is one of five:
   - **Side door:** hinged on its back edge, on the side the hinge pick names, or on the outside edge when two doors meet in the middle.
   - **Drop-down door:** hinged along its bottom edge, like an oven door.
   - **Lift-up lid:** hinged along its back edge, on a top face.
   - **Drawer:** slides straight out.
   - **Fixed panel:** never opens, like a control strip, toe grille or toe kick. It is a line in the normal map, unless its phrase says it is recessed or raised; then it steps by the depth in Measurements.

   Doors, drawers and lids are separate slabs laid on the face, a gap apart, with the box face behind each gap printed dark, and each door's own edges darkened too, so the seam reads as one thin dark line from above and from the side, even where a door stands proud (agreed 2026-12-05, from the probe reports). A door's edge reads dark only as far as the gap is wide; the rest of its round and its flat sides keep the door's color, so a door up close has no heavy dark frame and no dark stripe down its side (agreed 2026-12-06, from the lighter rebuild of the ten revised specs, first proposed from the second revision of the four fixed specs). The panel kinds are the words the layout's front line uses; the joins are the spec's `recipe` line, `joins`, in the words of the [shared lists](../shared-lists.md#recipes) (agreed 2026-12-04, format 5).
5. **Openings.** A state that opens opens only the panels it names, or the largest door when it names none; equal doors open together. Side doors and lids swing to 90 degrees, drop-down doors fall flat, and drawers pull out two thirds of their depth. Only then is the inside built: a box one door thickness in from the outside, its shelves or racks spaced evenly up it, and the back of each open door with its gasket and bins. Closed, the inside isn't modeled; a door window shows a texture of it.
6. **Details.** Build each shared detail from its design in the shared lists and set it where its phrase says. Where a phrase gives only the panel:
   - **Handles** sit on a door's opening edge, upright, their middle at hand height when the door reaches it, otherwise at the door's middle. On a drop-down door or a drawer, they run across the top.
   - **Counted details**, like burners or knobs, split their face into equal cells, one centered in each: four burners in a square, six in two rows of three, knobs in one row.
   - **Grilles, grates, coils and racks** are see-through panels, by the rule in map part 3.
7. **Texture layout.** The front's panels take the top half of the sheet, where badges, labels and most wear are seen. The sides and top share a quarter, and the back, bottom, inside, door backs and small parts share the last quarter. The inside's spot is kept closed too, so any look works on any state. Every damage keeps this layout.
8. **Damage.** Only after the whole model is built: move its points, adding cuts across a flat face where a dent or fold needs them, and keep every piece on its spot of the sheet. Doors are their own slabs, so they bend or come off apart from the box. How far each damage goes is in the spec's Goes together.

## Measurements

| Measurement | Where it comes from |
|---|---|
| Width, height and depth | The spec's anchors and ranges, outside, legs and raised boxes included |
| Edge round | The spec |
| Each panel's height or width | The spec, as shares of a size; doors and drawers without one share what is left. A panel whose line should be dragged on the model needs a share with a range: one without a range moves only with the box (proposed 2026-12-06, from the range and refrigerator revisions) |
| A fixed panel's height, when the spec has none | 80 mm, like a toe kick |
| Door thickness | The spec; 40 mm when it has none, 20 mm for a drawer front |
| Leg height | The spec; a variant adds it as its own size |
| A raised slab's height | What the outside height leaves above the box under it |
| A raised slab's depth | 0.1 of the depth |
| Gap round a door, drawer or lid | 4 mm |
| A fixed panel's step, recessed or raised | Half its own height, at most 50 mm |
| Chamfer size: a round smaller than this is one bevel | 10 mm |
| Legs | 40 mm across, square, or round with the side count of thin rods |
| Handle | Stands 50 mm off its door; middle at 1,050 mm from the floor |
| Door window height | Half its door's height; its width is the spec's |
| Shelves and racks | About one every 300 mm of inside height |
| How far a drawer pulls out | Two thirds of its depth |
| Sides, triangles and texture | The size class in the shared lists; a spec's exception overrides them |
| Front, pivot, hero angle, camera | The shared lists and map part 3 |

Every number this recipe gives is a proposed default and unchecked: a starting guess from photos, for a probe to test. A spec overrides one only when it must.

## Style rules

The rules in [map part 3](../map.md#3-specs) and the [shared lists](../shared-lists.md) hold here and aren't repeated. The ones a panel box meets every time: the front is the face with the doors, and the pivot sits on the floor at the middle of the footprint, under the legs when it has them; outline in the mesh, slots and ribs in the normal map, badges in the texture; every outside face finished, the bottom included, since a dumped appliance is often seen tipped over; insides only when an open state shows them; grilles, coils and racks as see-through panels; a door window over a texture of the inside; and wear where its cause acts, like rust climbing from the bottom of a box left standing in wet ground.

## What it leaves open

- **Untested.** Every step and number here is only written. A probe of the top freezer and the early range on legs would test both joins, side and drop-down doors, and the leftover rule.
- **One edge round for all edges.** A 1950s fridge has a soft top and nearly square corners. A size for each edge waits for a third spec that needs it.
- **How many details, and where,** beyond a grid of equal cells, like a griddle in the middle of six burners.
- **How a generator picks a version** inside the ranges, and **how a prompt is put together** from a spec and this page.
- A pick that sets a size, and looks, open where they live. Angles are sizes in degrees (format 6), and how far each damage goes is in the shared lists.
