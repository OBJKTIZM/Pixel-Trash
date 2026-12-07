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
| Cork | Crumbles, splits along its length | Darkens, dries, crumbles at the edges | No | Yes | Yes |
| Wax | Cracks and chips off in flakes | Dulls, crazes, holds dust | No | Melts | Yes |

Cast iron (from the range) and woven plastic (from the sandbag) were agreed 2026-12-04. Cork and wax came with the beer bottle's closures. *Proposed 2026-12-05.*

Glass always gets its own material, because it is see-through and drawn differently. Its inner wall shows through, so a glass object is modeled inside as well (from the beer bottle, 2026-12-04). Glass comes on top of the one material, so a labeled bottle has glass plus one opaque material for its labels and cap. A glass object may use 1.75 times its class's triangles, for the inside and its labels' plain backs (agreed 2026-12-05, from the beer bottle probe). A label on glass is made from the glass's own faces, with a plain back: see [Labels](#labels) (proposed 2026-12-05).

## Size classes

Defaults by the longest side. A spec takes its class's defaults unless it lists an exception.

| Class | Longest side | Triangles | Texture | Sides on round parts | Judged at |
|---|---|---|---|---|---|
| Tiny | Up to 5 cm | 20 to 100 | 128 | 6 to 8 | Arm's length, 0.6 m |
| Small | Up to 30 cm | 100 to 300 | 512 | 10 to 16 | Arm's length, 0.6 m |
| Medium | Up to 1.5 m | 300 to 1,500 | 1024 | 12 to 16 | 2 m |
| Large | Up to 3 m | 500 to 3,000 | 2048 | 16 to 24 | 3 m |
| Huge | Over 3 m | Open | Open | Open | Open |

Defaults for every class:

- One material and one texture set. Glass is the exception, and so are see-through panels, like wire mesh or webbing: they take their own material, so the rest of the object isn't drawn see-through (agreed 2026-12-04, from the tube frame recipe).
- Sides on round parts go by the part's own thickness. The table gives the main round parts; thin tubes and rods take 6 (agreed 2026-12-04, from the shopping cart). A spun profile keeps one side count from foot to top, so its rings join (proposed 2026-12-04, from the beer bottle probe).
- A part thinner than about 3 mm for each meter of its class's judging distance, about 2 mm at arm's length or 6 mm at 2 m, is drawn in the texture, not the mesh: about three pixels on the shared camera (agreed 2026-12-04, from the tube frame recipe). The rule is for thin things like rods, wire and tabs. A sheet that has its own size, like cardboard, keeps its thickness in the mesh (agreed 2026-12-05, from the cardboard box and drink can probes).
- A closure, like a cap, cork, foil or wax, or a bag's tie or knot (agreed 2026-12-06, from the re-probe of the six older specs), counts its triangles apart from its object's, with a tiny object's budget: up to 100. Its object keeps its whole class budget for itself (agreed 2026-12-06, from the closures probe, where the corked and waxed bottles went over).
- Damaged models may use up to twice the top of their class's triangle range. *Proposed 2026-12-04, from the cardboard box probe.*
- The lower end of a triangle range is a guide, not a rule: a flat or simple object may come in under it, and needs no exception. One with no triangle steps just shows its count. *Proposed 2026-12-04, from the cardboard box probe; agreed 2026-12-06, from the re-probe of the six older specs.*
- Hero angle: turn 20, tilt 30. A spec stores its own only when another angle reads better. The turn goes toward +X.
- Camera for the judging distances: 60° vertical field of view, on a 1920 by 1080 frame. *Proposed 2026-12-04, from the drink can probe.*
- A round part's diameter is measured at the corners of its polygon, so the model's widest point matches the real size. *Proposed 2026-12-04, from the drink can probe.*

All of these are working guesses. The class limits come from a Field Guide guess, and the triangle ranges are set lower than the Field Guide's (tiny 50 to 150, small 150 to 500), because the drink can came out at about 150 and measured packs put small props near 100. Large objects are in the library at any size ([catalog.md](catalog.md)). The large budget and the split at 3 m came from the refrigerator, and were agreed as working guesses on 2026-12-04: one budget from 1.5 m to any size was too wide. Huge objects, like a car shell or an aircraft wing piece, are still open. Small objects take 10 to 16 sides, not a fixed 12, so they have room for triangle steps (agreed 2026-12-06, from the probes' triangle steps). They are built at 12, and the steps move from there (agreed 2026-12-06, from the re-probe of the four fixed specs).

## Triangle steps

*Proposed 2026-12-05, from the specs backlog, for the browser's triangle slider.* How a model gets fewer or more triangles and still reads as the same object. The recipe builds the model again at the new count, one step at a time; it never thins a finished mesh automatically, since a model made for a low count beats a reduced one at the same count (the Field Guide's lessons: why not auto-decimate, silhouette first, drop small parts first).

The slider starts at the model as built, which is the spec's default, and runs across the size class's triangle range. A spec's triangle exception moves both ends. The bottom of a range is a guide, not a rule, so the slider may go below it, marked as under the range, but never past what can't go. *Agreed 2026-12-06, from the probes' triangle steps.* Each step is a whole change, so the model never shows a half-made state.

**Going down, in this order:**

1. Small parts and fixed details that aren't must-haves move into the texture and normal map: rivets, screws, valves, small knobs. A moved piece is printed over the part it sits on, like a valve on its tire, so the texture layout never changes for it. *Agreed 2026-12-06, from the probes' triangle steps.*
2. Rings that only smooth a curve drop. Rings that make the outline, are named in the spec, or hold a seam, a label edge or a fold stay.
3. Small round parts, like tubes, wheels and handles, drop to the fewest sides that still look round: 6. A wheel that is a must-have, like a cart's caster, counts as a main round part instead, under step 6. *Agreed 2026-12-06, from the probes' triangle steps.*
4. Insides that show through glass or an opening drop to their fewest rings. A label's plain back, seen through the glass, counts as part of the inside: it loses rings with it, but never goes. *Agreed 2026-12-06, from the probes' triangle steps.*
5. Rounded edges lose pieces a step at a time: four, then three, then two, then one flat bevel, then a hard edge with the round in the normal map. *Agreed 2026-12-06, from the re-probe of the four fixed specs; the three-piece step agreed 2026-12-06, from the lighter rebuild of the ten revised specs, where four to two was a big jump on a large fridge and a panel box's quarter of 12 fell between them.*
6. The main round parts drop sides, never below the class's lowest count (6 for tiny objects).

**Never goes:** the outline, the must-haves, each named part (one that moves into the texture keeps its name, so a click still finds it), the texture layout, and what a label, seam or fold needs to sit on.

**Going up** runs the same steps backwards: more sides on the main round parts up to the class's top count, rounded edges, smoother curves, and small parts modeled. It stops at the top of the class's range, or at twice the top for damaged models. A step up that would pass the top is skipped, and the smaller steps after it are still tried. *Agreed 2026-12-06, from the re-probe of the four fixed specs.* The top is a ceiling, not a target: an object with nothing left to add, like a large fridge with no round parts, stops below it and needs no exception (agreed 2026-12-06, from the lighter rebuild of the ten revised specs).

How far each step up goes: *Agreed 2026-12-06, from the probes' triangle steps.*
- The main round parts go to the class's top side count in one step.
- Small round parts go back to 12 sides. Thin tubes and rods stay at 6: going up, a tube frame gains bend pieces, not sides (agreed 2026-12-06, from the re-probe of the six older specs).
- A smoother curve gets one ring on each side of its middle.

**Two limits:** *Agreed 2026-12-06, from the probes' triangle steps.*
- A closure, like a cap or cork, takes no steps of its own. It is built within its own budget, and follows its object's side count, so their edges meet. *Agreed 2026-12-06, from the re-probe of the four fixed specs.*
- Where a spec's exception puts something in the texture, like the paint can's lid groove, it stays there at every step: a step up never models it.

A recipe page lists its own order only where it differs from this one.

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
| folded sheet | style | regular slotted, half slotted, telescope, tray, mailer, tuck end, gable top, brick, square bottom bag |

The folded sheet's style words were agreed 2026-12-05; their trade codes, like FEFCO 0201, are on its [page](recipes/folded-sheet.md). A choice takes one word, or a list of them where several hold at once, like an early range's `joins: [side by side, on legs]`. A variant can change a choice: `recipe: {joins: [raised slab]}`.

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
| Handle | Latch (to about 1960), bar, full-length pull, recessed grip. A bar or pull is a share of the door it sits on, never longer; default 25 mm thick, standing 50 mm off |
| Door gasket | A rubber strip round a door's inside edge |
| Hinge cover | A small cap at a door's top and bottom corners |
| Toe grille | A slotted strip across the bottom of the front |
| Condenser coil | A wire grid on the back, or under the body. Drawn as see-through mesh; the spec gives its size as shares of the back. *Proposed 2026-12-05, from the refrigerator revision* |
| Caster | A small wheel in a fork, swiveling or fixed, 100 to 152 mm. Default 127 mm; the fork's top sits about 1.3 wheel diameters off the ground. Its top plate is no wider than its fork, and on a still model a swiveling caster trails, as if last pushed toward its object's front (both proposed 2026-12-06, from the cart and hand truck in the lighter rebuild) |
| Wheel | A tire on a hub, on an axle; pneumatic or solid; 150 to 410 mm. Default 254 mm; the hub is about 40% of the diameter. A pneumatic tire is round in section with a valve; a solid one is squarer and narrower |
| Knob | A round or fluted grip on a short shaft, 30 to 65 mm. Default 40 mm, about half as deep as wide. A row of knobs splits either side of a clock or timer in its middle, the odd one on the right (proposed 2026-12-06, from the second revision of the four fixed specs) |
| Burner | A gas ring under a grate, or a coil element over a drip pan, 120 to 230 mm |
| Door window | Dark glass over a texture of the inside. The inside is modeled only when the door is open |
| Oven rack | A wire shelf, drawn as see-through mesh |

Wheel, knob, burner, door window and oven rack were agreed 2026-12-04, from the range and hand truck. Default sizes for handles, casters, wheels and knobs were agreed 2026-12-05, from the probe reports, since every build guessed them; the values are unchecked, from general knowledge. A spec gives its own size only when it differs.

## Labels

*Proposed 2026-12-05, from the specs backlog: the bottle's label glitched against its surface.* How a label is modeled and placed, for every object that has one. A label here is print that names or sells the object: a paper or film label, a sticker, a stamp, or ink printed straight on.

**On anything opaque** (cans, boxes, caps, painted steel, film bags), a label is only print in the color texture. It adds no faces. A paper label on a steel can shows its edges as a thin tone line, and peeling or torn labels go in the texture and normal map.

**On glass and other see-through surfaces**, a label can't be print, since glass has no print of its own. It is made from the bottle's own outer faces where it covers them: those faces take the opaque material, and the glass shows everywhere else. Nothing sits on top of anything, so the two surfaces can't fight over which one shows, which is what made the bottle's label flicker. The label's faces are seen from both sides, since its back shows through the glass on the far side, and the back is plain paper color.

**How it wraps.** A label lies only where paper can: on a straight body or a cone, never across a ring where the outline bends, like the shoulder. A wrap runs all the way round with its seam at the back. A front label runs part of the way round, centered on the front.

**Where its edges fall.** The top and bottom edges are rings added for the label, so they lie straight; they aren't counted in a spun profile's `rings`. The side edges fall on the nearest side edges of the round body. A shape finer than that, like rounded corners or a neck label's curved edge, is printed inside those faces, with the leftover corners in the glass's color as it reads from a distance.

**What a spec writes.** Each label is a fixed detail phrase saying where it sits: its band as shares of the height or of the part it's on, and how far round in degrees, 360 for a wrap, like `body label, from 0.2 to 0.6 of the height, 220 degrees round`. A seal over the top, like foil or wax, is a closure, not a label (the bottle's cap variants). Foil follows the label rule; a thick covering, like wax, pushes the bottle's own faces out by its thickness, and the glass under it is left out. *Proposed 2026-12-05, from the beer bottle's closures.* More widely, faces wholly hidden by a closure, or by anything opaque that wraps all the way round, are left out: under a crown cap, the lip's side, the top and the bore. *Proposed 2026-12-06, from the closures probe.*

## Colors by era

Proposed 2026-12-04, from the refrigerator and range. Unchecked: general knowledge. Painted appliances take their era's colors as tints.

- 1950s: pastels
- 1960s and 1970s: coppertone, harvest gold, avocado
- 1980s: almond
- Throughout: white, and black on some

## Damage shapes

Names specs pick from, so the same damage has the same name everywhere. The material decides how it looks.

How far each one goes, so every build doesn't guess. *Agreed 2026-12-05, from the probe reports.* Damage has to read as damage from the hero angle: a sharp kink or a torn edge reads, while a smooth, even bend looks like a design. A spec gives its own numbers only when its object differs, and says which part takes the damage when there is a choice. Where a piece comes off, it is left out of the model; where it falls is the scene builder's. The numbers come from what the probes built and judged readable; shapes no probe built yet are marked guesses.

| Damage | How far it goes |
|---|---|
| Dented | One to three dents, each about a fifth of the face across, pressed in about a tenth of that. *Guess* |
| Chipped | A lip or corner knocked off, up to a third of its ring or edge, with a flat break across the material's thickness |
| Crushed from the side | The middle squeezed to 40 to 60% across, bulging 15 to 20% the other way, with extra rings to bend; seams and rims stay stiff |
| Crushed end-on | The height down to about half, the wall folded into two or three rings of creases. *Guess* |
| Flattened | Down to about a fifth of the height, about 1.3 times as wide; a neck or handle lies out to one side |
| Sagged | The top bows in by about 8% of its width, the sides belly out by about 4% |
| Bent | One sharp kink in one part, about 30°, where it shows from the hero angle and isn't edge-on to it; not both sides of a frame together |
| Torn | Holes with ragged edges, a few pieces hanging by one end; on mesh or webbing, a few straps gone and some hanging |
| Cracked | One to three cracks in the texture and normal map, running from an edge; the outline is whole |
| Shattered | Glass only: the top or a side gone to the break, jagged, with a few shards in the model |
| Snapped | A part broken off at its join or one hinge, hanging or gone; the break face is flat across |
| Shot | A few round holes, dented in on the way in; on steel, torn out on the far side. *Guess* |
| Melted | Down to under half the height, the base spreading into an uneven skirt. Thin film gets a few holes with beaded edges; a sack of something that holds its shape, like sand, sinks only a little. *Proposed 2026-12-05, from the soft lump revision: the trash bag probe built no holes, while the recipe gives beaded holes* |
| Deflated | One tire: the rim drops about 20 mm, the tire's bottom goes flat and about 60% wider; the object stays upright |

Open: the crushed numbers read as written for cans. How far a large box crushes, and from which side, isn't a can's pinch (from the range's second revision, 2026-12-06).

Chipped (a lip or corner knocked off) came from the beer bottle, and sagged (bent by wet) from the cardboard box, both 2026-12-04. Deflated (a tire gone flat), from the hand truck, was agreed the same day. A door hanging off one hinge is damage, snapped at the other hinge, not a state or a pose (agreed 2026-12-04, from the panel box recipe).
