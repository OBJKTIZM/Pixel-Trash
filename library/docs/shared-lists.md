# Shared lists

Working draft, 2026-12-03. Everything here is proposed unless marked agreed. Part 4 of the [map](map.md). Words are defined in [words.md](../../docs/words.md).

Specs pick values from these lists instead of writing them out. What a material does, or what a size class costs, is written once here and holds for every object. A spec only notes where an object breaks the default.

The lists grow as specs need them. Eras, looks and places are still to write.

## Materials

How each material breaks and ages. A spec names its materials, and these come with them.

| Material | Breaks by | Ages by | Rusts | Burns | Floats |
|---|---|---|---|---|---|
| Aluminum | Dents, crumples, tears with sharp edges | Dulls, gray bloom, pits; paint fades and scratches | No | No | Hollow and sealed, yes |
| Steel | Dents and bends, holds its shape | Rust from seams, edges and scratches, streaks running down | Yes | No | No |
| Cardboard | Folds, tears, sags when wet | Darkens, swells, stains | No | Yes | Briefly |
| Paper | Crumples, tears | Yellows, curls, goes soft | No | Yes | Briefly |
| Hard plastic | Cracks, snaps, crushes | Fades, chalks, goes brittle | No | Melts | Often |
| Plastic film | Crumples, stretches, tears | Fades, clouds, holds dirt | No | Melts | Yes |
| Glass | Cracks, shatters into shards | Frosts, takes a dirt film | No | No | No |
| Wood | Splits, splinters, snaps | Grays, cracks, rots, grows moss | No | Yes | Yes |
| Fabric | Tears, frays | Fades, stains, mildews | No | Yes | Until soaked |
| Rubber | Splits, cracks | Cracks, chalks, hardens | No | Yes | Some |
| Cast iron | Cracks and snaps; doesn't bend | Rusts all over, then flakes | Yes | No | No |
| Woven plastic | Frays at cut edges, tears along the weave, splits at seams | Fades, goes brittle in sun, shreds into threads | No | Melts | Some |

Cast iron (from the range) and woven plastic (from the sandbag) were agreed 2026-12-04.

Glass always gets its own material, because it is see-through and drawn differently. Its inner wall shows through, so a glass object is modeled inside as well (from the beer bottle, 2026-12-04). Glass comes on top of the one material, so a labeled bottle has glass plus one opaque material for its labels and cap. A glass object may use 1.5 times its class's triangles, for the inside. A label on glass has a plain back. *Proposed 2026-12-04, from the beer bottle probe.*

## Size classes

Defaults by the longest side. A spec takes its class's defaults unless it lists an exception.

| Class | Longest side | Triangles | Texture | Sides on round parts | Judged at |
|---|---|---|---|---|---|
| Tiny | Up to 5 cm | 20 to 100 | 128 | 6 to 8 | Arm's length, 0.6 m |
| Small | Up to 30 cm | 100 to 300 | 512 | 12 | Arm's length, 0.6 m |
| Medium | Up to 1.5 m | 300 to 1,500 | 1024 | 12 to 16 | 2 m |
| Large | Up to 3 m | 500 to 3,000 | 2048 | 16 to 24 | 3 m |
| Huge | Over 3 m | Open | Open | Open | Open |

Defaults for every class:

- One material and one texture set. Glass is the exception, and so are see-through panels, like wire mesh or webbing: they take their own material, so the rest of the object isn't drawn see-through (agreed 2026-12-04, from the tube frame recipe).
- Sides on round parts go by the part's own thickness. The table gives the main round parts; thin tubes and rods take 6 (agreed 2026-12-04, from the shopping cart). A spun profile keeps one side count from foot to top, so its rings join (proposed 2026-12-04, from the beer bottle probe).
- A part thinner than about 3 mm for each meter of its class's judging distance, about 2 mm at arm's length or 6 mm at 2 m, is drawn in the texture, not the mesh: about three pixels on the shared camera (agreed 2026-12-04, from the tube frame recipe).
- Damaged models may use up to twice the top of their class's triangle range. *Proposed 2026-12-04, from the cardboard box probe.*
- The lower end of a triangle range is a guide, not a rule: a flat or simple object may come in under it. *Proposed 2026-12-04, from the cardboard box probe.*
- Hero angle: turn 20, tilt 30. A spec stores its own only when another angle reads better. The turn goes toward +X.
- Camera for the judging distances: 60° vertical field of view, on a 1920 by 1080 frame. *Proposed 2026-12-04, from the drink can probe.*
- A round part's diameter is measured at the corners of its polygon, so the model's widest point matches the real size. *Proposed 2026-12-04, from the drink can probe.*

All of these are working guesses. The class limits come from a Field Guide guess, and the triangle ranges are set lower than the Field Guide's (tiny 50 to 150, small 150 to 500), because the drink can came out at about 150 and measured packs put small props near 100. Large objects are in the library at any size ([catalog.md](catalog.md)). The large budget and the split at 3 m came from the refrigerator, and were agreed as working guesses on 2026-12-04: one budget from 1.5 m to any size was too wide. Huge objects, like a car shell or an aircraft wing piece, are still open.

## Complexity

How much an object can vary. A spec names its complexity, so nobody expects controls it can't have.

| Complexity | Examples | What changes | What the spec adds |
|---|---|---|---|
| Single shape | Bottle, can, box, bucket | Sizes inside ranges, and a few picks | Sizes, ranges and picks |
| Body with details | Fridge, TV, microwave, washer | Body sizes; which details, how many, which design | Where each detail sits, and the designs to pick from |
| Assembly | Bike, shopping cart, lawn chair | Mostly named variants; parts removed or swapped | How parts connect, and which sizes drive the others |
| Irregular | Crumpled bag, mattress, tarp | Very little | A few hand-described models |

Details like knobs, handles and vents are described once and shared between objects: see Shared details below. An assembly is built from parts that are often objects themselves, like a bike wheel.

## Recipes

The fixed words for a spec's `recipe` line, `{name: <recipe>, <choice>: <word>}`. What each word means is on its [recipe page](recipes/spun-profile.md). *Agreed 2026-12-04, from the recipe pages (format 5).*

| Recipe | Choice | Words |
|---|---|---|
| spun profile | top | lid below a rim, crown finish, plug lid in a ring, closed top on an open shell |
| soft lump | rests | standing, lying |
| panel box | joins | none, raised slab, side by side, on legs |
| tube frame | panels | see-through, solid, both, none |
| tube frame | rolls on | casters, wheels, both, nothing |
| folded sheet | style | any: a box style code, like FEFCO 0201, until the recipe has a page |

A choice takes one word, or a list of them where several hold at once, like an early range's `joins: [side by side, on legs]`. A variant can change a choice: `recipe: {joins: [raised slab]}`.

## Finishes

Agreed 2026-12-04, from the refrigerator and shopping cart. The same steel ages differently by its finish. When an object comes with more than one, the spec names its finish as a pick.

| Finish | Ages by |
|---|---|
| Painted | Paint chips and fades; rust starts at the chips and edges |
| Plated | Chrome, zinc or tin stays bright until it chips; rust starts there and at welds |
| Stainless | Dulls and spots; hardly rusts |
| Enameled | Glassy and hard, hardly fades; chips at edges and knocks, and rust starts in the chips |

Enameled was agreed 2026-12-04, from the range. Powder coat ages like paint, so it counts as painted (from the hand truck). So does steel printed all over, like a paint can or a bottle cap, and tin joins chrome and zinc as plating (agreed 2026-12-04, from the bottle cap, paint can and lawn chair).

## Shared details

Agreed 2026-12-04 as a first list, from the refrigerator and shopping cart. Details described once and placed on many objects. A spec names them in its loose parts or fixed details, and says where each sits.

| Detail | Designs |
|---|---|
| Handle | Latch (to about 1960), bar, full-length pull, recessed grip |
| Door gasket | A rubber strip round a door's inside edge |
| Hinge cover | A small cap at a door's top and bottom corners |
| Toe grille | A slotted strip across the bottom of the front |
| Condenser coil | A wire grid on the back, or under the body |
| Caster | A small wheel in a fork, swiveling or fixed, 100 to 152 mm |
| Wheel | A tire on a hub, on an axle; pneumatic or solid; 150 to 410 mm |
| Knob | A round or fluted grip on a short shaft, 30 to 65 mm |
| Burner | A gas ring under a grate, or a coil element over a drip pan, 120 to 230 mm |
| Door window | Dark glass over a texture of the inside. The inside is modeled only when the door is open |
| Oven rack | A wire shelf, drawn as see-through mesh |

Wheel, knob, burner, door window and oven rack were agreed 2026-12-04, from the range and hand truck.

## Colors by era

Proposed 2026-12-04, from the refrigerator and range. Unchecked: general knowledge. Painted appliances take their era's colors as tints.

- 1950s: pastels
- 1960s and 1970s: coppertone, harvest gold, avocado
- 1980s: almond
- Throughout: white, and black on some

## Damage shapes

Names specs pick from, so the same damage has the same name everywhere. The material decides how it looks. Open: one line per shape on how far it goes, and where it falls when it removes a piece, since every build guesses differently (from the drink can probe and the beer bottle revision, 2026-12-04).

Dented, chipped, crushed from the side, crushed end-on, flattened, sagged, bent, torn, cracked, shattered, snapped, shot, melted, deflated.

Chipped (a lip or corner knocked off) came from the beer bottle, and sagged (bent by wet) from the cardboard box, both 2026-12-04. Deflated (a tire gone flat), from the hand truck, was agreed the same day. A door hanging off one hinge is damage, snapped at the other hinge, not a state or a pose (agreed 2026-12-04, from the panel box recipe).
