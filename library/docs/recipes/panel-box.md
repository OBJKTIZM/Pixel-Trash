# Panel box

Part 5 of the [map](../map.md). Words are defined in [words.md](../../../docs/words.md). Agreed unless marked *(proposed)* or *(open)*. What every model shares, like triangle steps, piece names, texture layout and damage, is in the [builder notes](../builder-notes.md).

## What it makes

An upright box with rounded edges whose front is cut into panels, some of them doors or drawers that open, with shared details like handles, knobs and grilles placed on them. A kitchen appliance seen from across a room is mostly this: a plain box, and the lines on its front. It carries the [refrigerator](../specs/refrigerator.md) and the [range](../specs/range.md), and could also carry the washer, dryer, dishwasher, microwave, filing cabinet and locker. *(proposed)* Most of their variety is how the front is cut, not the box.

## What the spec writes

- **Recipe line:** `joins`, the ways boxes join in step 2: `none`, `raised slab`, `side by side` or `on legs`, in the shared lists' [words](../shared-lists.md#recipes). A list where several hold, like the early range's `[side by side, on legs]`.
- **Layout line `front`:** the front, row by row from the top, with each panel's kind from step 4, like `front: freezer side door over fresh food side door, hinged right`. A panel box's doors and drawers take their piece names from this line (`freezer door`). *(proposed)*
- **Front.** The front is the face with the doors. *(proposed)*
- **Outside sizes.** Width, height and depth are the outside, legs and raised boxes included, with doors and handles inside the depth unless the spec says otherwise. *(proposed)*
- **Raised slab.** The spec writes the outside height as a share above 1 of the box under it, so the slab is what is left above and never shrinks below nothing. The spec never writes the sum.
- **Door rounds.** Doors and slabs round their own front edges by at most half their thickness, whatever the body's round.
- **Edge round.** The body's edge round is a share of the door thickness, never more than 1, since the inside's opening sits one door thickness in from the outside. *(proposed)*
- **Panels.** Each panel's height or width is a share of a size. A panel whose line should be dragged on the model needs a share with a range; one without a range moves only with the box.
- **Shares checked together.** Where two or more panels in one face are shares with ranges, the spec checks them together: at their high ends they still leave the toe kick and a top strip deep enough for the knobs. That strip holds a knob plus the edge round above it, since a round eats the strip under it.
- **Leftovers.** A part on a door that has no size of its own, like a handle on a main door that is just what's left over, is a share of the whole height or width, kept under the shortest door. *(proposed)*
- **Damage.** A door hanging off one hinge is damage, snapped at the other hinge, not a state or a pose.

## Build steps

1. **Boxes.** Build the main box, then any others, each joined to a named face of the one before. The pivot sits on the floor at the middle of the footprint, under the legs when it has them.
   - **Raised slab** (the range's backguard): a thin box standing on the top face, full width, flush with the back.
   - **Side by side** (the early range): boxes standing next to each other, flush at the back, splitting the width equally unless the spec gives a share. The taller one takes the height.
   - **On legs** (the early range): the boxes stand on four straight legs at the corners of their footprint, flush with its outside edges, as tall as the spec's leg height, a size the variant on legs adds as its own.
2. **Edges.** Round the edges round the top face and the upright corners by the edge round. The bottom edges stay sharp, since they meet the floor. A round gets a quarter of the class's side count, like any round part; a round under the chamfer size in Defaults is one flat bevel. Its softness goes in the normal map. *(proposed)*
3. **Faces.** Cut the front into rows, top to bottom, as the `front` line says, and a row into columns where it splits it, like a side by side's two doors. A panel with a size takes it, and a fixed panel without one takes the default height; doors and drawers without one share what is left equally. Where every panel has a size, what is left becomes a plain strip at the top of the front, which carries the knobs when they sit along the front. Each panel is one of five:
   - **Side door:** hinged on its back edge, on the side the hinge pick names, or on the outside edge when two doors meet in the middle.
   - **Drop-down door:** hinged along its bottom edge, like an oven door.
   - **Lift-up lid:** hinged along its back edge, on a top face. *(proposed)*
   - **Drawer:** slides straight out.
   - **Fixed panel:** never opens, like a control strip, toe grille or toe kick. A phrase that says it is recessed or raised steps it by the depth in Defaults. Otherwise it is a line in the normal map. *(proposed)*

   Doors, drawers and lids are separate slabs laid on the face, a gap apart, with the box face behind each gap printed dark, and each door's own edges darkened too, so the seam reads as one thin dark line from above and from the side. A door's edge reads dark only as far as the gap is wide; the rest of its round and its flat sides keep the door's color.
4. **Openings.** A state that opens opens only the panels it names, or the largest door when it names none; equal doors open together. Side doors swing to the spec's angle size, 90 degrees when it has none, and drop-down doors fall flat. Only then is the inside built: a box one door thickness in from the outside, its shelves or racks spaced evenly up it, and the back of each open door with its gasket and bins. Closed, the inside isn't modeled; a door window shows a texture of it.
   - Lift-up lids swing like side doors, and drawers pull out two thirds of their depth. *(proposed)*
5. **Details.** Build each shared detail from its design and set it where its phrase says. Where a phrase gives only the panel:
   - **Handles** sit on a door's opening edge, upright, their middle at hand height when the door reaches it, otherwise at the door's middle. On a drop-down door or a drawer, they run across the top.
   - **Counted details**, like burners or knobs, split their face into equal cells, one centered in each: four burners in a square, six in two rows of three, knobs in one row. A row of knobs splits either side of a clock or timer in its middle, the odd one on the right.
6. **Texture layout.** The front's panels take the top half of the sheet, where badges, labels and most wear are seen. The sides and top share a quarter, and the back, bottom, inside, door backs and small parts share the last quarter. The inside's spot is kept closed too, so any look works on any state.
   - Wear sits where its cause acts, like rust climbing from the bottom of a box left standing in wet ground. *(proposed)*
7. **Damage.** Add cuts across a flat face where a dent or fold needs them. Doors are their own slabs, so they bend or come off apart from the box.

## Appliance details

Shared details only appliances use. The handle and knob are in the [shared lists](../shared-lists.md#shared-details). Default sizes are unchecked, from general knowledge; a spec gives its own size only when it differs.

| Detail | Designs |
|---|---|
| Door gasket | A rubber strip round a door's inside edge |
| Hinge cover | A small cap at a door's top and bottom corners |
| Toe grille | A slotted strip across the bottom of the front |
| Condenser coil | A wire grid on the back, or under the body. Drawn as see-through mesh; the spec gives its size as shares of the back. *(proposed)* |
| Burner | A gas ring under a grate, or a coil element over a drip pan, 120 to 230 mm |
| Door window | Dark glass over a texture of the inside. The inside is modeled only when the door is open |
| Oven rack | A wire shelf, drawn as see-through mesh |

## Defaults

Every number here is a working guess from photos, and a spec overrides one only when it must. *(proposed)*

| Default | Value | Status |
|---|---|---|
| A fixed panel's height, when the spec has none | 80 mm, like a toe kick | Built in a probe |
| Door thickness, when the spec has none | 40 mm; 20 mm for a drawer front | Built in a probe |
| A raised slab's depth | 0.1 of the depth | Built in a probe |
| Gap round a door, drawer or lid | 4 mm | Built in a probe |
| A fixed panel's step, recessed or raised | Half its own height, at most 50 mm | Built in a probe |
| Chamfer size: a round smaller than this is one bevel | 10 mm | Built in a probe |
| Legs | 40 mm across, square, or round with the side count of thin rods | Built in a probe |
| Handle height | Middle at 1,050 mm from the floor | Built in a probe |
| Door window height | Half its door's height; its width is the spec's | Built in a probe |
| Shelves and racks | About one every 300 mm of inside height | Built in a probe |
| How far a drawer pulls out | Two thirds of its depth | Built in a probe |

## Open

- **One edge round for all edges.** A 1950s fridge has a soft top and nearly square corners. A size for each edge waits for a third spec that needs it. *(open)*
- **How many details, and where,** beyond a grid of equal cells, like a griddle in the middle of six burners. *(open)*
- **The front line as English.** Builds split it on "over", "beside" and "side by side"; a fixed pattern would save each build from guessing. *(open)*
- **Crushing a large box.** The shared crushed numbers read as written for cans. How far a large box crushes, and from which side, isn't a can's pinch. *(open)*
- **A pick that sets a size.** *(open)*
