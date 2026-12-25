# Shared lists

Part 4 of the [map](map.md). Words are defined in [words.md](../../docs/words.md). Agreed unless marked *(proposed)* or *(open)*.

Specs pick values from these lists instead of writing them out. What a material does, or what a size class costs, is written once here and holds for every object. A spec only notes where an object breaks the default.

The lists grow as specs need them. Looks and places are still to write. *(open)*

## Materials

How each material breaks and ages. A spec names its materials, and these come with them.

| Material | Breaks by | Ages by | Rusts | Burns | Floats |
|---|---|---|---|---|---|
| Aluminum | Dents, crumples, tears with sharp edges | Dulls, gray bloom, pits; paint fades and scratches | No | No | Hollow and sealed, yes |
| Steel | Dents and bends, holds its shape | Rust from seams, edges and scratches, streaks running down | Yes | No | No |
| Cardboard | Folds, tears, sags when wet | Darkens, swells, stains | No | Yes | Briefly |
| Coated board | Folds, creases, tears; doesn't swell or sag | Paperboard with a plastic coat, like a milk carton: the coat fades, scuffs and peels in patches; water soaks in only at raw edges, which darken and split | No | Yes | Yes |
| Paper | Crumples, tears | Yellows, curls, goes soft | No | Yes | Briefly |
| Hard plastic | Cracks, snaps, crushes | Fades, chalks, goes brittle | No | Melts | Often |
| Plastic film | Crumples, stretches, tears | Fades, clouds, holds dirt, goes brittle in sun | No | Melts | Yes |
| Glass | Cracks, shatters into shards | Frosts, takes a dirt film | No | No | No |
| Wood | Splits, splinters, snaps | Grays, cracks, rots, grows moss | No | Yes | Yes |
| Fabric | Tears, frays | Fades, stains, mildews | No | Yes | Until soaked |
| Rubber | Splits, cracks | Cracks, chalks, hardens | No | Yes | Some |
| Cast iron | Cracks and snaps; doesn't bend | Rusts all over, then flakes | Yes | No | No |
| Woven plastic | Frays at cut edges, tears along the weave, splits at seams | Fades, goes brittle in sun, shreds into threads | No | Melts | Some |
| Cork | Crumbles, splits along its length | Darkens, dries, crumbles at the edges | No | Yes | Yes |
| Wax | Cracks and chips off in flakes | Dulls, crazes, holds dust | No | Melts | Yes |
| Foam | Crumbles, tears | Yellows, then browns and goes powdery | No | Yes | Yes |
| Vinyl | Splits, cracks, peels from its cloth backing | Fades, goes sticky then brittle, cracks in a web, flakes off in patches | No | Melts | Some |

## Size classes

Defaults by the longest side. A spec takes its class's defaults unless it lists an exception.

| Class | Longest side | Triangles | Texture | Sides on round parts | Judged at |
|---|---|---|---|---|---|
| Tiny | Up to 5 cm | 20 to 100 | 128 | 6 to 8 | Arm's length, 0.6 m |
| Small | Up to 30 cm | 100 to 300 | 512 | 10 to 16, built at 12 | Arm's length, 0.6 m |
| Medium | Up to 1.5 m | 200 to 1,500 | 1024 | 12 to 16 | 2 m |
| Large | Up to 3 m | 500 to 3,000 | 2048 | 16 to 24 | 3 m |
| Huge | Over 3 m | Open | Open | Open | Open |

The limits are working guesses. The tiny, small and medium budgets are *(proposed)*; the large one, and medium's bottom of 200, are agreed as working guesses. Huge objects, like a car shell or an aircraft wing piece, are *(open)*.

Defaults for every class:

- One material and one texture set. Glass and see-through panels, like wire mesh or webbing, take their own material, so the rest of the object isn't drawn see-through.
- A glass object may use 1.75 times its class's triangles, for its inside and its labels' plain backs.
- Sides on round parts go by the part's own thickness. The table gives the main round parts; thin tubes and rods take 6.
- A part thinner than about 3 mm for each meter of its class's judging distance (about 2 mm at arm's length, 6 mm at 2 m) is drawn in the texture, not the mesh. This is for thin things like rods, wire and tabs: a sheet with its own size, like cardboard, keeps its thickness in the mesh.
- A closure, like a cap, cork, foil or wax, or a bag's tie or knot, counts its triangles apart from its object's, with a tiny object's budget: up to 100. Its object keeps its whole class budget.
- Damaged models may use up to twice the top of their class's triangle range.
- A triangle range is a guide both ways. A flat or simple object may come in under the bottom, and one with nothing left to add stops below the top. Neither needs an exception.
- Hero angle: turn 20, tilt 30, turning toward +X. A spec stores its own only when another angle reads better.

## Triangle steps

The browser can step a model down to fewer triangles or up to more. Each step is the model built again, never a finished mesh thinned out; how the builder does it is in the [builder notes](builder-notes.md). A model starts at its count as built from the spec's defaults. What a spec writer needs:

1. A spec's triangle exception sets both ends of its range.
2. The range is a guide both ways (Size classes above).
3. The outline, the must-haves, the named parts, the texture layout, and what a label, seam or fold sits on never go. So anything that must stay modeled at every count is a must-have or a named part, and rings that make the outline or hold a seam, a label edge or a fold are named in the Shape prose. *(proposed)*
4. A wheel that is a must-have, like a cart's caster, keeps its sides like a main round part.
5. What a spec's exception puts in the texture stays there at every step.
6. A closure takes no steps of its own.

## Complexity

How much an object can vary. A spec names its complexity, so nobody expects controls it can't have.

| Complexity | Examples | What changes | What the spec adds |
|---|---|---|---|
| Single shape | Bottle, can, box, bucket | Sizes inside ranges, and a few picks | Sizes, ranges and picks |
| Body with details | Fridge, TV, microwave, washer | Body sizes; which details, how many, which design | Where each detail sits, and the designs to pick from |
| Assembly | Bike, shopping cart, lawn chair | Mostly named variants; parts removed or swapped | How parts connect, and which sizes drive the others |
| Irregular | Crumpled bag, mattress, tarp | Very little | Hand-described shapes, chosen by a pick |

Details like knobs, handles and vents are described once and shared between objects: see Shared details below. An assembly is built from parts that are often objects themselves, like a bike wheel. *(proposed)*

## Recipes

The fixed words for a spec's `recipe` line, `{name: <recipe>, <choice>: <word>}`. What each word means is on its recipe page, in [recipes/](recipes/).

| Recipe | Choice | Words |
|---|---|---|
| spun profile | top | lid below a rim, crown finish, plug lid in a ring, closed top on an open shell, hole through the middle, lid under a clamp ring |
| soft lump | rests | standing, lying |
| panel box | joins | none, raised slab, side by side, on legs |
| tube frame | panels | see-through, solid, both, none |
| tube frame | rolls on | casters, wheels, both, nothing |
| folded sheet | style | regular slotted, half slotted, telescope, tray, mailer, tuck end, gable top, brick, square bottom bag |
| boards | nailed to | stringers, blocks |

A choice takes one word, or a list of them where several hold at once, like an early range's `joins: [side by side, on legs]`.

## Finishes

The same steel or film ages differently by its finish. When an object comes with more than one, the spec names its finish as a pick.

| Finish | Ages by |
|---|---|
| Painted | Paint chips and fades; rust starts at the chips and edges. On wood it peels and flakes instead |
| Plated | Chrome, zinc or tin stays bright until it chips; rust starts there and at welds |
| Stainless | Dulls and spots; hardly rusts |
| Enameled | Glassy and hard, hardly fades; chips at edges and knocks, and rust starts in the chips |
| Glossy | Printed film with sharp highlights; ages as its film does |
| Matte | Printed film with soft highlights; ages as its film does |

Powder coat ages like paint, so it counts as painted. So does steel printed all over, like a paint can or a bottle cap.

## Shared details

Details described once and placed on many objects. A spec names them in its loose parts or fixed details, and says where each sits.

| Detail | Designs |
|---|---|
| Handle | Latch (to about 1960), bar, full-length pull, recessed grip. A bar or pull is a share of the door it sits on, never longer; default 25 mm thick, standing 50 mm off |
| Caster | Swiveling or fixed. Single wheel: in a fork, 100 to 152 mm, default 127 mm; the fork's top sits about 1.3 wheel diameters off the ground, and its top plate is no wider than the fork. Twin wheel: 50 to 65 mm, default 50 mm; two touching wheels, each a quarter of its diameter wide, under a hood that is half a round, 2 mm clear of them, on a stem hidden in its socket *(proposed)*; its top sits about 1.2 diameters off the ground |
| Wheel | A tire on a hub, on an axle; pneumatic or solid; 150 to 410 mm. Default 254 mm; the hub is about 40% of the diameter. A pneumatic tire is round in section with a valve; a solid one is squarer and narrower |
| Knob | A round or fluted grip on a short shaft, 30 to 65 mm. Default 40 mm, about half as deep as wide, built at 8 sides *(proposed)* |

Details only appliances use, like the door gasket, toe grille, condenser coil, burner, door window and oven rack, are on the [panel box](recipes/panel-box.md) page.

Default sizes are unchecked, from general knowledge. A spec gives its own size only when it differs.

## Labels

A label is print that names or sells the object: a paper or film label, a sticker, a stamp, or ink printed straight on. *(proposed)* Raised or molded lettering, like a tire's, is relief in the normal map, not a label.

- **On anything opaque,** a label is only print in the color texture. It adds no faces. Peeling or torn labels go in the texture and normal map. *(proposed)*
- **On glass,** a label is made from the glass's own outer faces, which take the opaque material, so nothing sits on top of the glass. How is on the [spun profile](recipes/spun-profile.md) page.
- **Where it lies.** Paper, print or stencil, wherever a flat sheet could lie: on a straight body or a cone, never across a ring where the outline bends, like a shoulder. *(proposed)*
- **What a spec writes.** Each label is a fixed detail phrase saying where it sits: its band as shares of the height or of the part it's on, and how far round in degrees, 360 for a wrap, like `body label, from 0.2 to 0.6 of the height, 220 degrees round`. On a flat face, its place is shares of the face's width and height, with no degrees round; on a face lying flat, like a lid, the shares run across and back from the front edge. *(proposed)* On a soft bag, that face is the flat bag's, before it is filled.
- **One ink.** A label printed in one ink takes a `print` tint zone for its color.

## Colors by era

Painted appliances take their era's colors as tints. Unchecked, from general knowledge. *(proposed)*

- 1950s: pastels
- 1960s and 1970s: coppertone, harvest gold, avocado
- 1980s: almond
- Throughout: white, and black on some

## Damage shapes

Names specs pick from, so the same damage has the same name everywhere. The material decides how it looks.

The table says how far each one goes, so builds don't guess. Damage has to read as damage from the hero angle: a sharp kink or a torn edge reads, while a smooth, even bend looks like a design. The hero angle sees the sides nearly edge-on, so a damage on a side face reaches round onto the front or top. *(proposed)* A spec lists a damage only if it changes how the object reads from there. *(proposed)* A spec gives its own numbers only when its object differs, and says which part takes the damage when there is a choice, and what goes with a piece that comes away, like a lid's flaps when it tears off. *(proposed)* A piece that comes off is left out of the model; where it falls is the scene builder's. *Guess* marks numbers no probe has built yet.

| Damage | How far it goes |
|---|---|
| Dented | One to three dents, each about a fifth of the face across (on a round body, of its diameter), pressed in about a tenth of that. On a big plain face, like a drum's side, about three times deeper, and darkened inside. *Guess* |
| Chipped | A lip or corner knocked off, up to a third of its ring or edge, with a flat break across the material's thickness |
| Crushed from the side | The middle squeezed to 40 to 60% across, bulging 15 to 20% the other way, with extra rings to bend; seams and rims stay stiff |
| Crushed end-on | The height down to about half, the wall folded into two or three rings of creases. *Guess* |
| Flattened | Down to about a fifth of the height, about 1.3 times as wide; a neck or handle lies out to one side |
| Sagged | The top bows in by about 8% of its width, the sides belly out by about 4% |
| Bent | One sharp kink in one part, about 30°, where it shows from the hero angle and isn't edge-on to it; not both sides of a frame together. A kink that would read as a pose, like a back leaning back, turns partly sideways. *(proposed)* |
| Torn | Holes with ragged edges, a few pieces hanging by one end; on mesh or webbing, a few straps gone and some hanging |
| Cracked | One to three cracks in the texture and normal map, running from an edge; the outline is whole |
| Shattered | Glass only: the top or a side gone to the break, jagged, with a few shards in the model |
| Snapped | A part broken off at its join or one hinge, hanging or gone; the break face is flat across, but wood breaks jagged along its grain |
| Shot | A few round holes, dented in on the way in; on steel, torn out on the far side. *Guess* |
| Melted | Down to under half the height, the base spreading into an uneven skirt. Thin film gets a few holes with beaded edges; a sack of something that holds its shape, like sand, sinks only a little. *(proposed)* |
| Burned | Fire; Melted is for plastic that softens and droops. Charred black in the texture. Thin parts burn through in places and some are gone, edges eaten in by up to a third of their width; thick parts keep their outline. Wood chars and cracks, plastic slumps, and rubber, fabric and foam burn away, sometimes a whole material, like a tire's rubber; what can't burn, like a frame or a tire's bead wires and belt mesh, stays, blackened, in its own material. *Guess* |
| Rusted through | Steel only: holes where rust ate through, their edges ragged and brown; the outline stays whole. *Guess* |
| Shredded | Plastic film rotted by sun, gone to strips and holes. *Guess* |
| Deflated | One tire on a rim, since a loose tire holds no air: the rim drops about 20 mm, the tire's bottom goes flat and about 60% wider; the object stays upright |
