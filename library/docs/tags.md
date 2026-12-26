# Tags

*(proposed)* First pass, 2026-12-09, written by AI for the owner's review. Words are defined in [words.md](../../docs/words.md).

Two tags for every object, kept here in one light list so neither [objects.md](objects.md) nor the specs grow heavier: **material** and **size class**, as [database.md](database.md) plans them. The rest, broad material, burnable, rusts and floats, are worked out from these and aren't written here.

All 20 groups, 1,717 objects. Eight knives were added on 2026-12-25 and five more objects on 2026-12-26 (the owner's asks), tagged by the same rules. Packaging was tagged first and looked over by the owner; the other 19 groups followed its rules, tagged in six batches and then made to agree with each other.

## How to read it

- **Material:** every material any of the object's versions shows, the main one first and in bold. Values come from the Materials table in [shared-lists.md](shared-lists.md), or from Proposed materials below.
- **Size:** the size class of the object's usual variant, by its longest side as the real object is: tiny up to 5 cm, small up to 30 cm, medium up to 1.5 m, large up to 3 m, huge over that.
- **Flag:** a word on why a line is uncertain. Blank lines are ones AI is fairly sure of.
- **Spec:** where an object has a spec, its material comes from the spec's own `tags` line and its size from the spec's sizes. The spec wins: when it changes, this line follows it.

Sizes here are from general knowledge, not measured. Once an object has a spec, its size class comes from the spec's sizes, as the [template](specs/template.md) says, and each variant takes its own.

## Rules that came up

*(proposed)* Picked while tagging. Each says what it settled.

### What to list

1. **The main material is the one most of the object is**, what you see and what decides how it breaks and ages. It sets the derived tags, like burnable.
2. **A laminate takes its body layer.** A juice box is paperboard, plastic and a foil layer, and it breaks and ages as coated board, so it is coated board. A juice pouch is film with foil inside, so it is plastic film, as the [chip bag](specs/chip-bag.md) already is. The foil that shows in a tear goes in the texture.
3. **Coated board where a coat keeps liquid in:** paper cups, juice boxes, takeout cartons, ice cream tubs. Plain paperboard, like a cereal box or a six pack carrier, is cardboard, with corrugated board.
4. **A part that is an object of its own stays out:** bottle cap, cork, jar lid, cup lid, drinking straw, a toilet's seat, a lamp's bulb, a houseplant's pot, a remote's batteries. They carry their own tags. A part that is only a loose part, like a screw cap on a carton or a pump on a bottle, is listed. This is how the [beer bottle](specs/beer-bottle.md) (its cap left out) and the [milk carton](specs/milk-carton.md) (its screw cap in) already work. Where the parts make the object's shape, like a bottle tree's bottles, they are listed.
5. **Labels and print stay out.** They are print in the texture, as the Labels section of the shared lists says. So does hardware too small to model, like rivets, zipper teeth and sewn buttons.
6. **Contents stay out.** A drink pack's cans, a diaper package's diapers and a first aid kit's supplies are objects of their own, or the pile builder's.
7. **Every variant's material is listed, the default's first.** A food can is steel; a sardine tin can be steel or aluminum, so it lists both. This is how the [sandbag](specs/sandbag.md) works. The [drink can](specs/drink-can.md) and [paint can](specs/paint-can.md) don't yet: their tag lines leave out a variant's material (flagged below).
8. **What counts as what.** Bamboo, wicker and pressed board (particle board, MDF, hardboard) count as wood. Bakelite, resin, rigid PVC and composites like a graphite racket count as hard plastic. Molded soft PVC, EVA and a cord's plastic jacket count as rubber; inflatable PVC and sheet flooring as vinyl. Felt, faux fur and nonwovens count as fabric. Cast bronze, gold and silver count as brass, die-cast zinc as aluminum, mortar as concrete, soap as wax.
9. **A plated metal takes its base metal.** Chrome-plated brass is brass, chromed plastic is hard plastic. The plating is its finish.
10. **Insides that show only when the object is broken open stay out:** a water heater's foam, a catalytic converter's honeycomb, a hollow door's cardboard. They go in the damaged model's texture, like the juice box's foil. Where the object is usually found showing them, they are listed: a cut cord's copper, a motor's windings seen through its vents.
11. **An animal is flesh first,** with hair, feathers or bone after it where they show. Kitchen scraps are food and yard waste is plant matter, by how they rot: a pumpkin is food, a pinecone wood.
12. **Burned, charred or melted in a name is damage already taken.** The material is the thing that burned; ash is listed only where ash itself lies.
13. **A device with a glass face is glass first,** like a phone or tablet, since the face decides how it breaks.

### How big

14. **The size class is the object as it is made, sold or used: its first state.** A bag is sized filled, as the bag specs model it. A garment, blanket, rug, tarp or cover is sized spread out or worn; a napkin, newspaper or handkerchief comes folded and is sized folded. Crumpled or heaped is a state or damage, and keeps this class, as the template says.
15. **Long flexible things** (cords, hoses, ropes, chains, belts) are sized lying loose or coiled, not stretched straight.
16. **Long stock** (boards, pipe, gutter, angle iron) is sized as sold. Cut pieces are a class smaller and flagged.
17. **One of many small loose bits** (packing peanuts, confetti, cinders) is sized as one piece; the spill is the pile builder's. A name that is itself a heap (gravel heap, ash heap) is one heap about 1 m, flagged as close to the pile builder's job.
18. **A sign or device on a post or mount is sized by itself.** The post's material is listed; its size is flagged.
19. **A named size takes its most common US size:** a 12 inch ruler, a 6 ft folding table.
20. **On the line, the strict class holds.** Just past a limit, like a ruler at 31 cm or a sauce packet at 6 cm, it takes the larger class and the flag says the smaller budget would do.
21. **One that spans two classes takes its usual variant's and is flagged.** When it gets a spec, each variant takes its own class, as the [cardboard box](specs/cardboard-box.md) and [pizza box](specs/pizza-box.md) do.

## Proposed materials

*(proposed)* For the owner to decide which join the Materials table in the shared lists. Each is already used in the tables below, and the browser's build warns about each until it joins the shared lists. Where a listed material fits closely, it was used instead and flagged *rough fit*.

| Material | Breaks by | Ages by | Rusts | Burns | Floats |
|---|---|---|---|---|---|
| Rigid foam | Snaps clean, crumbles into beads at the break, dents where pressed and stays dented | Yellows a little, goes chalky and brittle in sun, sheds beads | No | Melts, then burns | Yes |
| Glass wool | Tears and pulls apart in tufts, sags, packs flat | Yellows, darkens with dust, holds damp | No | No | Until soaked |
| Fiberglass | Cracks, holes punch through, fibers splinter at the break; doesn't dent | Gelcoat fades and chalks, crazes, then fibers show through | No | Burns with black smoke, leaves a mat of fibers | Some |
| Ceramic | Chips at rims and edges, cracks, shatters into sharp curved shards | Glaze crazes and stains in the cracks; chips show raw clay; hardly fades | No | No | No |
| Concrete | Cracks, chips at edges, breaks in chunks with rebar showing | Darkens and stains, grows moss, spalls at the surface, rust bleeds from rebar | No | No | No |
| Stone | Chips, cracks along its grain, breaks in angular chunks | Weathers soft at edges, grows lichen and moss, stains | No | No | No |
| Brick | Chips at corners, cracks, breaks at the mortar first | Fades, white salt bloom, moss in the joints | No | No | No |
| Plaster | Crumbles, cracks, breaks in powdery chunks | Stains, swells and goes soft when wet, flakes | No | No | No |
| Asphalt | Cracks in a web, crumbles at edges | Grays from black, cracks open, weeds in the cracks | No | Yes, slowly | No |
| Copper | Bends, dents and kinks; soft | Browns, then a green patina, streaks green below it | No | No | No |
| Brass | Dents and bends; cast parts crack | Darkens brown, green in recesses, bright where handled | No | No | No |
| Lead | Squashes and bends, soft; a scratch shows bright | Dull gray, a white powder bloom | No | Melts | No |
| Leather | Scuffs, tears, cracks along folds | Darkens, dries stiff and cracks, mildews when wet, keeps the shape it was used in | No | Chars slowly | Until soaked |
| Food | Squashes, tears, crumbles | Molds, browns, shrivels, then rots soft and collapses | No | Chars | Some |
| Plant matter | Snaps, tears, crumbles when dry; woven fibers fray | Browns, dries, goes brittle, rots to mulch when wet | No | Yes | Yes |
| Flesh | Tears, splits open | Bloats, rots, then dries to leathery skin over bone | No | Chars | Bloated, yes |
| Bone | Cracks, snaps, splinters | Bleaches, chalks, cracks along its length | No | Chars | No |
| Hair | Tufts pull out, mats | Mats, sheds in patches, sun-bleaches | No | Singes | Until soaked |
| Feathers | Pull out, snap at the quill, scatter | Fray, mat, fade, fall out | No | Yes | Yes |
| Soil | Crumbles, spreads, slumps when wet | Dries pale and cracks, grows weeds | No | No | No |
| Sand | Spills, slumps, holds a shape only damp | Darkens wet, crusts dry | No | No | No |
| Ash | Blows away, crumbles at a touch | Packs down and grays, goes to paste when wet | No | No | Yes |

Where each is used, by count (main in how many), with the first few objects:

- **Rigid foam** (20, main in 11): foam cup, egg carton, burger clamshell, instant noodle cup, meat tray, foam plate, food tray, foam packing block, packing peanuts, bean bag, wig head, bike helmet, ...
- **Glass wool** (3, main in 2): insulation roll, flexible duct, insulation clump
- **Ceramic** (44, main in 27): slow cooker, dinner plate, bowl, mug, teapot, cookie jar, kitchen canister, butter dish, casserole dish, table lamp, vase, garden gnome, ...
- **Concrete** (37, main in 22): garden gnome, birdbath, stone lion, fountain, concrete goose, lawn deer, roof tile, cinder block, concrete chunk, paving stone, patio slab, concrete parking stop, ...
- **Stone** (14, main in 6): pizza oven, stone lion, trophy, bench grinder, paving stone, countertop section, gravestone, memorial plaque, urn, gravel heap, rock pile, stone rubble, ...
- **Brick** (6, main in 4): brick, paving stone, brick rubble, brick wall section, chimney stack, facade piece
- **Plaster** (5, main in 5): drywall sheet, ceiling tile, statuette of a saint, plaster chunk, fallen ceiling section
- **Asphalt** (4, main in 3): roof shingle, shingle bundle, asphalt chunk, collapsed roof section
- **Copper** (27, main in 5): outdoor condenser unit, circuit board, power cord, extension cord, power strip, usb cable, coaxial cable, cable bundle, jumper cable, weathervane, coin, ammo belt, ...
- **Brass** (41, main in 19): coaxial cable, padlock, table lamp, floor lamp, oil lamp, candle holder, key ring, pocket watch, ring, necklace, bracelet, earring, ...
- **Lead** (3, main in 0): battery bank, car battery, fishing net
- **Leather** (39, main in 17): dried hide, animal pelt, leash, collar, jacket, sneaker, work boot, hiking boot, cowboy boot, dress shoe, loafer, high heel, ...
- **Fiberglass** (32, main in 8): mannequin, mannequin torso, circuit board, kiddie ride, mounted fish, fiberglass statue, combat helmet, tent, fishing rod, bow, arrow, hammer, ...
- **Food** (12, main in 12): apple core, banana peel, pizza slice, bread loaf, corn cob, orange peel, watermelon rind, french fries, hamburger, potato, rotten fruit, pumpkin
- **Plant matter** (25, main in 17): grass clippings pile, dead leaves, dead houseplant, cut branch, shrub, weed clump, holiday tree, cut flower bouquet, vine tangle, tumbleweed, bird nest, rodent nest, ...
- **Flesh** (14, main in 13): fish bones, dead rat, dead mouse, dead pigeon, dead seagull, dead fish, dead frog, dead snake, flattened roadkill, deer carcass, cattle carcass, dead raccoon, ...
- **Bone** (17, main in 13): chicken bone, eggshell, fish bones, deer carcass, cattle carcass, dead cockroach, dead armadillo, animal skull, long bone, rib cage, antler, horn, ...
- **Hair** (12, main in 2): dead rat, dead mouse, flattened roadkill, deer carcass, cattle carcass, dried hide, animal pelt, dead raccoon, dead dog, mounted deer head, makeup brush, paintbrush
- **Feathers** (7, main in 2): dead pigeon, dead seagull, feather, pillow, dreamcatcher, feather duster, arrow
- **Soil** (5, main in 3): coffee grounds, dead houseplant, weed clump, mud clod, dirt clod
- **Sand** (1, main in 1): oil dry pile
- **Ash** (5, main in 2): ash heap, cinders, smoldering embers, burn pile, burnt debris pile

**Also proposed, not applied:** *particle board.* Three batches asked for it: particle board, MDF and hardboard swell, sag and crumble when wet instead of splitting along a grain, and they are much of Furniture and Building. Rule 8 counts them as wood for now; their rows say so in the flag (*particle*, *MDF*, *pressed board*). If it joins, those rows move to it.

**Looked at and not proposed:** molded pulp (fits cardboard), plastic net (woven plastic), tube laminate (plastic film), soap (wax), shell and insect shell (bone), cobweb (fabric), coffee grounds (soil), slag (stone), cinders (ash).

## Counts

| Group | Objects | Flagged | Tiny | Small | Medium | Large | Huge |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1. Packaging | 100 | 69 | 1 | 78 | 21 | 0 | 0 |
| 2. Paper | 63 | 36 | 0 | 50 | 13 | 0 | 0 |
| 3. Organic | 59 | 43 | 2 | 29 | 25 | 3 | 0 |
| 4. Furniture | 87 | 59 | 0 | 2 | 50 | 35 | 0 |
| 5. Appliances | 83 | 64 | 0 | 14 | 63 | 6 | 0 |
| 6. Electronics | 105 | 78 | 2 | 49 | 44 | 9 | 1 |
| 7. Household | 186 | 119 | 2 | 73 | 97 | 14 | 0 |
| 8. Clothing | 85 | 57 | 3 | 41 | 40 | 1 | 0 |
| 9. Personal | 87 | 62 | 10 | 63 | 12 | 2 | 0 |
| 10. Military | 46 | 42 | 2 | 19 | 16 | 7 | 2 |
| 11. Play | 81 | 62 | 3 | 29 | 34 | 13 | 2 |
| 12. Hobby | 76 | 70 | 1 | 36 | 31 | 7 | 1 |
| 13. Tools | 155 | 97 | 1 | 44 | 92 | 16 | 2 |
| 14. Building | 115 | 100 | 4 | 15 | 47 | 43 | 6 |
| 15. Utilities | 81 | 66 | 1 | 23 | 39 | 16 | 2 |
| 16. Vehicles | 98 | 73 | 0 | 21 | 55 | 19 | 3 |
| 17. Containers | 54 | 34 | 0 | 16 | 33 | 4 | 1 |
| 18. Public | 59 | 57 | 1 | 7 | 34 | 12 | 5 |
| 19. Scrap | 53 | 44 | 9 | 23 | 11 | 4 | 6 |
| 20. Debris | 44 | 41 | 2 | 8 | 22 | 11 | 1 |
| **All** | **1717** | **1273** | **44** | **640** | **779** | **222** | **32** |

Main materials: steel 426, hard plastic 373, wood 182, fabric 134, aluminum 92, paper 73, glass 57, rubber 47, cardboard 37, plastic film 33, ceramic 27, cast iron 25, concrete 22, brass 19, plant matter 17, leather 17, vinyl 16, bone 13, flesh 13, food 12, rigid foam 11, woven plastic 10, fiberglass 8, coated board 6, foam 6, stone 6, copper 5, plaster 5, wax 4, brick 4, soil 3, asphalt 3, cork 2, hair 2, feathers 2, glass wool 2, ash 2, sand 1.

Most objects are small or medium. Large and huge gather in Furniture, Building, Public and Scrap, many of them by rules 14 and 16.

Most rows carry a flag, many only for a note on a second material, a near limit or a proposed material. The real doubts are of four kinds, and each is named in its flag:

- **Which object the name means:** water jug, drink pack, clothesline, fuse, transformer, urn; about 140 in all.
- **Which variant is the default** where the material changed over time: burger clamshell, lunchbox, bathtub, bumper.
- **Near duplicates** in [objects.md](objects.md): fish bones and fish skeleton; mud clod and dirt clod; rock pile, stone rubble and gravel heap; burn pile and burnt debris pile; storage bin and plastic tote. One name each, or say how they differ.
- **Spans two classes** (rule 21).

## Into the browser

`browser/build.py` reads this file (the browser's lane built it, 2026-12-09): every table row whose third cell is a size class gives an object, its materials with the bold one main, and its size. It warns on a name not in `objects.md` and on a material not in the shared lists, so each proposed material warns until it joins them. The flag column stays out of the browser.

Derived tags can come from the Materials table in the shared lists: burnable and floats from the main material's row, rusts if any listed material rusts.

## Open

- Which proposed materials join the shared lists, and whether particle board does.
- Whether the drink can's and paint can's tag lines should list every variant's material, by rule 7.
- Rules 14 and 16 put spread cloth and long stock a class up from how they often lie as trash. The other way, crumpled and cut, was tried in some batches and turned back for one rule.
- Which object the unclear names mean, and the near duplicates above.
- Whether tags stay in this one file, or split into one file per group.
- Which tags are required on every object (from [database.md](database.md)).

## 1. Packaging

### Drinks

| Object | Material | Size | Flag |
|---|---|---|---|
| Drink can | **aluminum** | small | Spec. Its steel variant isn't on the spec's tag line; by rule 7 it would read aluminum, steel |
| Plastic drink bottle | **hard plastic** | small | Spans: a 2 litre bottle is about 33 cm, medium |
| Water jug | **hard plastic** | medium | Which jug: taken as the 5 gallon cooler bottle, about 50 cm; a gallon water jug is the milk jug's shape |
| Beer bottle | **glass** | small | Spec |
| Wine bottle | **glass** | small | Edge: a 750 ml bottle is about 30 cm; a magnum is medium |
| Liquor bottle | **glass**, hard plastic | small | The cap can be aluminum, or a cork stopper (its own object) |
| Paper cup | **coated board** | small | |
| Plastic cup | **hard plastic** | small | |
| Foam cup | **rigid foam** | small | |
| Juice box | **coated board** | small | Laminate, rule 2; its straw is the drinking straw |
| Juice pouch | **plastic film** | small | Laminate, rule 2: reads as foil, behaves as film |
| Milk carton | **coated board**, hard plastic | small | Spec |
| Drink pack | **cardboard**, plastic film | medium | Spans: a 12 pack box or a 24 bottle case is medium, a film-wrapped six small. Which one the object means is open |
| Six pack carrier | **cardboard** | small | |
| Milk jug | **hard plastic** | small | |

### Food

| Object | Material | Size | Flag |
|---|---|---|---|
| Chip bag | **plastic film** | small | Spec |
| Candy wrapper | **plastic film**, paper, aluminum | small | Spans: a bar's wrapper is small, a twisted sweet's tiny. Paper and foil wrappers are older |
| Pizza box | **cardboard** | medium | Spec: the 10 inch box is small |
| Egg carton | **cardboard**, rigid foam, hard plastic | small | Molded pulp counts as cardboard. Edge: a dozen is about 30 cm, 18 eggs medium |
| Food can | **steel** | small | |
| Sardine tin | **steel**, aluminum | small | Many are aluminum now; steel taken as the default for its age |
| Cereal box | **cardboard**, plastic film | small | Edge: a usual box is about 30 cm, a family size medium. The film is its liner bag |
| Jam jar | **glass** | small | Rule 4: its lid is the jar lid |
| Yogurt cup | **hard plastic**, aluminum | small | The aluminum is its peel-off foil lid |
| Takeout carton | **coated board**, steel | small | The steel is its wire handle |
| Burger clamshell | **rigid foam**, cardboard | small | Which is the default: foam to about 1990, paperboard since |
| Squeeze bottle | **hard plastic** | small | |
| Ice cream tub | **coated board**, hard plastic | small | Spans: a pint or half gallon carton is coated board, a big tub hard plastic |
| Bread bag | **plastic film** | medium | Edge: a filled loaf is about 30 to 40 cm |
| Flour sack | **paper**, fabric | small | Spans: a 5 lb bag is about 28 cm, a 25 lb sack medium. Fabric for old cloth sacks |
| Instant noodle cup | **coated board**, rigid foam | small | Paper since about 2020 in the US, rigid foam before; which is the default is open |
| Mason jar | **glass** | small | Rule 4: its lid and band are the jar lid |
| Spice jar | **glass**, hard plastic | small | Many jars are all plastic |
| Bakery box | **cardboard**, plastic film | small | Edge: a cake box can be over 30 cm. The film is its window |
| Meat tray | **rigid foam**, plastic film | small | The film is its wrap |
| Dog food bag | **paper**, plastic film | medium | Big bags today are often laminated or woven plastic; paper taken as the older default |

### Tableware

| Object | Material | Size | Flag |
|---|---|---|---|
| Paper plate | **paper** | small | Thick plates are pressed board or molded pulp, nearer cardboard; coated ones coated board |
| Foam plate | **rigid foam** | small | |
| Plastic fork | **hard plastic** | small | |
| Plastic knife | **hard plastic** | small | |
| Plastic spoon | **hard plastic** | small | |
| Drinking straw | **hard plastic**, paper | small | |
| Cup lid | **hard plastic** | small | |
| Stir stick | **wood**, hard plastic | small | |
| Food tray | **rigid foam**, cardboard | small | Which tray: taken as a throwaway lunch tray or paper food boat. A cafeteria tray is hard plastic and medium, and not packaging |
| Paper napkin | **paper** | small | Folded or crumpled; open it is about 33 cm |
| Chopsticks | **wood** | small | Rule 8 |
| Skewer | **wood** | small | Rule 8 |
| Sauce packet | **plastic film** | small | Edge: about 5 to 6 cm, just past tiny; tiny's budget would do |

### Products

| Object | Material | Size | Flag |
|---|---|---|---|
| Aerosol can | **steel**, aluminum, hard plastic | small | Many are aluminum; the plastic is its cap |
| Spray bottle | **hard plastic** | small | |
| Detergent jug | **hard plastic** | small | Edge: a usual jug is about 28 to 30 cm, the biggest medium |
| Dish soap bottle | **hard plastic** | small | |
| Shampoo bottle | **hard plastic** | small | |
| Lotion pump bottle | **hard plastic** | small | |
| Toothpaste tube | **plastic film**, hard plastic, aluminum | small | Tube laminate counts as film; aluminum tubes are older; the hard plastic is its cap |
| Deodorant stick | **hard plastic** | small | |
| Pill bottle | **hard plastic** | small | |
| Blister pack | **hard plastic**, cardboard, aluminum | small | Which pack: a shop blister on a card, or a pill strip with a foil back; both small |
| Tissue box | **cardboard**, plastic film | small | The film is the slot's window |
| Makeup compact | **hard plastic**, glass | small | The glass is its mirror; older compacts are metal |
| Soap box | **cardboard** | small | Taken as a bar soap's box, not a soap dish |
| Cosmetic jar | **glass**, hard plastic | small | Many are all plastic |
| Detergent box | **cardboard** | small | Edge: big boxes reach about 30 cm |
| Mascara tube | **hard plastic** | small | |
| Medicine bottle | **glass**, hard plastic | small | Taken as a liquid medicine bottle; many are plastic now |
| Nail polish bottle | **glass**, hard plastic | small | |
| Perfume bottle | **glass**, hard plastic | small | Caps can be metal |
| Scouring powder can | **cardboard**, steel | small | The steel is its ends; older cans are all steel, newer tops plastic |
| Toilet bowl cleaner bottle | **hard plastic** | small | |
| Wipes tub | **hard plastic** | small | Soft packs are film |
| Diaper package | **plastic film** | medium | |

### Bags & wraps

| Object | Material | Size | Flag |
|---|---|---|---|
| Plastic shopping bag | **plastic film** | small | Spec, which doesn't name a class: filled it is about 28 cm, laid flat about 53 cm |
| Paper shopping bag | **paper** | medium | |
| Produce bag | **plastic film** | medium | Edge: about 40 cm loose, small when crumpled |
| Resealable bag | **plastic film** | small | |
| Plastic wrap roll | **cardboard**, plastic film, steel | medium | Edge: the usual 12 inch roll's box is about 32 cm. The steel is its cutting edge |
| Foil ball | **aluminum** | small | Edge: about 5 to 8 cm, a small one tiny |
| Foil tray | **aluminum** | small | Spans: a takeout or pie tray is small, a catering pan medium |
| Paper lunch bag | **paper** | small | |
| Mesh fruit bag | **woven plastic** | medium | Edge: a 3 lb bag is about 30 to 40 cm. A net, so it takes a see-through material as the class defaults say |
| Six-pack ring | **plastic film** | small | Thick film, about 0.4 mm. Hyphen differs from six pack carrier; one spelling for both? |
| Shrink wrap | **plastic film** | medium | Which form: a torn sheet, a wad or a roll; medium in each |
| Ice bag | **plastic film** | medium | |
| Vacuum storage bag | **plastic film**, hard plastic | medium | The hard plastic is its valve |

### Shipping

| Object | Material | Size | Flag |
|---|---|---|---|
| Cardboard box | **cardboard** | medium | Spec: the appliance box is large |
| Mailing tube | **cardboard**, hard plastic | medium | The hard plastic is its end caps |
| Padded mailer | **paper**, plastic film | small | Spans: common sizes are 25 to 30 cm, larger ones medium. Some are all film |
| Wood pallet | **wood** | medium | Spec |
| Plastic pallet | **hard plastic** | medium | |
| Foam packing block | **rigid foam** | small | Spans: end caps for a TV or appliance are medium |
| Packing peanuts | **rigid foam** | tiny | One peanut; a spill is the pile builder's. Starch peanuts dissolve |
| Bubble sheet | **plastic film** | medium | |
| Packing tape roll | **plastic film**, cardboard | small | The cardboard is its core |
| Bulk sack | **woven plastic** | medium | Edge: a usual bag is about 90 cm by 90 by 110; tall ones reach large |
| Plastic strapping | **hard plastic**, steel | medium | Taken as a cut tangle about a metre across. Steel strapping is older. Strap plastic bends more than hard plastic, but cracks and snaps as it ages |
| Cardboard sheet | **cardboard** | medium | Spans: a flattened box is medium, a big sheet large |
| Poly mailer | **plastic film** | small | Spans: common sizes are 25 to 33 cm, larger ones medium |
| Moulded pulp insert | **cardboard** | small | Molded pulp counts as cardboard. Spans: a large appliance's insert is medium |
| Tape gun | **hard plastic**, steel | small | |

## 2. Paper

### Books

| Object | Material | Size | Flag |
|---|---|---|---|
| Hardcover book | **paper**, cardboard, fabric | small | The cardboard is its boards, the fabric its cloth binding; many covers are paper over board |
| Paperback book | **paper** | small | |
| Newspaper | **paper** | medium | Edge: a broadsheet folded once is about 38 cm; folded in quarters or a tabloid it is small |
| Newspaper bundle | **paper**, fabric | medium | The fabric is its twine; a plastic strap is the plastic strapping object |
| Magazine | **paper** | small | |
| Comic book | **paper** | small | |
| Phone book | **paper** | small | Edge: a big city book is about 28 cm |
| Encyclopedia set | **paper**, cardboard, fabric | medium | Which form: a row of 20 or so volumes, about 70 to 100 cm; one volume is small. Cardboard and fabric are its bound covers |
| Road atlas | **paper** | medium | Edge: the usual US atlas is about 38 cm tall; smaller ones are small |
| Coloring book | **paper** | small | |
| Catalog | **paper** | small | |
| Photo album | **cardboard**, vinyl, plastic film, paper | small | Board covers under vinyl or fabric; the film is its page sleeves. Edge: big albums are about 32 cm |
| Parts catalog | **paper** | small | Some are thick dealer binders, vinyl over board |

### Mail

| Object | Material | Size | Flag |
|---|---|---|---|
| Letter | **paper** | small | |
| Postcard | **paper** | small | |
| Bill | **paper** | small | |
| Receipt | **paper** | small | |
| Lottery ticket | **paper** | small | |
| Event ticket | **paper** | small | |
| Flyer | **paper** | small | |
| Coupon sheet | **paper** | small | |
| Business card | **paper** | small | Edge: about 9 cm; tiny's budget would do |
| Parking ticket | **paper** | small | |
| Greeting card | **paper** | small | |
| Shipping label | **paper** | small | As a loose label peeled off or blown away; on a box it is print |
| Poster | **paper** | medium | Flat or rolled, medium either way |

### Documents

| Object | Material | Size | Flag |
|---|---|---|---|
| Folded map | **paper** | small | Opened it is about 1 m, medium |
| Blueprint roll | **paper** | medium | |
| Ledger | **paper**, cardboard, fabric | small | Edge: old bound ledgers reach about 36 cm. Cardboard and fabric are its bound covers |
| Wall calendar | **paper** | medium | Spans: open on a wall about 43 to 60 cm; closed small |
| Certificate | **paper** | small | |
| Banknote | **paper** | small | |
| Banknote bundle | **paper** | small | |
| Handwritten note | **paper** | small | |
| Sticky note | **paper** | small | Edge: about 7.6 cm; tiny's budget would do. One note; a pad is the same |
| Instruction manual | **paper** | small | |
| File box | **cardboard** | medium | Taken as a cardboard banker's box; plastic file boxes are hard plastic |
| Medical chart | **paper** | small | Which: taken as papers in a folder; hospital charts sit in an aluminum or plastic binder |
| Passport | **paper** | small | Its cover is coated cloth over board; it reads as paper |
| Coin roll | **paper** | small | Rule 6: its coins are the coin object (Personal), showing at its ends |

### Office

| Object | Material | Size | Flag |
|---|---|---|---|
| Pen | **hard plastic** | small | Metal pens exist |
| Pencil | **wood**, aluminum, rubber | small | The aluminum is its ferrule, the rubber its eraser |
| Marker | **hard plastic** | small | |
| Stapler | **steel**, hard plastic, rubber | small | Newer staplers are mostly plastic; the rubber is its base pad |
| Tape dispenser | **hard plastic** | small | Heavy desk dispensers are cast metal |
| Notebook | **paper**, cardboard, steel | small | The steel is its spiral wire, the cardboard its back |
| Ring binder | **vinyl**, cardboard, steel | small | Vinyl over board: it splits and peels as vinyl, the board shows in a tear. Poly binders are hard plastic. Edge: about 29 cm |
| File folder | **cardboard** | small | Manila stock, between paper and board; rule 3 makes it cardboard. Edge: about 30 cm |
| Clipboard | **wood**, steel | medium | Edge: about 32 cm. Hardboard, read as wood; many are hard plastic or aluminum |
| Paper ream | **paper** | small | |
| Scissors | **steel**, hard plastic | small | |
| Ruler | **wood**, hard plastic, steel | medium | Edge: a 12 inch ruler is about 31 cm; small's budget would do. The steel is its edge strip |
| Calculator | **hard plastic** | small | |
| Desk organizer | **hard plastic**, steel | small | Wire mesh ones are steel. Edge: bigger ones about 35 cm |
| Globe | **hard plastic**, cardboard, steel, wood | medium | Older spheres are pressed board; stands are wood, metal or plastic |
| Corkboard | **cork**, wood, aluminum | medium | The frame is wood or aluminum |
| Eraser | **rubber** | small | Edge: about 5 to 6 cm; tiny's budget would do |
| Glue stick | **hard plastic** | small | |
| Pencil case | **fabric**, hard plastic, steel | small | Hard cases are plastic or tin |
| Pencil sharpener | **steel**, hard plastic | small | Which: taken as a wall crank sharpener; a hand sharpener is tiny and plastic, an electric one small |
| Receipt book | **paper**, cardboard | small | |
| Rubber stamp | **wood**, rubber | small | Self-inking stamps are hard plastic |
| Time clock | **steel**, glass, hard plastic | medium | Spans: an older wall cabinet clock is about 40 to 50 cm; newer desk punch clocks small |

## 3. Organic

### Scraps

| Object | Material | Size | Flag |
|---|---|---|---|
| Apple core | **food** | small | Food: proposed |
| Banana peel | **food** | small | |
| Pizza slice | **food** | small | |
| Bread loaf | **food** | small | Edge: a sandwich loaf is about 25 to 30 cm. Its bag is the bread bag |
| Chicken bone | **bone** | small | Bone: proposed |
| Corn cob | **food** | small | |
| Eggshell | **bone** | tiny | Rough fit: a brittle chalky shell; bone is the nearest. Edge: a half shell is about 4 to 6 cm |
| Orange peel | **food** | small | Spans: one whole peel is small, pieces tiny |
| Watermelon rind | **food** | small | Edge: a big wedge passes 30 cm |
| French fries | **food** | small | Which form: a few loose fries or a spill; a fry carton would be coated board |
| Hamburger | **food** | small | A wrapper, if any, is paper |
| Coffee grounds | **soil**, paper | small | Soil: proposed. Grounds read and spread as soil, damp crumbs that clump; the paper is its filter. Which form: a used filter or a spill |
| Potato | **food** | small | |
| Fish bones | **bone**, flesh | small | The flesh is a head and tail left on. Near the same as fish skeleton under Bones; one name for both? |
| Rotten fruit | **food** | small | Which fruit is open |

### Yard waste

| Object | Material | Size | Flag |
|---|---|---|---|
| Grass clippings pile | **plant matter** | medium | Plant matter: proposed |
| Dead leaves | **plant matter** | medium | Which form: taken as a pile or drift; one leaf is small |
| Dead houseplant | **plant matter**, soil | medium | Its pot is the flowerpot object (Hobby), left out as rule 4 would. Edge: plant and pot about 30 to 60 cm |
| Cut branch | **wood**, plant matter | medium | Edge: a usual branch is 1 to 2 m. The plant matter is its leaves |
| Tree stump | **wood** | medium | |
| Shrub | **plant matter**, wood | medium | Dug up or standing; dead or alive is a look |
| Pinecone | **wood** | small | Woody scales, closer to wood than to leaves |
| Weed clump | **plant matter**, soil | medium | Edge: a pulled weed with its roots is about 30 to 50 cm. The soil is on its roots |
| Holiday tree | **plant matter**, wood | large | A real tree, about 2 m; artificial trees are plastic film on steel |
| Pumpkin | **food** | small | Food, not plant matter: it rots soft. Edge: big ones are medium |
| Cut flower bouquet | **plant matter**, plastic film | medium | Edge: about 40 to 50 cm. The film is its sleeve; a vase is its own object |
| Vine tangle | **plant matter**, wood | medium | |
| Tumbleweed | **plant matter** | medium | Dry and brittle, which plant matter's draft row covers |

### Carcasses

| Object | Material | Size | Flag |
|---|---|---|---|
| Dead rat | **flesh**, hair | small | Flesh and hair: proposed. Edge: body about 22 cm, about 40 cm with its thin tail |
| Dead mouse | **flesh**, hair | small | |
| Dead pigeon | **flesh**, feathers | small | Feathers: proposed. Edge: about 30 to 35 cm beak to tail |
| Dead seagull | **flesh**, feathers | medium | |
| Dead fish | **flesh** | small | Spans: a pan fish is small, a carp or catfish medium |
| Dead frog | **flesh** | small | |
| Dead snake | **flesh** | medium | |
| Flattened roadkill | **flesh**, hair | medium | Which animal is open: taken as a raccoon or opossum sized one |
| Deer carcass | **flesh**, hair, bone | large | Edge: a whitetail is about 1.6 to 2 m nose to tail. Bone shows where it has rotted open |
| Cattle carcass | **flesh**, hair, bone | large | |
| Dried hide | **leather**, hair | medium | Leather: proposed; this is rawhide, stiff and dry. Spans: a deer hide is medium, a cow hide large |
| Animal pelt | **hair**, leather | medium | Which animal is open: taken as a coyote or raccoon pelt |
| Dead raccoon | **flesh**, hair | medium | |
| Dead cockroach | **bone** | tiny | Rough fit: a dry brittle shell that cracks and crunches; bone is the nearest |
| Dead armadillo | **flesh**, bone | medium | The bone is its armor of bony plates |
| Dead dog | **flesh**, hair | medium | |

### Bones

| Object | Material | Size | Flag |
|---|---|---|---|
| Animal skull | **bone** | medium | Which animal: taken as a cow's, about 50 cm; a dog's or deer's is small |
| Long bone | **bone** | medium | Which animal is open: a cow's or human thighbone is about 40 to 50 cm, a dog's small |
| Rib cage | **bone** | medium | |
| Antler | **bone** | medium | |
| Horn | **bone** | small | Rough fit: keratin over a bone core, splits in layers. Edge: a cow's horn is about 25 to 40 cm |
| Feather | **feathers** | small | |
| Seashell | **bone** | small | Rough fit: a chalky shell that chips and bleaches; ceramic would also do |
| Fish skeleton | **bone** | small | Near the same as fish bones under Scraps |
| Bird nest | **plant matter** | small | Twigs and grass; hair, feathers and mud go in the texture |
| Wasp nest | **paper** | small | A paper wasp's nest is real paper, chewed wood. Spans: a hornet's nest is about 30 to 50 cm |
| Turtle shell | **bone** | small | A turtle's shell is bone under its scutes. Spans: a box turtle's is about 15 cm, a snapper's medium |
| Snake skin | **paper** | medium | Rough fit: a shed skin is dry, papery and see-through, and crumples and tears as paper does. Edge: as long as its snake, about 60 cm to 1.5 m |
| Rodent nest | **plant matter**, paper, fabric | small | A wad of shredded paper, cloth and grass; which leads is open |
| Cobweb | **fabric** | medium | Rough fit: silk threads, see-through, so it takes a see-through material. Edge: about 30 to 60 cm across a corner |
| Animal skeleton | **bone** | medium | Which animal is open: taken as a dog's; a cow's or deer's is large |

## 4. Furniture

### Seating

| Object | Material | Size | Flag |
|---|---|---|---|
| Couch | **fabric**, foam, wood, steel, vinyl | large | The steel is its springs; vinyl covers are a variant, leather ones would add leather |
| Loveseat | **fabric**, foam, wood, steel, vinyl | medium | Edge: about 1.4 to 1.6 m wide |
| Armchair | **fabric**, foam, wood, steel, vinyl | medium | |
| Recliner | **fabric**, vinyl, foam, steel, wood | medium | The steel is its reclining mechanism. A state reclined is about 1.7 m, and keeps its first state's class |
| Kitchen chair | **wood**, steel, vinyl | medium | 1950s chrome dinette chairs are steel and vinyl; which is the default is open |
| Folding chair | **steel**, hard plastic, wood | medium | Seats are steel, plastic or wood |
| Bar stool | **steel**, vinyl, foam, wood | medium | Taken as a chrome stool with a vinyl seat; wood stools are common |
| Office chair | **fabric**, foam, vinyl, hard plastic, steel, aluminum | medium | Spec. The mesh back's mesh isn't on the tag line; fabric would cover it |
| School chair | **hard plastic**, steel, wood | medium | Older ones have wood seats |
| Lawn chair | **aluminum**, woven plastic, hard plastic, wood | medium | Spec, which doesn't name a class: about 76 cm tall open, 81 cm folded |
| Stacking plastic chair | **hard plastic** | medium | |
| Rocking chair | **wood** | medium | |
| Bean bag | **fabric**, vinyl, rigid foam | medium | Rigid foam: proposed; it is its bead fill, showing when torn. 1970s ones are vinyl |
| Booth seat | **vinyl**, foam, wood, steel | medium | Spans: a two-seat bench is about 1.2 m, longer ones large |
| Waiting room bench | **steel**, hard plastic, vinyl, foam | large | Taken as linked seats on a steel beam, a row of three about 1.8 m; older ones are wood benches |
| Adirondack chair | **wood**, hard plastic | medium | Plastic ones are common |
| Porch glider | **steel** | medium | Edge: a two-seat glider is about 1.2 to 1.5 m wide |
| Porch swing | **wood**, steel | medium | Edge: about 1.2 to 1.5 m wide. The steel is its chains; hung, it is taller |
| Ottoman | **fabric**, foam, wood, vinyl | medium | |

### Beds

| Object | Material | Size | Flag |
|---|---|---|---|
| Mattress | **fabric**, foam, steel | large | The steel is its springs |
| Box spring | **fabric**, wood, steel | large | |
| Bed frame | **steel**, wood | large | Taken as a steel rail frame; wood frames are common |
| Headboard | **wood**, steel | medium | Spans: a twin's is about 1 m, a king's about 2 m, large |
| Bunk bed | **wood**, steel | large | |
| Futon | **fabric**, wood, steel | large | The frame is wood or steel |
| Folding cot | **fabric**, aluminum, wood | large | The frame is wood on older army cots |
| Air mattress | **vinyl** | large | Spans: a twin is about 1.9 m; inflated is the first state |
| Waterbed frame | **wood** | large | Its water bag isn't in the list; if kept, vinyl |
| Hospital bed | **steel**, hard plastic, foam, vinyl | large | |
| Daybed | **steel**, wood | large | Wood daybeds are common |

### Tables

| Object | Material | Size | Flag |
|---|---|---|---|
| Dining table | **wood**, steel, hard plastic | medium | Edge: about 1.2 to 1.8 m. 1950s dinettes are a plastic laminate top on steel legs |
| Coffee table | **wood**, glass | medium | |
| End table | **wood** | medium | |
| Folding table | **hard plastic**, steel, wood | large | Edge: a 6 ft table is about 1.8 m, a 4 ft one medium. Older tops are wood |
| Picnic table | **wood**, steel | large | |
| Card table | **steel**, vinyl, wood | medium | Vinyl over a hardboard top |
| Writing desk | **wood** | medium | |
| Office desk | **steel**, wood, hard plastic | medium | Taken as a steel tanker desk with a laminate top. Edge: a 60 inch desk is about 1.5 m |
| School desk | **wood**, steel, hard plastic | medium | |
| Patio table | **aluminum**, glass, steel, hard plastic | medium | A glass top on an aluminum or steel frame; resin tables are hard plastic |
| Pedestal diner table | **wood**, hard plastic, cast iron, steel | medium | Plastic laminate over a board top, rule 2 gives wood; the base is cast iron, the edge band steel |
| Workbench | **wood**, steel | large | Spans: about 1.2 to 2.4 m |
| Vanity table | **wood**, glass | medium | The glass is its mirror |
| TV tray table | **steel**, wood | medium | |
| Patio umbrella | **fabric**, aluminum, steel, wood | large | Closed about 2.4 m tall, open about 2.7 m across |

### Storage

| Object | Material | Size | Flag |
|---|---|---|---|
| Dresser | **wood** | medium | |
| Nightstand | **wood** | medium | |
| Wardrobe | **wood** | large | |
| Bookcase | **wood** | large | Particle board counts as wood. Spans: a 6 ft case is large, a low one medium |
| Wire shelf | **steel**, hard plastic | large | Which: a wire shelving unit, about 1.8 m; one wall-hung wire shelf is medium. Plastic is its feet and sleeves |
| Filing cabinet | **steel** | medium | |
| Locker | **steel** | large | One tall locker; a bank of them is wider |
| Kitchen cabinet | **wood** | medium | One cabinet unit |
| Medicine cabinet | **steel**, glass | medium | The glass is its mirror; some are wood |
| TV stand | **wood**, glass | medium | |
| China cabinet | **wood**, glass | large | |
| Shoe rack | **steel**, wood, hard plastic | medium | |
| Coat rack | **wood**, steel | large | Which: taken as a standing coat tree, about 1.8 m; a wall rack is medium |
| Loose drawer | **wood** | medium | |
| Gun rack | **wood** | medium | Taken as a wall rack; a pickup's window rack is steel |
| Key cabinet | **steel** | medium | Edge: about 25 to 45 cm |
| Pegboard | **wood**, steel | medium | Hardboard, read as wood; the steel is its hooks. Steel pegboard exists |
| Bathroom vanity | **wood** | medium | Its sink is the bathroom sink object, left out as rule 4 would; a cultured marble top would add stone |
| Cabinet door | **wood** | medium | |
| Entertainment center | **wood**, glass | large | |
| Hope chest | **wood** | medium | |
| Media rack | **wood**, steel | medium | Which: a CD or tape tower, wood or steel wire |
| Over-the-door organizer | **fabric**, plastic film, steel | large | Which: taken as a hanging pocket organizer, about 1.7 m; a wire over-door rack is steel. The steel is its hooks |
| Over-toilet shelf | **wood**, steel | large | Chrome steel ones are common |
| Plastic drawer unit | **hard plastic** | medium | |
| Toy chest | **wood**, hard plastic | medium | |
| Wall shelf | **wood**, steel | medium | The steel is its brackets |
| Tire rack | **steel** | large | Taken as a freestanding shop rack; wall racks are medium |

### Displays

| Object | Material | Size | Flag |
|---|---|---|---|
| Mannequin | **fiberglass**, steel | large | Fiberglass: proposed. Many newer ones are hard plastic; the steel is its stand |
| Mannequin torso | **fiberglass**, steel | medium | As the mannequin |
| Clothing rack | **steel** | large | Edge: about 1.2 to 1.5 m wide and 1.6 m tall |
| Wire display rack | **steel** | large | Edge: about 1.2 to 1.8 m tall |
| Spinning card rack | **steel**, hard plastic | large | |
| Glass display case | **glass**, aluminum, wood | large | Spans: a showcase counter is about 1.2 to 1.8 m long |
| Checkout counter | **wood**, hard plastic, steel | large | Laminate over board, rule 2 gives wood |
| Shopping basket | **hard plastic**, steel | medium | Older baskets are steel wire |
| Price sign holder | **steel**, hard plastic | small | Which: taken as a sign clip on a stem; a shelf-edge strip is hard plastic and medium |
| Store shelf unit | **steel** | large | |
| Coat hanger | **steel**, hard plastic, wood | medium | Taken as a wire hanger, about 41 cm, mostly thin wire; plastic and wood ones are common |
| Magazine rack | **steel**, wood | large | Which: taken as a store floor rack, about 1.5 to 1.8 m; a home magazine holder is small |
| Wig head | **rigid foam** | small | Rigid foam: proposed. Edge: about 28 to 30 cm. Some are hard plastic |
| Parts counter | **wood**, hard plastic, steel | large | Laminate over board, rule 2 gives wood |

## 5. Appliances

### Large

| Object | Material | Size | Flag |
|---|---|---|---|
| Refrigerator | **steel**, hard plastic, rubber, glass | large | Spec: the early single door is medium |
| Mini fridge | **steel**, hard plastic, rubber | medium | |
| Chest freezer | **steel**, hard plastic, rubber | medium | Edge: big ones pass 1.5 m |
| Range | **steel**, cast iron, glass, hard plastic | medium | Spec |
| Wall oven | **steel**, glass | medium | |
| Dishwasher | **steel**, hard plastic, rubber | medium | |
| Washing machine | **steel**, hard plastic, rubber, glass | medium | The glass is a front loader's door |
| Clothes dryer | **steel**, hard plastic, glass | medium | |
| Wringer washer | **steel**, rubber, aluminum | medium | The rubber is its wringer rolls; tubs are enameled steel, or aluminum or copper on older ones |
| Range hood | **steel** | medium | |
| Trash compactor | **steel**, hard plastic | medium | |
| Water cooler | **hard plastic**, steel | medium | Rule 4: its bottle is the water jug. Older cabinets are steel |

### Small

| Object | Material | Size | Flag |
|---|---|---|---|
| Toaster | **steel**, hard plastic | small | |
| Toaster oven | **steel**, glass, hard plastic | medium | |
| Microwave | **steel**, glass, hard plastic | medium | |
| Blender | **hard plastic**, glass, steel | medium | Edge: about 35 to 40 cm with its jar. Jars are glass or plastic; older bases chrome |
| Coffee maker | **hard plastic**, glass | medium | Edge: about 30 to 38 cm |
| Electric kettle | **hard plastic**, steel | small | |
| Stand mixer | **aluminum**, steel, hard plastic, glass | medium | Rough fit: the body is cast zinc or aluminum, read as aluminum; the steel is its bowl. Older ones are plastic with glass bowls. Edge: about 35 cm |
| Hand mixer | **hard plastic**, steel | small | The steel is its beaters |
| Slow cooker | **steel**, ceramic, glass | medium | Ceramic: proposed; it is its crock, the glass its lid. Edge: about 30 to 40 cm |
| Rice cooker | **hard plastic**, aluminum | small | The aluminum is its inner pot |
| Waffle iron | **steel**, aluminum, hard plastic | small | Its plates are cast aluminum; stovetop irons are cast iron |
| Food processor | **hard plastic**, steel | medium | Edge: about 35 to 40 cm |
| Popcorn maker | **hard plastic** | small | Which: taken as a hot air popper; a theater kettle cart is far bigger |
| Can opener | **hard plastic**, steel | small | Taken as an electric opener; a hand opener is steel |
| Hot plate | **steel**, cast iron | small | Coil hot plates have no cast iron |
| Air fryer | **hard plastic**, steel | medium | Edge: about 30 to 38 cm |

### Climate

| Object | Material | Size | Flag |
|---|---|---|---|
| Window air conditioner | **steel**, hard plastic, aluminum | medium | The aluminum is its fins |
| Box fan | **hard plastic**, steel | medium | Older box fans are steel |
| Desk fan | **steel**, hard plastic | medium | Edge: a 12 inch fan is about 40 cm tall, a 9 inch one small |
| Pedestal fan | **hard plastic**, steel | medium | Edge: about 1.2 to 1.4 m tall |
| Ceiling fan | **wood**, steel, glass | medium | Edge: a 52 inch fan is about 1.3 m across. The glass is its light kit; blades can be plastic |
| Space heater | **steel**, hard plastic | medium | Spans: a radiant heater is about 40 to 60 cm; a ceramic one small |
| Oil-filled radiator | **steel** | medium | |
| Cast iron radiator | **cast iron** | medium | |
| Wood stove | **cast iron**, steel, glass | medium | Steel plate stoves are common |
| Furnace | **steel** | medium | Edge: about 1.2 to 1.5 m tall |
| Outdoor condenser unit | **steel**, aluminum, copper | medium | Copper: proposed; it is its refrigerant lines. The aluminum is its coil fins |
| Dehumidifier | **hard plastic** | medium | |
| Humidifier | **hard plastic** | small | Spans: a tabletop one is about 30 cm, a console one medium |
| Kerosene heater | **steel**, glass | medium | The glass is its window |
| Bathroom exhaust fan | **steel**, hard plastic | small | Edge: about 25 to 30 cm |
| Electric fireplace | **wood**, steel, glass | medium | Which: taken as a mantel with an insert, about 1.2 m; the insert alone is steel and glass |
| Furnace filter | **cardboard**, fabric, steel | medium | The fabric is its pleated media, the steel its wire backing; old blue filters are spun glass |

### Cleaners

| Object | Material | Size | Flag |
|---|---|---|---|
| Upright vacuum | **hard plastic**, fabric, rubber | medium | The fabric is its outer bag on older ones |
| Canister vacuum | **hard plastic**, steel | medium | The steel is its wand; older canisters are steel |
| Handheld vacuum | **hard plastic** | medium | Edge: about 30 to 40 cm |
| Wet-dry vacuum | **hard plastic**, steel | medium | Older drums are steel |
| Carpet cleaner | **hard plastic**, steel | medium | |
| Floor polisher | **steel**, hard plastic | medium | Edge: about 1.2 m with its handle up |
| Clothes iron | **steel**, hard plastic | small | |
| Garment steamer | **hard plastic**, aluminum | medium | Which: taken as one upright on a pole, about 1.5 m; handheld ones small |
| Robot vacuum | **hard plastic** | medium | Edge: about 33 to 35 cm across |
| Pressure washer | **steel**, hard plastic, rubber | medium | |
| Carpet sweeper | **hard plastic**, steel, wood | medium | Its handle is about 1.2 m. Older cases are wood or steel |
| Vacuum attachment | **hard plastic** | small | |
| Vacuum bag | **paper**, cardboard | small | The cardboard is its collar. Edge: full it reaches about 30 cm |

### Restaurant

| Object | Material | Size | Flag |
|---|---|---|---|
| Deep fryer | **steel** | medium | Taken as a floor fryer; countertop ones are small |
| Flat-top griddle | **steel** | medium | |
| Steel prep table | **steel** | medium | Spans: 48 inch tables medium, 72 inch large |
| Commercial sink | **steel** | large | Spans: a three-bay sink is about 1.8 to 2.4 m; one bay medium |
| Ice machine | **steel** | large | Edge: a head on its bin is about 1.8 m tall; undercounter ones medium |
| Soda fountain | **steel**, hard plastic | medium | Taken as a countertop drink dispenser; an old fountain counter is far bigger |
| Espresso machine | **steel**, hard plastic | medium | |
| Pizza oven | **steel**, stone | large | Stone: proposed; it is its baking deck. Taken as a steel deck oven, about 1.4 to 1.8 m |
| Heat lamp | **steel**, glass | medium | Which: an overhead strip warmer or a bulb lamp on a stand; its bulb is the light bulb object |
| Meat slicer | **aluminum**, steel | medium | The body is cast aluminum, the steel its blade |
| Commercial mixer | **cast iron**, steel | medium | Rough fit: cast metal body read as cast iron; the steel is its bowl. Spans: a floor mixer is about 1.4 m |
| Food cart | **steel**, fabric, rubber | large | Which: taken as a street hot dog cart with its umbrella; a busing cart is hard plastic and medium |
| Ice freezer | **steel** | large | Taken as a gas station ice merchandiser |

### Grills

| Object | Material | Size | Flag |
|---|---|---|---|
| Kettle grill | **steel**, aluminum, hard plastic | medium | The aluminum is its ash catcher, the plastic its handles |
| Gas grill | **steel**, aluminum, cast iron, hard plastic | medium | Edge: about 1.2 to 1.5 m wide. Older fireboxes are cast aluminum; grates cast iron |
| Smoker | **steel** | medium | Spans: a bullet smoker about 1 m, an offset one 1.5 m |
| Hibachi grill | **cast iron**, wood | medium | Edge: about 40 cm. The wood is its handles |
| Fire pit | **steel** | medium | Taken as a steel bowl; a ring of stones would be stone |
| Outdoor griddle | **steel** | medium | Edge: a 36 inch one is about 1.5 m with its shelves |
| Turkey fryer | **aluminum**, steel | medium | The aluminum is its pot, the steel its burner stand |
| Charcoal bag | **paper** | medium | Its briquettes are contents, with no material yet; wood would do, as they char and crumble |
| Grill grate | **steel**, cast iron | medium | Edge: a kettle's grate is about 57 cm; small grates are small |
| Charcoal chimney | **steel**, hard plastic | small | Edge: about 30 cm |
| Rotisserie spit | **steel** | medium | Which: a grill's spit rod with its motor, about 1 m; a campfire spit is wood |
| Park grill | **steel** | medium | Its post sits in concrete, left out |

## 6. Electronics

### Screens

| Object | Material | Size | Flag |
|---|---|---|---|
| CRT console TV | **wood**, glass, fabric, hard plastic | medium | About 1 m wide. Cabinet often particleboard with wood veneer; the fabric is its speaker cloth |
| CRT tabletop TV | **hard plastic**, glass | medium | Spans: a 13 inch set is about 35 cm, a 27 inch about 70 cm. Older sets have wood-grain cabinets |
| Portable TV | **hard plastic**, glass | small | Edge: about 20 to 30 cm; a handheld LCD one is small too |
| Rear-projection TV | **hard plastic**, glass, wood | medium | Edge: about 1.2 to 1.5 m tall; the biggest reach large. The screen is often acrylic, not glass |
| Flat-panel TV | **hard plastic**, glass | medium | Spans: a 42 inch set is about 1 m, a 75 inch about 1.7 m, large |
| CRT monitor | **hard plastic**, glass | medium | About 35 to 45 cm deep and wide |
| Flat-panel monitor | **hard plastic**, glass | medium | About 50 to 60 cm. The panel's face is often a matte film over glass |
| Film projector | **steel**, aluminum, glass | medium | About 40 to 60 cm with its reel arms. Which: a home 8 mm one (small) or a 16 mm one |
| Video projector | **hard plastic**, glass | small | Edge: about 25 to 35 cm. The glass is its lens |
| Projector screen | **vinyl**, steel, aluminum | large | Taken as a pull-down screen in its case, about 1.8 m. The screen's vinyl has no cloth backing; a tripod screen adds aluminum legs |
| Digital photo frame | **hard plastic**, glass | small | |
| Remote control | **hard plastic**, rubber | small | The rubber is its buttons. Its batteries are objects of their own |

### Computers

| Object | Material | Size | Flag |
|---|---|---|---|
| Desktop tower | **steel**, hard plastic | medium | |
| Laptop | **hard plastic**, glass, aluminum | medium | Edge: about 33 to 38 cm closed. Many are aluminum-bodied |
| Computer keyboard | **hard plastic** | medium | About 45 cm |
| Computer mouse | **hard plastic**, rubber | small | The rubber is its cable and an old ball |
| Inkjet printer | **hard plastic** | medium | |
| Laser printer | **hard plastic**, steel | medium | |
| Scanner | **hard plastic**, glass | medium | |
| Photocopier | **hard plastic**, steel, glass | medium | Spans: a floor copier is about 1.2 m tall, a big one large; a desktop one about 60 cm |
| Paper shredder | **hard plastic**, steel | medium | Taken as a home shredder on its bin, about 40 to 60 cm; an office one is medium too |
| Typewriter | **steel**, hard plastic, rubber | medium | Edge: a portable is about 30 to 35 cm. The rubber is its platen and feet |
| Cash register | **hard plastic**, steel | medium | Older ones are steel, brass or cast iron all over |
| Server rack | **steel** | large | About 2 m. Servers in it would be objects of their own |
| Circuit board | **fiberglass**, copper, hard plastic | small | Fiberglass: proposed. Edge: a motherboard is about 30 cm. The copper is its traces and the plastic its parts |
| Hard drive | **aluminum**, steel | small | |
| Tablet computer | **glass**, aluminum, hard plastic | small | The glass face decides how it breaks; the back is aluminum or plastic |
| Adding machine | **steel**, hard plastic | small | Edge: a desk model is about 25 to 35 cm |
| Toner cartridge | **hard plastic** | medium | Edge: about 30 to 40 cm long; small ones are small |

### Phones

| Object | Material | Size | Flag |
|---|---|---|---|
| Rotary phone | **hard plastic**, rubber, steel | small | Bakelite counts as hard plastic. The rubber is its cords, the steel its finger stop |
| Push-button phone | **hard plastic**, rubber | small | The rubber is its cords |
| Cordless phone | **hard plastic** | small | |
| Flip phone | **hard plastic**, glass | small | |
| Smartphone | **glass**, aluminum, hard plastic | small | The glass face decides how it breaks |
| Car phone | **hard plastic**, rubber | small | Which: a mounted handset and cradle, or a bag phone in its fabric bag |
| Payphone | **steel**, hard plastic | medium | Taken as the phone unit, about 60 to 70 cm; with its booth or pedestal it is large |
| Answering machine | **hard plastic** | small | |
| Fax machine | **hard plastic** | medium | Edge: about 30 to 40 cm |
| Modem | **hard plastic** | small | |
| Two-way radio | **hard plastic**, rubber | small | The rubber is its antenna |
| CB radio | **steel**, hard plastic | small | The mic is part of it |
| Pager | **hard plastic** | small | Edge: about 6 cm, just past tiny |
| Telephone terminal box | **hard plastic**, steel | small | Older boxes are steel |

### Audio

| Object | Material | Size | Flag |
|---|---|---|---|
| Tabletop radio | **hard plastic**, wood | small | Edge: about 25 to 35 cm. Old ones are wood or bakelite |
| Boombox | **hard plastic**, steel | medium | The steel is its grilles |
| Stereo receiver | **steel**, aluminum, hard plastic | medium | The aluminum is its faceplate, the plastic its knobs |
| Floor speaker | **wood**, fabric | medium | Cabinet is particleboard: rough fit, it swells and crumbles more than it splits. The fabric is its grille cloth |
| Bookshelf speaker | **wood**, fabric | small | Edge: about 25 to 35 cm. Particleboard, as floor speaker |
| Record player | **wood**, hard plastic, steel | medium | Spans: a console stereo is large. A suitcase player is wood covered in vinyl |
| Vinyl record | **hard plastic** | medium | Edge: an LP is 30.5 cm, a single 18 cm, small. PVC, but it cracks and snaps as hard plastic; the vinyl material is upholstery. Its paper sleeve would be its own object |
| Cassette tape | **hard plastic**, plastic film | small | The film is its tape, which shows when pulled out |
| VHS tape | **hard plastic**, plastic film | small | As cassette tape |
| Compact disc | **hard plastic** | small | Its foil layer is texture |
| VCR | **hard plastic**, steel | medium | |
| Headphones | **hard plastic**, vinyl, foam | small | The vinyl is its ear pads' covering. Spans: earbuds are tiny |
| Portable cassette player | **hard plastic** | small | |
| Car speaker | **steel**, paper, rubber | small | The paper is its cone (some are plastic), the rubber its surround |
| Reel-to-reel deck | **aluminum**, wood, steel, hard plastic | medium | |
| Cable box | **hard plastic** | medium | Edge: about 30 to 40 cm |
| Clock radio | **hard plastic** | small | |
| DVD player | **hard plastic**, steel | medium | About 43 cm |
| Disc case | **hard plastic** | small | Which: a CD jewel case or a DVD case, both small |
| Emergency radio | **hard plastic**, rubber | small | |

### Arcade

| Object | Material | Size | Flag |
|---|---|---|---|
| Arcade cabinet | **wood**, hard plastic, glass, steel | large | Particleboard, rough fit. The steel is its coin door |
| Pinball machine | **wood**, glass, steel | large | About 1.9 m tall with its backbox |
| Jukebox | **wood**, glass, hard plastic, steel | medium | Edge: about 1.4 to 1.6 m tall |
| Claw machine | **steel**, glass, hard plastic | large | About 1.8 to 2 m |
| Slot machine | **steel**, glass, hard plastic | medium | Spans: an old lever machine is about 60 cm, a casino upright on its stand large |
| Vending machine | **steel**, hard plastic, glass | large | About 1.8 m. Which: a snack machine with a glass front or a soda machine with a plastic face |
| Gumball machine | **glass**, cast iron, hard plastic | small | Taken as a counter one, about 30 to 40 cm; on a stand it is medium. Many globes are plastic; the base can be die-cast |
| Kiddie ride | **fiberglass**, steel | medium | Fiberglass: proposed. Edge: about 1.2 to 1.6 m |
| Ball-roll lane | **wood**, steel, hard plastic | huge | Edge: a skee-ball lane is about 3 to 4 m long; short ones are large |
| Photo booth | **steel**, fabric, wood | large | The fabric is its curtain |
| Coin changer | **steel** | medium | |
| Newspaper vending box | **steel**, hard plastic | medium | The hard plastic is its window |

### Cables

| Object | Material | Size | Flag |
|---|---|---|---|
| Power cord | **rubber**, copper | medium | Copper: proposed. The jacket is often PVC but cracks and hardens as rubber. Taken lying loose, about 1 m across |
| Extension cord | **rubber**, copper, hard plastic | medium | Lying coiled; the plastic is its plug ends |
| Power strip | **hard plastic**, rubber, copper | medium | Edge: the strip is about 30 to 45 cm, with its cord |
| Phone charger | **hard plastic**, rubber | small | The plug with its cable coiled |
| USB cable | **rubber**, hard plastic, copper | small | Coiled |
| Coaxial cable | **rubber**, copper, brass | medium | Brass: proposed, its connectors. Coiled |
| Cable bundle | **rubber**, copper, hard plastic | medium | A tangle of cords; the plastic is plugs and ties |
| AA battery | **steel** | small | Edge: 50.5 mm, just past tiny |
| D battery | **steel** | small | |
| Coin cell battery | **steel** | tiny | |
| Nine-volt battery | **steel** | tiny | Edge: about 49 mm |
| Lantern battery | **hard plastic**, steel | small | Older ones are a steel can |
| Laptop power brick | **hard plastic**, rubber | small | |
| Battery charger | **hard plastic** | small | |
| Jumper cable | **rubber**, copper, steel, hard plastic | medium | Coiled. The steel is its clamps, the plastic their grips |

### Security

| Object | Material | Size | Flag |
|---|---|---|---|
| Security camera | **hard plastic**, aluminum, glass | small | Older box cameras are steel housings |
| Dome camera | **hard plastic** | small | Its dome is clear plastic |
| Alarm keypad | **hard plastic** | small | |
| Alarm bell box | **steel** | small | Edge: about 25 to 30 cm |
| Motion sensor | **hard plastic** | small | |
| Floor safe | **steel** | medium | |
| Lockbox | **steel** | small | |
| Padlock | **steel**, brass | small | Edge: about 5 to 8 cm with its shackle |
| Baby monitor | **hard plastic** | small | |
| Metal detector wand | **hard plastic** | medium | About 40 cm |
| Walk-through metal detector | **hard plastic**, aluminum | large | About 2.2 m. Panels are laminated board or plastic, which fits loosely |
| Card reader | **hard plastic** | small | |
| Gate call box | **steel** | medium | Edge: about 30 to 40 cm; taken without its post |
| Door security bar | **steel**, rubber | medium | |
| Gun safe | **steel** | large | Edge: about 1.5 to 1.8 m tall |

## 7. Household

### Kitchenware

| Object | Material | Size | Flag |
|---|---|---|---|
| Cooking pot | **steel**, aluminum, hard plastic | medium | Edge: about 30 to 35 cm across its handles. Steel or aluminum; the plastic is its handles |
| Frying pan | **aluminum**, cast iron, steel, hard plastic | medium | About 45 cm with its handle. Which is the default: nonstick aluminum, or cast iron |
| Baking sheet | **aluminum**, steel | medium | |
| Dinner plate | **ceramic**, glass, hard plastic | small | Ceramic: proposed |
| Bowl | **ceramic**, glass, hard plastic | small | |
| Mug | **ceramic** | small | |
| Drinking glass | **glass** | small | |
| Wine glass | **glass** | small | |
| Teapot | **ceramic**, steel | small | |
| Table fork | **steel** | small | |
| Kitchen knife | **steel**, wood, hard plastic | small | Edge: a chef's knife is about 33 cm, medium |
| Ladle | **steel**, hard plastic | small | Edge: about 30 cm |
| Cutting board | **wood**, hard plastic | medium | Edge: about 30 to 45 cm |
| Colander | **steel**, hard plastic, aluminum | small | Edge: about 30 cm across its handles |
| Food storage container | **hard plastic** | small | |
| Bread box | **steel**, wood, hard plastic | medium | Edge: about 35 to 45 cm |
| Cookie jar | **ceramic**, glass | small | |
| Dish rack | **steel**, hard plastic | medium | Steel wire, often plastic-coated |
| Ice cube tray | **hard plastic**, aluminum | small | Older trays are aluminum with a lever grid |
| Kitchen canister | **steel**, glass, ceramic | small | |
| Measuring cup | **glass**, hard plastic, steel | small | |
| Napkin holder | **steel**, wood, hard plastic | small | |
| Paper towel holder | **wood**, steel, hard plastic | medium | Edge: a standing one is about 33 cm, a wall one small. Its roll is the paper towel roll |
| Pressure cooker | **aluminum**, steel, hard plastic | medium | Edge: about 35 to 40 cm with its handle |
| Rolling pin | **wood** | medium | About 45 cm with handles |
| Salt shaker | **glass**, steel | small | |
| Spatula | **hard plastic**, steel | small | Edge: about 30 cm |
| Stovetop kettle | **steel**, hard plastic | small | |
| Water filter pitcher | **hard plastic** | small | |
| Whisk | **steel** | small | |
| Bottle opener | **steel** | small | |
| Butter dish | **glass**, ceramic | small | |
| Cake pan | **aluminum**, steel | small | Spans: a round pan is about 23 cm, a 9 by 13 inch pan 33 cm, medium |
| Casserole dish | **glass**, ceramic | medium | Edge: a 9 by 13 inch dish is about 38 cm with handles; smaller ones small |
| Coffee filter | **paper** | small | |
| Cooking spoon | **wood**, hard plastic, steel | small | Edge: about 30 cm |
| Grater | **steel**, hard plastic | small | |
| Knife block | **wood** | small | Edge: about 25 to 35 cm. Its knives are kitchen knives |
| Spice rack | **wood**, steel | medium | Edge: about 30 to 40 cm. Its jars are spice jars |
| Spoon | **steel** | small | |
| Table knife | **steel** | small | |
| Tongs | **steel**, hard plastic | small | |
| Vegetable peeler | **steel**, hard plastic | small | |
| Cleaver | **steel**, wood, hard plastic | small | Edge: about 29 to 32 cm, on the line. Near the kitchen knife: kept apart for its own outline (2026-12-25) |
| Bread knife | **steel**, wood, hard plastic | medium | Edge: about 33 to 35 cm, just past small; the small budget would do. Near the kitchen knife: kept apart for its own outline |
| Steak knife | **steel**, wood, hard plastic | small | Near the table knife and the kitchen knife: kept apart for its own outline |
| Paring knife | **steel**, hard plastic, wood | small | Near the kitchen knife: kept apart for its own outline |

### Linens

| Object | Material | Size | Flag |
|---|---|---|---|
| Blanket | **fabric** | large | Spread about 1.5 to 2.3 m; bunched or folded it is medium |
| Quilt | **fabric** | large | As blanket |
| Pillow | **fabric**, feathers | medium | Feathers: proposed, for an old fill; most are polyester fiber, taken as fabric |
| Bedsheet | **fabric** | large | As blanket |
| Towel | **fabric** | medium | A bath towel spread is about 1.4 m |
| Curtain | **fabric** | large | A hanging panel is about 2 m; bunched it is medium. Its rod is not part of it |
| Area rug | **fabric**, rubber | large | Spans: a 5 by 8 foot rug is about 2.4 m, a scatter rug medium. The rubber is its backing |
| Doormat | **plant matter**, rubber | medium | Plant matter: proposed. Coir on a rubber backing; all-rubber mats are common too |
| Tablecloth | **fabric**, vinyl | large | Edge: about 1.5 to 2.6 m. Vinyl ones have a cloth backing, as the vinyl material says |
| Oven mitt | **fabric** | medium | Edge: about 30 to 33 cm |
| Seat cushion | **fabric**, foam | medium | |
| Sleeping mat | **foam** | large | Edge: about 1.8 m flat; rolled up about 55 cm, medium. Closed-cell foam is tougher than soft foam |
| Shower curtain | **plastic film**, fabric | large | About 1.8 m. Vinyl curtains have no cloth backing, so they are film |
| Bath mat | **fabric**, rubber | medium | The rubber is its backing |
| Placemat | **fabric**, vinyl, plant matter | medium | Edge: about 45 cm. The plant matter is woven straw or bamboo mats |
| Pillowcase | **fabric** | medium | |
| Shower curtain ring | **hard plastic**, steel | small | Edge: about 5 to 7 cm |
| Standing mat | **rubber**, foam | medium | Anti-fatigue mats are PVC foam or rubber |

### Lamps

| Object | Material | Size | Flag |
|---|---|---|---|
| Table lamp | **ceramic**, brass, steel, glass | medium | Bases vary: ceramic, brass, glass, wood. Its shade and bulb are objects of their own, left out as rule 4 does with closures |
| Floor lamp | **steel**, brass | large | About 1.5 to 1.8 m. Shade left out, as table lamp |
| Desk lamp | **steel**, hard plastic | medium | |
| Clamp lamp | **aluminum**, steel | small | The aluminum is its reflector, the steel its clamp |
| Lava lamp | **glass**, aluminum, wax | medium | Edge: the classic is about 37 cm. The wax shows through the glass |
| Night light | **hard plastic** | small | |
| Lampshade | **fabric**, paper, steel | medium | Edge: about 25 to 40 cm. The steel is its wire frame |
| Oil lamp | **glass**, brass | medium | Edge: about 30 to 45 cm with its chimney. A hurricane lantern is steel; which one the name means is open |
| String lights | **rubber**, hard plastic, glass | medium | A tangle. Old bulbs are glass, LED ones plastic |
| Neon lamp | **glass**, steel | medium | Taken as a small neon sign on its frame |
| Torchiere | **steel**, hard plastic, glass | large | About 1.8 m |
| Candle | **wax** | small | |
| Bug zapper | **hard plastic**, steel | small | Edge: about 25 to 35 cm. The steel is its grid |
| Solar garden light | **hard plastic**, steel | medium | Edge: about 30 to 40 cm with its stake |
| Tiki torch | **wood**, steel | large | About 1.5 to 1.8 m. Bamboo is wood (rule 8); the steel is its fuel can |

### Decor

| Object | Material | Size | Flag |
|---|---|---|---|
| Picture frame | **wood**, glass, hard plastic | small | |
| Wall mirror | **glass**, wood | medium | |
| Wall clock | **hard plastic**, glass | small | Edge: about 25 to 35 cm |
| Vase | **glass**, ceramic | small | |
| Candle holder | **glass**, brass, steel | small | |
| Artificial plant | **hard plastic**, fabric, steel | medium | Leaves are thin plastic or silk; the steel is wire in the stems. Its pot may be its own object |
| Wreath | **hard plastic**, plant matter, steel | medium | Which is the default: artificial (plastic needles on a wire frame) or real greenery or vine |
| Holiday ornament | **glass**, hard plastic | small | Edge: about 5 to 8 cm |
| Balloon | **rubber**, plastic film | small | Edge: about 28 to 30 cm blown up. Foil balloons are film |
| Party hat | **cardboard** | small | Paperboard, as rule 3 |
| Gift box | **cardboard**, paper | small | The paper is its wrapping |
| Disco ball | **glass**, hard plastic | small | Edge: about 20 to 30 cm; club ones medium. Mirror tiles on a plastic or foam ball |
| Jack-o-lantern bucket | **hard plastic** | small | |
| Confetti | **paper**, plastic film | tiny | One piece; a scatter is the pile builder's, as packing peanuts |
| Mounted deer head | **hair**, bone, wood, glass | medium | Hair: proposed, for the hide with its hair. Bone: proposed, its antlers. Its foam form shows only when torn |
| Alarm clock | **hard plastic**, steel, glass | small | Old twin-bell clocks are steel |
| Dreamcatcher | **fabric**, feathers, wood | medium | Edge: about 30 to 50 cm with its hanging feathers. Some rings are leather-wrapped |
| Fridge magnet | **hard plastic** | tiny | Edge: about 5 cm |
| Mounted fish | **hard plastic**, wood, fiberglass | medium | Which: a singing plastic fish on a plaque, or a fiberglass replica |
| Blow mold | **hard plastic** | medium | |
| Yard inflatable | **fabric**, hard plastic | large | Edge: about 1.5 to 2.5 m blown up; deflated it is a medium heap. The plastic is its fan |
| Holiday tree stand | **steel**, hard plastic | medium | Edge: about 35 to 50 cm |
| Wall plaque | **wood** | small | |
| Wrapping paper roll | **paper**, cardboard | medium | About 75 cm. The cardboard is its core |

### Garden decor

| Object | Material | Size | Flag |
|---|---|---|---|
| Plastic flamingo | **hard plastic**, steel | medium | The steel is its legs |
| Garden gnome | **ceramic**, hard plastic, concrete | medium | Edge: about 25 to 40 cm. Classic gnomes are glazed clay, many now resin (hard plastic) |
| Birdbath | **concrete** | medium | Concrete: proposed |
| Bird feeder | **hard plastic**, wood, steel | small | Edge: about 25 to 35 cm |
| Wind chime | **aluminum**, wood, fabric | medium | The fabric is its cord. Some tubes are bamboo |
| Pinwheel | **plastic film**, hard plastic, wood | medium | Edge: about 40 to 90 cm with its stick |
| Stone lion | **concrete**, stone | medium | Stone: proposed. Most are cast concrete |
| Fountain | **concrete** | medium | Edge: a tiered garden fountain is about 1.2 to 1.5 m. Many are resin |
| Weathervane | **steel**, copper | medium | Edge: about 60 cm to 1.2 m, more with its mast |
| Scrap metal sculpture | **steel** | medium | Spans: anything from a small figure to a big yard piece |
| Bottle tree | **steel**, glass | large | The glass is its bottles; they are wine or other bottles, objects of their own, but the tree reads as one piece |
| Concrete goose | **concrete** | medium | Its outfits are fabric, a look or a variant |
| Fiberglass statue | **fiberglass** | large | Spans: roadside giants are huge, a shop mascot medium |
| Gazing ball | **glass** | small | Taken as the ball, about 25 cm; its stand is medium. Some are steel or plastic |
| Birdhouse | **wood** | small | |
| House flag | **fabric** | medium | About 1 m with no pole |
| Lawn deer | **hard plastic**, concrete | medium | Edge: about 0.9 to 1.2 m. Lit wire-frame deer are steel |
| Tire planter | **rubber**, steel | medium | Taken as a painted car tire; steel as the car tire spec's tag line. The soil is contents, left out |

### Cleaning

| Object | Material | Size | Flag |
|---|---|---|---|
| Mop | **wood**, fabric, steel, hard plastic | medium | Edge: about 1.3 to 1.5 m long |
| Broom | **wood**, plant matter, hard plastic, steel | medium | Edge: about 1.3 to 1.5 m. Corn broom: wood and straw; newer: plastic bristles on a steel handle |
| Mop bucket | **hard plastic**, steel | medium | The steel is its wringer's parts |
| Dustpan | **hard plastic**, steel | small | Edge: about 30 cm |
| Scrub brush | **wood**, hard plastic | small | |
| Sponge | **foam** | small | Cellulose sponges fit foam roughly |
| Plunger | **rubber**, wood | medium | |
| Toilet brush | **hard plastic** | medium | Edge: about 35 to 40 cm |
| Laundry basket | **hard plastic** | medium | Wicker ones are plant matter |
| Ironing board | **steel**, fabric | medium | Edge: about 1.4 m long |
| Drying rack | **steel**, wood | medium | |
| Clothespin | **wood**, steel | small | The steel is its spring |
| Feather duster | **feathers**, wood | medium | Edge: about 40 to 60 cm |
| Wet floor sign | **hard plastic** | medium | |
| Fly swatter | **hard plastic**, steel | medium | Edge: about 45 cm. The steel is a wire handle |
| Flypaper strip | **paper**, cardboard | medium | Taken hanging, about 75 cm; rolled in its tube it is small |
| Mousetrap | **wood**, steel | small | |
| Paper towel roll | **paper**, cardboard | small | The cardboard is its core |
| Bait station | **hard plastic** | small | |
| Clothesline | **hard plastic**, steel | medium | Which: a coiled line (medium), a rotary dryer (large) or a line between T-posts (huge). Line is plastic-coated wire or rope |
| Laundry bag | **fabric** | medium | |
| Laundry cart | **steel**, fabric, hard plastic | medium | |
| Wash tub | **steel** | medium | Galvanized |
| Washboard | **wood**, steel | medium | Some boards are glass |
| Lint roller | **hard plastic**, paper | small | |
| Lint screen | **hard plastic**, steel | medium | Edge: about 30 to 40 cm. Mesh may be plastic |
| Scouring pad | **fabric**, steel | small | Nylon pad, a rough fit for fabric. A steel wool pad is steel; which the name means is open |
| Squeegee | **rubber**, aluminum, hard plastic | medium | Edge: a window squeegee is about 30 to 45 cm, a floor one large |
| Shop paper roll | **paper**, cardboard | small | Which: a shop towel roll, about 28 cm, or a big wall roll (medium) |

### Baby

| Object | Material | Size | Flag |
|---|---|---|---|
| Crib | **wood**, steel | medium | Edge: about 1.35 to 1.4 m long. Its mattress is its own object |
| High chair | **wood**, hard plastic, steel | medium | |
| Playpen | **fabric**, aluminum, hard plastic | medium | Mesh sides, a see-through material |
| Infant car seat | **hard plastic**, fabric, foam | medium | |
| Baby swing | **steel**, hard plastic, fabric | medium | |
| Baby bottle | **hard plastic**, rubber, glass | small | The rubber is its nipple; older bottles are glass |
| Pacifier | **hard plastic**, rubber | small | Edge: about 5 to 6 cm |
| Diaper | **plastic film**, paper, fabric | small | Folded as thrown out. Fluff pulp is paper, the lining fabric |
| Potty chair | **hard plastic** | medium | Edge: about 35 to 40 cm |
| Baby gate | **wood**, steel, hard plastic | medium | |
| Baby bathtub | **hard plastic** | medium | |
| Bassinet | **fabric**, steel, plant matter, wood | medium | Which is the default: fabric on a steel frame, or a wicker basket (plant matter) on a wood stand |
| Booster seat | **hard plastic**, fabric | medium | Edge: about 35 to 45 cm |
| Baby walker | **hard plastic**, fabric, steel | medium | |
| Activity gym | **fabric**, hard plastic | medium | |
| Baby bouncer | **steel**, fabric | medium | |
| Baby rattle | **hard plastic** | small | |
| Changing table | **wood** | medium | |
| Crib mobile | **hard plastic**, fabric | medium | |
| Diaper pail | **hard plastic** | medium | |
| Sippy cup | **hard plastic** | small | |

### Pets

| Object | Material | Size | Flag |
|---|---|---|---|
| Dog crate | **steel**, hard plastic | medium | Wire crate with a plastic tray; a plastic kennel is the pet carrier's shape, bigger |
| Pet carrier | **hard plastic**, steel | medium | Edge: about 45 to 60 cm. The steel is its wire door; soft carriers are fabric |
| Litter box | **hard plastic** | medium | |
| Food bowl | **steel**, hard plastic, ceramic | small | |
| Scratching post | **fabric**, plant matter, wood | medium | Carpet over particleboard; the plant matter is sisal rope |
| Pet bed | **fabric**, foam | medium | |
| Leash | **fabric**, leather, steel | medium | Leather: proposed. Laid out about 1.8 m, large; tangled it is small. The steel is its clip |
| Aquarium | **glass**, hard plastic | medium | |
| Birdcage | **steel**, hard plastic | medium | |
| Hamster cage | **hard plastic**, steel | medium | |
| Chew toy | **rubber** | small | |
| Doghouse | **wood** | medium | Some are hard plastic |
| Collar | **fabric**, leather, steel | small | |
| Tie-out stake | **steel** | medium | Edge: about 40 to 45 cm |

## 8. Clothing

### Garments

| Object | Material | Size | Flag |
|---|---|---|---|
| T-shirt | **fabric** | medium | Garments sized laid out flat; folded it is small |
| Button-up shirt | **fabric** | medium | |
| Hoodie | **fabric** | medium | |
| Sweater | **fabric** | medium | |
| Jacket | **fabric**, leather | medium | Leather: proposed. Leather for a leather jacket |
| Winter coat | **fabric** | medium | |
| Raincoat | **vinyl**, fabric | medium | Taken as a PVC slicker; nylon and trench coats are fabric |
| Jeans | **fabric** | medium | Rivets and zipper are texture |
| Shorts | **fabric** | medium | Edge: about 35 to 55 cm laid flat |
| Sweatpants | **fabric** | medium | |
| Skirt | **fabric** | medium | |
| Dress | **fabric** | medium | |
| Overalls | **fabric**, steel | medium | Edge: about 1.3 to 1.4 m. The steel is its bib buckles |
| Baby bodysuit | **fabric** | medium | Edge: a newborn's is about 30 to 40 cm |
| Bathrobe | **fabric** | medium | |
| Nightgown | **fabric** | medium | |
| Tank top | **fabric** | medium | |
| Vest | **fabric** | medium | Which vest: a suit vest, sweater vest or puffer; all fabric, all medium |

### Shoes

| Object | Material | Size | Flag |
|---|---|---|---|
| Sneaker | **fabric**, rubber, leather | small | Leather: proposed |
| Work boot | **leather**, rubber | small | Leather: proposed |
| Hiking boot | **leather**, rubber, fabric | small | Leather: proposed |
| Cowboy boot | **leather** | medium | Leather: proposed. Edge: about 30 to 40 cm tall |
| Rain boot | **rubber** | medium | Edge: a tall one is about 35 to 40 cm, a short one small |
| Dress shoe | **leather** | small | Leather: proposed |
| Loafer | **leather** | small | Leather: proposed |
| High heel | **leather**, vinyl, hard plastic | small | Leather: proposed. The hard plastic is its heel |
| Sandal | **leather**, rubber, fabric | small | Leather: proposed. Which sandal: leather straps or a sport sandal's webbing |
| Flip-flop | **rubber** | small | Many are EVA foam, which wears much as rubber does |
| Slipper | **fabric**, rubber | small | |
| Rubber clog | **rubber** | small | Molded EVA foam; wears much as rubber does |
| Snow boot | **rubber**, fabric, leather | small | Leather: proposed. Edge: about 30 to 35 cm |

### Headwear

| Object | Material | Size | Flag |
|---|---|---|---|
| Baseball cap | **fabric**, hard plastic | small | The hard plastic is its snap strap |
| Beanie | **fabric** | small | |
| Bucket hat | **fabric** | small | |
| Cowboy hat | **fabric**, plant matter | medium | Plant matter: proposed. Felt counts as fabric; plant matter for straw ones. Edge: about 35 to 40 cm across the brim |
| Fedora | **fabric** | small | Felt counts as fabric. Edge: about 30 cm |
| Straw hat | **plant matter** | medium | Plant matter: proposed. Spans: a wide sun hat about 40 to 45 cm, a boater small |
| Visor cap | **fabric**, hard plastic | small | Which: a sun visor (brim and band) or a peaked uniform cap; taken as the sun visor |
| Top hat | **fabric** | small | Edge: about 30 to 33 cm across the brim |
| Trapper hat | **fabric**, leather | small | Leather: proposed. Faux fur counts as fabric |
| Earmuffs | **fabric**, hard plastic | small | |
| Bandana | **fabric** | small | Folded or knotted, as the paper napkin; open it is about 55 cm |
| Headscarf | **fabric** | small | Folded, as the paper napkin; open it is about 70 to 90 cm |

### Accessories

| Object | Material | Size | Flag |
|---|---|---|---|
| Sock | **fabric** | small | |
| Glove | **fabric**, leather | small | Leather: proposed. Knit or leather; work gloves are the same |
| Mitten | **fabric** | small | |
| Scarf | **fabric** | medium | Sized lying loose; laid straight it is 1.5 to 1.8 m, large |
| Belt | **leather**, steel | medium | Leather: proposed. The steel is its buckle. Sized lying loose; straight about 1 m |
| Suspenders | **fabric**, steel, leather | medium | Leather: proposed. Steel clips, leather tabs |
| Tie | **fabric** | medium | About 1.4 m straight; a loose heap is small |
| Bow tie | **fabric** | small | |
| Handkerchief | **fabric** | small | Folded, as the paper napkin; open it is about 40 cm |
| Hair clip | **hard plastic**, steel | small | A claw clip; a barrette is steel |
| Wristband | **fabric** | small | Which: a terry sweatband; a silicone band is rubber, a hospital band hard plastic |
| Shoelace | **fabric** | small | Sized lying loose; straight it is 0.7 to 1.5 m |
| Bobby pin | **steel** | tiny | |
| Clothing button | **hard plastic**, steel, wood | tiny | |
| Hair tie | **fabric**, rubber | tiny | Elastic core under its fabric. Edge: about 4 to 5 cm |
| Sleep mask | **fabric** | small | |

### Luggage

| Object | Material | Size | Flag |
|---|---|---|---|
| Hard suitcase | **hard plastic**, aluminum, vinyl | medium | Vinyl over board for older cases, aluminum frames and some all-aluminum ones |
| Rolling suitcase | **fabric**, hard plastic, aluminum | medium | Taken as soft-sided; the aluminum is its pull handle |
| Backpack | **fabric**, hard plastic | medium | |
| Duffel bag | **fabric** | medium | |
| Purse | **leather**, vinyl, fabric | small | Leather: proposed. Edge: a body of 25 to 35 cm; its strap laid out is longer |
| Briefcase | **leather**, hard plastic, steel | medium | Leather: proposed. Hard plastic attache cases; steel latches |
| Tote bag | **fabric** | medium | |
| Garment bag | **fabric**, vinyl | medium | |
| Steamer trunk | **wood**, steel, fabric, leather | medium | Leather: proposed. Fabric or steel sheet over a wood frame; leather handles |
| Fanny pack | **fabric**, hard plastic | small | Edge: a pouch about 30 to 35 cm; the hard plastic is its buckle |
| Lunchbox | **steel**, hard plastic, fabric | small | Steel taken as the default for its age, to about 1985; plastic after, soft bags fabric |
| Messenger bag | **fabric**, leather | medium | Leather: proposed |
| Gun case | **hard plastic**, fabric, aluminum | medium | Which: a hard or soft rifle case; a pistol case is small |
| Toiletry bag | **fabric**, vinyl | small | |

### Workwear

| Object | Material | Size | Flag |
|---|---|---|---|
| Hard hat | **hard plastic**, fabric | small | Edge: about 30 cm. The fabric is its suspension webbing |
| Safety goggles | **hard plastic**, fabric | small | The fabric is its elastic strap |
| Ear defenders | **hard plastic**, foam, vinyl | small | Vinyl over foam cushions |
| Welding mask | **hard plastic**, glass | small | Edge: about 30 cm |
| Disposable face mask | **fabric** | small | Nonwoven, a rough fit; its nose wire is texture |
| High-visibility vest | **fabric** | medium | |
| Coveralls | **fabric** | large | Edge: about 1.5 to 1.6 m laid flat |
| Apron | **fabric**, leather, vinyl | medium | Leather: proposed. Canvas shop apron; leather for welding, vinyl for wet work |
| Rubber glove | **rubber** | small | |
| Knee pads | **hard plastic**, foam, fabric | small | |
| Tool belt | **leather**, fabric, steel | medium | Leather: proposed. Many are canvas or nylon; the steel is its buckle |
| Rubber waders | **rubber**, fabric | medium | Edge: chest waders about 1.4 to 1.5 m; hip waders smaller |

## 9. Personal

### Bathroom

| Object | Material | Size | Flag |
|---|---|---|---|
| Toothbrush | **hard plastic** | small | |
| Razor | **hard plastic**, steel | small | Taken as a throwaway razor; a safety razor is steel |
| Hairbrush | **hard plastic**, wood, rubber | small | Rubber for a paddle brush's cushion |
| Comb | **hard plastic** | small | |
| Hair dryer | **hard plastic**, rubber | small | Edge: about 25 to 30 cm. The rubber is its cord |
| Curling iron | **hard plastic**, steel, rubber | small | Edge: about 30 to 35 cm. The rubber is its cord |
| Nail clippers | **steel** | small | About 6 cm; tiny's budget would do |
| Bar of soap | **wax** | small | Rough fit: cracks and crazes as wax, but softens and wears away in water |
| Toilet paper roll | **paper**, cardboard | small | The cardboard is its core |
| Lipstick | **hard plastic**, aluminum, wax | small | The wax is the stick; aluminum cases |
| Cotton swab | **hard plastic**, paper, fabric | small | Paper sticks; cotton tips counted as fabric. Thin: tiny's budget would do |
| Bathroom scale | **hard plastic**, steel, glass | small | Edge: about 30 cm |
| Shower caddy | **steel**, hard plastic | medium | Which: a hanging wire caddy, about 60 cm; a corner pole caddy large |
| Tampon applicator | **hard plastic**, paper | small | |
| Bath pouf | **woven plastic** | small | Nylon netting, a rough fit |
| Contact lens case | **hard plastic** | small | Edge: about 6 cm |
| Cotton ball | **fabric** | tiny | Loose cotton fiber, a rough fit |
| Dental floss container | **hard plastic** | tiny | Edge: about 5 cm |
| Electric shaver | **hard plastic**, steel | small | |
| Hair clipper | **hard plastic**, steel, rubber | small | The rubber is its cord |
| Hair roller | **hard plastic**, foam | small | Foam for soft rollers |
| Hair straightener | **hard plastic**, aluminum, rubber | small | Edge: about 25 to 30 cm. Aluminum plates; the rubber is its cord |
| Makeup brush | **wood**, aluminum, hair | small | Hair: proposed, for its bristles, natural or nylon. Aluminum ferrule; many handles are plastic |
| Nail file | **cardboard**, steel | small | Taken as an emery board, a rough fit; metal files steel |
| Shower cap | **plastic film** | small | |
| Soap dish | **ceramic**, hard plastic | small | Ceramic: proposed |
| Toothbrush holder | **ceramic**, hard plastic | small | Ceramic: proposed |
| Tweezers | **steel** | small | |

### Belongings

| Object | Material | Size | Flag |
|---|---|---|---|
| Key ring | **steel**, brass | small | Brass: proposed. Taken with keys: the ring steel, the keys plated brass |
| Wallet | **leather**, vinyl, fabric | small | Leather: proposed |
| Eyeglasses | **hard plastic**, glass, steel | small | Most lenses are plastic now, glass older; steel frames |
| Sunglasses | **hard plastic**, glass | small | |
| Wristwatch | **steel**, leather, glass, hard plastic | small | Leather: proposed. Leather straps; digital watches are hard plastic |
| Pocket watch | **brass**, glass, steel | small | Brass: proposed. Edge: a case of about 5 cm, its chain longer |
| Ring | **brass** | tiny | Brass: proposed. Brass a rough fit for gold, silver and costume metal |
| Necklace | **brass**, steel | small | Brass: proposed. Sized lying coiled; brass a rough fit for gold and silver |
| Photograph | **paper** | small | |
| ID card | **hard plastic** | small | |
| Umbrella | **fabric**, steel, hard plastic, wood | medium | Closed; wood for a hooked handle |
| Coin | **copper** | tiny | Copper: proposed. Taken as a penny; nickel and quarter are cupronickel, which dulls and doesn't rust |
| Pocket mirror | **glass**, hard plastic | small | |
| Jewelry box | **wood**, fabric, glass | small | The fabric is its lining, the glass its mirror |
| Piggy bank | **ceramic**, hard plastic | small | Ceramic: proposed |
| Bracelet | **brass**, steel | small | Brass: proposed. Brass a rough fit for gold and silver |
| Earring | **brass** | tiny | Brass: proposed. Brass a rough fit for gold and silver |
| Eyeglass case | **hard plastic**, vinyl, fabric | small | A hard shell under vinyl or fabric |
| Trinket dish | **ceramic**, glass | small | Ceramic: proposed |
| Pocket knife | **steel**, hard plastic, wood, bone, brass | small | Handle scales are plastic, wood or bone, with steel or brass caps |

### Vices

| Object | Material | Size | Flag |
|---|---|---|---|
| Cigarette butt | **paper**, fabric | tiny | Fabric for its filter fibers, a rough fit |
| Cigarette pack | **cardboard**, plastic film, paper | small | The film is its wrap, the paper its foil liner |
| Cigar | **plant matter** | small | Plant matter: proposed |
| Ashtray | **glass**, ceramic, aluminum | small | Ceramic: proposed. Aluminum for a diner's stamped tray |
| Pocket lighter | **hard plastic**, steel | small | Steel for a flip-top lighter |
| Matchbook | **cardboard** | tiny | Edge: about 4 to 5 cm |
| Tobacco pipe | **wood**, hard plastic | small | Hard plastic stem; corncob pipes are plant matter |
| Vape pen | **aluminum**, hard plastic | small | |
| Shot glass | **glass** | small | |
| Hip flask | **steel**, leather | small | Leather: proposed |
| Playing card | **paper** | small | |
| Dice | **hard plastic** | tiny | |
| Poker chip | **hard plastic** | tiny | Clay composite chips crack as hard plastic does |
| Rolling papers | **paper**, cardboard | small | |
| Matchbox | **cardboard** | small | Edge: a pocket box about 5 cm, a kitchen box 11 cm. Its matches left out |
| Chewing tobacco tin | **cardboard**, steel, hard plastic | small | Which: a round snuff can (fiberboard sides, steel lid, plastic since) or a flat plug tobacco tin, all steel |
| Cigar box | **wood**, cardboard | small | |

### Medical

| Object | Material | Size | Flag |
|---|---|---|---|
| Wheelchair | **steel**, vinyl, rubber, aluminum | medium | Aluminum for light frames |
| Walker | **aluminum**, rubber, hard plastic | medium | |
| Crutch | **aluminum**, wood, rubber, foam | medium | |
| Cane | **wood**, aluminum, rubber | medium | |
| IV stand | **steel**, hard plastic | large | Standing about 1.8 to 2.1 m |
| Syringe | **hard plastic**, steel, rubber | small | |
| Bandage | **fabric** | small | Which: a rolled gauze or elastic bandage; a sticking plaster is tiny |
| Thermometer | **hard plastic**, glass | small | Glass for the old mercury kind |
| Blood pressure cuff | **fabric**, rubber, hard plastic | small | Rolled; laid open with its tube about 50 cm, medium |
| Oxygen tank | **aluminum**, steel, brass | medium | Brass: proposed. Taken as a portable cylinder, about 75 cm; big steel ones large. Brass valve |
| Stretcher | **aluminum**, fabric, vinyl | large | Which: a folding canvas litter or an ambulance cot; both about 2 m |
| Prosthetic leg | **hard plastic**, aluminum, foam | medium | Older legs are wood |
| Hearing aid | **hard plastic** | tiny | |
| First aid kit | **hard plastic**, steel | small | Its contents left out |
| Pill organizer | **hard plastic** | small | |
| CPAP machine | **hard plastic** | small | Its hose taken as a loose part; laid out it is about 1.8 m |
| Glucose meter | **hard plastic** | small | |
| Heating pad | **fabric**, rubber | medium | The rubber is its cord |
| Hot water bottle | **rubber** | medium | Edge: a 2 litre bottle is about 33 to 35 cm |
| Inhaler | **hard plastic**, aluminum | small | |
| Shower chair | **aluminum**, hard plastic | medium | |
| Eyewash station | **steel**, hard plastic | medium | Which: a plumbed pedestal, about 1 m; a wall station of bottles is small |

## 10. Military

### Protective gear

| Object | Material | Size | Flag |
|---|---|---|---|
| Combat helmet | **steel**, fiberglass, fabric | small | Fiberglass: proposed. Steel taken as the default (M1); modern aramid shells taken as fiberglass, a rough fit. The fabric is its strap and cover |
| Gas mask | **rubber**, glass, hard plastic, fabric | small | The filter is its own object, rule 4. The glass is its eyepieces; straps rubber or fabric |
| Gas mask filter | **steel**, aluminum, hard plastic | small | Older canisters steel or aluminum, newer plastic. The charcoal inside is contents |
| Chemical suit | **fabric**, rubber, plastic film | large | Laid out about 1.7 m, rule 14; crumpled medium. Which suit: a charcoal-lined MOPP suit as fabric; a coated hazmat suit would be rubber or vinyl, a paper-like Tyvek one film |
| Body armor vest | **fabric**, ceramic, steel | medium | Ceramic: proposed. The ceramic or steel is its plates, often taken out |
| Load-bearing vest | **fabric**, hard plastic | medium | The hard plastic is its buckles |
| Field jacket | **fabric** | medium | |
| Combat boot | **leather**, rubber, fabric | small | Leather: proposed. Edge: about 30 cm long. Fabric for newer boots' uppers |
| Ballistic goggles | **hard plastic**, fabric | small | The lens is clear hard plastic; the fabric is its strap |
| Riot shield | **hard plastic** | medium | Clear, so it takes a see-through material, as the class defaults say |
| Riot helmet | **hard plastic**, foam, fabric | small | Edge: about 30 cm with its visor. The foam is its liner |
| Dog tags | **steel**, aluminum | tiny | Edge: a tag is 5 cm; on its chain it lies about 10 cm across |

### Ammo & supplies

| Object | Material | Size | Flag |
|---|---|---|---|
| Ammo crate | **wood**, steel, fabric | medium | The steel is its hinges and latches, the fabric its rope handles |
| Ammo can | **steel** | small | Edge: a .50 cal can is about 30 cm; a 20 mm can is medium |
| Ammo belt | **brass**, steel, copper | medium | Brass, copper: proposed. Taken as linked machine gun rounds: brass cases, steel links, copper-jacketed bullets; a cloth cartridge belt would be fabric |
| Ammo magazine | **steel**, aluminum, hard plastic | small | Steel taken as the default; M16 magazines aluminum, newer ones polymer |
| Shell casing | **brass**, steel | tiny | Brass: proposed. Steel-cased rounds are lacquered steel. A .50 cal casing is about 10 cm, small |
| Artillery shell casing | **brass**, steel | medium | Brass: proposed. Edge: a 105 mm casing is about 37 cm; 40 mm and 75 mm ones are small |
| Ration pack | **plastic film** | small | Taken as an MRE's outer pouch; what's inside is contents, rule 6 |
| Ration box | **cardboard** | medium | Which box: taken as a case of MREs, about 42 cm; a WWII K-ration box is small waxed card |
| Supply crate | **wood**, hard plastic, steel | medium | Plastic crates are newer; the steel is hinges and latches |
| Airdrop container | **aluminum**, fabric | medium | Which container: taken as a metal drop canister about 1.5 m with its chute, edge of large; a cargo bundle is fabric on a plywood skid |
| Smoke canister | **steel** | small | |
| Signal flare | **aluminum**, hard plastic | small | Taken as a hand-held military pop flare; a road flare is a waxed paper tube |
| Cartridge box | **cardboard**, hard plastic | small | The hard plastic is an inner tray in some |

### Field gear

| Object | Material | Size | Flag |
|---|---|---|---|
| Canteen | **aluminum**, hard plastic, steel, fabric | small | Which is the default: aluminum to the 1960s, plastic since, early ones steel. The fabric is its cover |
| Mess kit | **aluminum**, steel | small | Older kits steel |
| Rucksack | **fabric**, hard plastic, aluminum | medium | The hard plastic is its buckles; the aluminum a frame on some |
| Field radio | **aluminum**, steel, rubber | small | Edge: a backpack radio is about 30 cm. The steel is its antenna, the rubber its seals and handset cord |
| Field telephone | **hard plastic**, leather, fabric | small | Leather: proposed. Bakelite counts as hard plastic; its case is leather or canvas |
| Entrenching tool | **steel**, wood | medium | Unfolded about 60 cm; folded about 25 cm, small. Older ones have a wood handle |
| Binoculars | **aluminum**, glass, rubber | small | The glass is its lenses; newer bodies rubber-armored |
| Compass | **aluminum**, hard plastic | small | |
| Poncho | **fabric** | large | Spread about 2.3 m, rule 14; crumpled medium. Coated nylon counts as fabric |
| Map case | **fabric**, plastic film | small | Edge: about 30 to 35 cm. The film is its clear window; older cases leather |
| Jerrycan | **steel**, hard plastic | medium | Plastic cans are newer |
| Military tent | **fabric**, wood, aluminum | large | Spans: a pitched two-man tent is about 2 m; a squad tent is huge. Poles wood or aluminum |

### Fortifications

| Object | Material | Size | Flag |
|---|---|---|---|
| Sandbag | **woven plastic**, fabric | medium | Spec |
| Barrier basket | **steel**, woven plastic | medium | Steel mesh, see-through. Its liner is nonwoven geotextile, taken as woven plastic, a rough fit. Edge: units run 0.6 to 2.2 m tall. The fill is contents |
| Tank trap | **steel** | large | Taken as a steel hedgehog, about 1.5 to 2 m across; concrete dragon's teeth are another |
| Concertina wire | **steel** | medium | Spans: a closed coil is about 90 cm; stretched out it runs 10 m or more, huge. Thin wire, see-through as mesh |
| Camouflage net | **fabric**, woven plastic | huge | Spread, a section is 3 m or more, rule 14; heaped about 1.5 to 2 m, large |
| Boom barrier | **steel**, aluminum, wood | huge | Edge: arms run about 3 to 6 m; a short checkpoint pole is large |
| Sentry box | **wood**, steel | large | Steel and concrete ones too |
| Guard tower section | **wood**, steel | large | Which part a section is is unclear; taken as a frame piece about 3 m, edge of huge |
| Bunker door | **steel** | large | |

## 11. Play

### Toys

| Object | Material | Size | Flag |
|---|---|---|---|
| Doll | **hard plastic**, rubber, fabric | small | Soft vinyl head and limbs counted as rubber; fabric for its clothes. Spans: a fashion doll 29 cm, a baby doll medium |
| Teddy bear | **fabric**, hard plastic | small | Edge: about 25 to 40 cm. The hard plastic is its eyes and nose |
| Toy car | **aluminum**, hard plastic | small | Die-cast zinc, a rough fit: ages as aluminum does. Bigger plastic cars are small too |
| Toy truck | **steel**, hard plastic, rubber | medium | Taken as a pressed steel truck, about 35 to 50 cm; plastic ones are often small |
| Building block | **hard plastic**, wood | tiny | Which: a snap brick or a toddler's block; both about 2 to 5 cm |
| Rubber ball | **rubber** | small | Spans: a bouncy ball is tiny |
| Board game box | **cardboard** | medium | Edge: about 27 by 40 cm. Its contents left out |
| Jigsaw piece | **cardboard** | tiny | |
| Action figure | **hard plastic** | small | |
| Toy robot | **hard plastic**, steel | small | Steel for tin robots |
| Marble | **glass** | tiny | |
| Spinning top | **wood**, hard plastic, steel | small | Steel for tin tops |
| Game controller | **hard plastic**, rubber | small | The rubber is its cord |
| Handheld game console | **hard plastic**, glass | small | |
| Rubber duck | **rubber** | small | Soft vinyl, counted as rubber |
| Game console | **hard plastic** | small | Edge: about 25 to 30 cm |
| Ride-on toy car | **hard plastic** | medium | |
| Sand pail | **hard plastic**, steel | small | Steel for old tin pails |
| Dollhouse | **wood**, hard plastic | medium | |
| Fidget spinner | **hard plastic**, steel | small | The steel is its bearing |
| Foam floor tile | **foam** | medium | EVA foam; about 60 cm |
| Game cartridge | **hard plastic** | small | |
| Kite | **plastic film**, fabric, wood | medium | Which is the default: a cheap film kite or a nylon one; wood spars |
| Play kitchen | **hard plastic**, wood | medium | |
| Rocking horse | **wood**, fabric | medium | Fabric for plush ones |
| Shape sorter | **hard plastic**, wood | small | |
| Stacking ring toy | **hard plastic**, wood | small | |
| Toy dinosaur | **hard plastic**, rubber | small | |
| Toy train | **wood**, hard plastic, steel | small | Which is the default: a wooden engine, a plastic one or a tin one |
| Toy train track | **wood**, hard plastic, steel | small | One piece; steel for an electric set's track |
| Toy xylophone | **wood**, steel, hard plastic | small | Edge: about 30 to 40 cm |
| Yo-yo | **hard plastic**, wood | small | Edge: about 5.5 to 6 cm |

### Playground

| Object | Material | Size | Flag |
|---|---|---|---|
| Kiddie pool | **hard plastic**, vinyl | medium | Edge: a rigid pool about 1.2 to 1.5 m; inflatable ones vinyl and often large |
| Above-ground pool panel | **steel**, vinyl, hard plastic | medium | Which piece: taken as a wall sheet section, about 1.2 m tall; cut from a long roll, any length. Vinyl liner, plastic rail cap |
| Inflatable raft | **vinyl** | large | Inflatable vinyl, no cloth backing. Which: a dinghy or a pool lounger; both about 1.8 m |
| Pool ladder | **hard plastic**, steel | medium | Taken as an above-ground pool's A-frame; a steel in-ground ladder is about the same |
| Swing set | **steel**, hard plastic, wood | large | Edge: a backyard set about 3 m; wooden play sets huge |
| Slide | **steel**, hard plastic | large | Spans: a playground slide about 3 m, a toddler's plastic slide medium |
| Trampoline | **steel**, woven plastic, vinyl, foam | huge | A backyard one about 3.7 to 4.3 m; a mini one medium. Vinyl pad covers |
| Sandbox | **wood**, hard plastic | medium | Spans: a wood frame about 1.2 to 1.8 m; a plastic turtle about 1 m. Its sand left out |
| Seesaw | **steel**, wood, hard plastic | large | Edge: about 2.5 to 3.6 m |
| Spring rider | **hard plastic**, steel | medium | The steel is its spring |
| Merry-go-round | **steel**, wood | large | Spans: about 1.8 to 3 m; wood for older decks |
| Pool float | **vinyl** | medium | Inflatable vinyl. Which: a ring about 1 m, or a lounger about 1.8 m, large |
| Playhouse | **hard plastic**, wood | medium | Edge: a plastic one about 1.3 to 1.5 m; a wooden one is large |
| Climbing dome | **steel** | huge | Edge: about 3 to 4.5 m |
| Monkey bars | **steel** | large | Spans: about 2.5 to 4 m |
| Tetherball pole | **steel**, rubber, fabric | large | Edge: 3 m tall; rubber ball, fabric rope |
| Tire swing | **rubber**, steel, fabric | medium | Taken with short chains or rope; hung from a branch it is large. Its tire may share the car tire's spec |

### Sports

| Object | Material | Size | Flag |
|---|---|---|---|
| Baseball bat | **wood**, aluminum | medium | |
| Baseball glove | **leather** | small | Leather: proposed. Edge: about 28 to 33 cm |
| Football | **leather**, rubber | small | Leather: proposed. Taken as an American football; rubber for cheap ones |
| Basketball | **rubber**, leather | small | Leather: proposed |
| Soccer ball | **vinyl**, leather | small | Leather: proposed. Synthetic panels peel from their backing as vinyl does |
| Tennis racket | **aluminum**, hard plastic, wood | medium | Graphite frames counted as hard plastic, a rough fit; wood for old ones. Strings are see-through, as mesh |
| Golf club | **steel**, rubber, wood | medium | Taken as an iron; wood for an old driver |
| Golf bag | **fabric**, hard plastic, vinyl | medium | |
| Hockey stick | **wood**, hard plastic | large | Edge: an adult stick about 1.5 to 1.6 m; a junior one medium. Composite counted as hard plastic |
| Bowling ball | **hard plastic** | small | Resin, cracks and chips as hard plastic does |
| Bowling pin | **wood**, hard plastic | medium | Edge: about 38 cm. Maple under a plastic coat |
| Skateboard | **wood**, aluminum, hard plastic | medium | Aluminum trucks; plastic wheels |
| Bike helmet | **rigid foam**, hard plastic | small | Rigid foam: proposed in tags.md. Edge: about 25 to 30 cm |
| Ski | **hard plastic**, wood, steel | large | Composite counted as hard plastic, a rough fit; wood core or old wooden skis; steel edges |
| Basketball hoop | **hard plastic**, steel, fabric | medium | Which: taken as a backboard and rim, about 1.1 m; a portable hoop on its base is huge. Fabric net |
| Cornhole board | **wood** | medium | |
| Dartboard | **plant matter**, steel, cork | medium | Plant matter: proposed. Edge: about 45 cm. Sisal bristle; cork for cheap boards |
| Sled | **hard plastic**, wood, steel | medium | Which is the default: a plastic sled or a wooden one on steel runners |

### Fitness

| Object | Material | Size | Flag |
|---|---|---|---|
| Treadmill | **steel**, hard plastic, rubber | large | |
| Exercise bike | **steel**, hard plastic | medium | |
| Weight bench | **steel**, vinyl, foam | medium | Edge: with uprights it can pass 1.5 m |
| Barbell | **steel** | large | |
| Dumbbell | **cast iron**, steel, rubber | small | Edge: about 25 to 40 cm; rubber for coated hex heads |
| Weight plate | **cast iron**, rubber | medium | Spans: a 45 lb plate is about 45 cm; small plates small |
| Rowing machine | **steel**, aluminum, hard plastic | large | |
| Punching bag | **vinyl**, leather, steel | medium | Leather: proposed. Its fill left out; the steel is its chains |
| Yoga mat | **foam** | medium | Rolled; flat it is about 1.7 m. PVC foam, a rough fit |
| Jump rope | **rubber**, hard plastic, fabric | medium | Sized lying loose. PVC cord counted as rubber; cotton ropes fabric |
| Kettlebell | **cast iron**, vinyl | small | Edge: about 25 to 30 cm |
| Stair climber | **steel**, hard plastic | large | Which: a gym stepper about 1.5 to 2 m; a mini stepper is small |
| Pull-up bar | **steel**, foam | medium | |
| Exercise ball | **vinyl** | medium | Inflatable vinyl, no cloth backing |

## 12. Hobby

### Music

| Object | Material | Size | Flag |
|---|---|---|---|
| Acoustic guitar | **wood**, steel, hard plastic | medium | |
| Electric guitar | **wood**, steel, hard plastic | medium | |
| Upright piano | **wood**, cast iron, steel, hard plastic, fabric | medium | Edge: about 1.4 to 1.55 m wide. The cast iron is its plate, the fabric its felt hammers; old keys are ivory, bone roughly |
| Electric keyboard | **hard plastic** | medium | |
| Drum | **wood**, steel, plastic film | medium | Which drum: taken as a kit's snare or bass drum. The head is mylar, plastic film roughly; some shells are steel |
| Cymbal | **brass** | medium | Brass: proposed. Bronze, brass fits roughly. Edge: hi-hats are about 36 cm, crashes 40 to 46 |
| Trumpet | **brass** | medium | Brass: proposed |
| Saxophone | **brass**, leather | medium | Brass: proposed. Leather: proposed, its key pads |
| Violin | **wood** | medium | |
| Accordion | **hard plastic**, cardboard, fabric, leather | medium | Celluloid over a wood body, taken as hard plastic. The bellows are cloth-covered card; leather: proposed, its straps |
| Harmonica | **steel**, hard plastic, wood | small | The wood is older combs |
| Tambourine | **wood**, steel, plastic film, hard plastic | small | The steel is its jingles, the film its head |
| Guitar amplifier | **wood**, vinyl, fabric, steel | medium | Particle board or plywood in vinyl covering, a cloth grille |
| Music stand | **steel** | medium | Edge: a folding wire stand reaches about 1.5 m raised |
| Guitar case | **wood**, vinyl, fabric, foam, hard plastic | medium | Taken as a hard case, plywood in vinyl; gig bags are fabric and foam, molded cases hard plastic |

### Crafts

| Object | Material | Size | Flag |
|---|---|---|---|
| Sewing machine | **hard plastic**, cast iron, aluminum, steel | medium | Which era: a plastic one taken; older heads are cast iron or aluminum |
| Yarn ball | **fabric** | small | Yarn, fabric roughly |
| Knitting needles | **aluminum**, hard plastic, wood | medium | Edge: straight needles are 25 to 35 cm |
| Thread spool | **hard plastic**, wood, fabric | small | Edge: about 5 to 7 cm. Wood spools are older; the thread counts as fabric |
| Easel | **wood**, aluminum | large | Spans: a standing easel is about 1.6 to 1.9 m, a tabletop one small |
| Paintbrush | **wood**, steel, hair, hard plastic | small | Hair: proposed, the bristles; nylon bristles take hard plastic roughly. Artist or house brush, both small |
| Paint palette | **hard plastic**, wood | small | Edge: wood palettes reach about 40 cm |
| Model kit box | **cardboard** | small | Edge: boxes run 25 to 40 cm. The kit's parts are contents |
| Camera | **hard plastic**, aluminum, glass | small | The glass is its lens; older bodies are metal |
| Tripod | **aluminum**, hard plastic | medium | Folded about 60 cm, standing up to about 1.5 m |
| Pottery wheel | **steel**, aluminum, hard plastic | medium | Kick wheels are wood with a heavy flywheel |
| Fabric bolt | **fabric**, cardboard | medium | The cardboard is its flat core |
| Glue gun | **hard plastic** | small | |
| Camcorder | **hard plastic**, glass | small | Spans: 1980s full-size VHS ones are about 40 cm, medium |
| Crayon | **wax**, paper | small | Edge: about 9 cm by 8 mm; tiny's budget would do |
| Modeling clay tub | **hard plastic**, cardboard, steel | small | The clay is contents. Older cans are card with steel ends. Edge: a usual tub is about 6 to 8 cm |
| Sewing box | **hard plastic**, wood, steel | small | Edge: about 30 to 35 cm. Older ones are wood or wicker (wood, as rule 8), or a cookie tin |

### Collectibles

| Object | Material | Size | Flag |
|---|---|---|---|
| Trophy | **hard plastic**, stone, wood, brass | small | Stone: proposed, a marble base. Brass: proposed, metal cups. Spans: 15 to 60 cm |
| Figurine | **ceramic**, hard plastic | small | Ceramic: proposed (porcelain); resin ones take hard plastic |
| Snow globe | **glass**, hard plastic | small | The water is contents |
| Bobblehead | **hard plastic**, ceramic | small | Ceramic: proposed, 1960s ones are ceramic or papier-mache |
| Commemorative plate | **ceramic** | small | Ceramic: proposed |
| Souvenir spoon | **steel** | small | Silver plate taken as steel, plated; pewter ones fit aluminum roughly |
| Model ship | **wood**, fabric, hard plastic | medium | Spans: 30 to 90 cm; a ship in a bottle is small and glass |
| Coin collection book | **cardboard**, hard plastic | small | The coins are contents, rule 6, though they are what it shows; albums have plastic slides |
| Music box | **wood**, brass, steel | small | Brass: proposed, its comb and drum works |
| Beer stein | **ceramic**, aluminum, glass | small | Ceramic: proposed. The aluminum is its pewter lid, a rough fit |
| Trading card | **cardboard** | small | Plain paperboard, rule 3. Edge: about 9 cm, tiny's budget would do |
| Medal | **brass**, fabric | small | Brass: proposed; cast zinc medals fit roughly. The fabric is its ribbon; together about 10 cm |
| Award ribbon | **fabric**, cardboard | small | The cardboard is the rosette's center |
| Flag display case | **wood**, glass | medium | The folded flag is contents |
| Pennant | **fabric** | medium | Felt. Spans: 30 to 75 cm |
| Shadow box | **wood**, glass | small | Edge: 25 to 40 cm. What's mounted inside is contents |

### Camping

| Object | Material | Size | Flag |
|---|---|---|---|
| Tent | **fabric**, fiberglass, aluminum | large | Fiberglass: proposed, its poles. Taken pitched: a 2 person dome about 2.1 m, a family tent over 3 m; packed it is medium |
| Sleeping bag | **fabric** | large | Taken spread open, about 2 m; rolled in its sack about 45 cm, medium |
| Camp lantern | **steel**, glass, hard plastic | medium | Edge: a liquid fuel one is about 35 cm, a propane head about 25. LED ones are hard plastic |
| Flashlight | **hard plastic**, aluminum, glass | small | Spans: a 4 D cell flashlight is about 37 cm; Maglite-style ones are aluminum |
| Camp stove | **steel** | medium | Spans: a 2 burner box stove is about 55 cm, a single burner small |
| Camp chair | **steel**, fabric | medium | Frame first, as the lawn chair's tag line |
| Cooler | **hard plastic**, rigid foam, steel | medium | Rigid foam: proposed, its insulation, and cheap coolers are all foam. 1950s to 70s coolers are steel |
| Hammock | **fabric**, wood, steel | large | Edge: about 2.5 to 3.5 m end to end with its ropes. Wood spreader bars, steel rings |
| Tarp | **woven plastic**, fabric, aluminum | large | Spans: an 8 by 10 ft tarp is about 3 m, bigger ones huge; crumpled it is medium. Canvas ones fabric; the aluminum is its grommets |
| Camp kettle | **aluminum**, steel | small | Enameled steel ones too |
| Tent stake | **steel**, aluminum, hard plastic | small | |
| Propane camp cylinder | **steel** | small | The valve is brass, small enough for the texture |
| Pop-up canopy | **steel**, fabric, aluminum, hard plastic | large | Edge: a 10 by 10 ft one is 3 m a side; folded about 1.5 m. Frame first |

### Hunting & fishing

| Object | Material | Size | Flag |
|---|---|---|---|
| Fishing rod | **fiberglass**, cork, foam, steel | large | Fiberglass: proposed; graphite rods fit it roughly, bamboo ones are wood. Its reel is its own object |
| Fishing reel | **hard plastic**, aluminum, steel | small | Graphite bodies taken as hard plastic; better reels aluminum |
| Tackle box | **hard plastic**, steel, aluminum | medium | Edge: about 35 to 45 cm; older boxes are steel or aluminum |
| Fishing lure | **hard plastic**, steel, wood, rubber | small | Edge: most are 5 to 10 cm. Soft baits take rubber roughly; the steel is its hooks |
| Bobber | **hard plastic**, cork, wood, foam | tiny | Edge: round ones 2 to 5 cm, bigger and pencil floats small. Cork and balsa floats are older |
| Landing net | **aluminum**, woven plastic | medium | The net takes woven plastic, as the mesh fruit bag does |
| Duck decoy | **hard plastic**, wood, cork | medium | Edge: about 35 to 40 cm; old ones are carved wood or cork |
| Deer stand | **steel**, fabric, wood | huge | Which: taken as a ladder stand, 3.5 to 5.5 m; a hang-on stand is about 80 cm, homemade ones wood |
| Animal trap | **steel** | small | Which: a leg-hold or snap trap taken; a wire cage trap is about 80 cm, medium |
| Bow | **aluminum**, fiberglass, wood, hard plastic | medium | Which: a compound bow taken, about 0.9 m; recurves and longbows are wood and fiberglass, 1.5 to 1.8 m |
| Arrow | **aluminum**, fiberglass, wood, hard plastic, feathers | medium | Fiberglass and feathers: proposed. Carbon shafts, the most common now, take fiberglass roughly; plastic vanes are hard plastic |
| Crab pot | **steel**, woven plastic | medium | Plastic-coated wire mesh; collapsible ring nets are woven plastic |
| Bait bucket | **hard plastic**, rigid foam | small | Rigid foam: proposed, foam minnow buckets. Edge: about 25 to 35 cm |
| Shotgun shell | **hard plastic**, brass, paper | small | Edge: about 7 cm, tiny's budget would do. Brass: proposed, its base; old hulls are paper |
| Hunting knife | **steel**, leather, brass, wood, hard plastic | small | Which: a stacked leather handle with a brass guard taken; others are wood or plastic |

## 13. Tools

### Hand tools

| Object | Material | Size | Flag |
|---|---|---|---|
| Hammer | **steel**, wood, fiberglass, rubber | medium | Edge: a claw hammer is about 33 cm. Fiberglass: proposed, some handles |
| Wrench | **steel** | small | |
| Screwdriver | **steel**, hard plastic, wood | small | |
| Pliers | **steel**, rubber | small | Dipped grips are vinyl, rubber taken roughly |
| Hand saw | **steel**, wood, hard plastic | medium | |
| Crowbar | **steel** | medium | |
| Axe | **steel**, wood, fiberglass | medium | Fiberglass: proposed, some handles. A hatchet is small |
| Sledgehammer | **steel**, wood, fiberglass | medium | Fiberglass: proposed, some handles |
| Tape measure | **hard plastic**, steel | small | |
| Level | **aluminum**, wood, hard plastic | medium | Older levels are wood |
| C-clamp | **steel**, cast iron | small | Cheap ones are cast iron |
| Toolbox | **steel**, hard plastic | medium | |
| Ladder | **aluminum**, fiberglass, wood | large | Fiberglass: proposed. Collapsed, a 16 ft extension ladder is about 2.6 m; 20 ft and up, or one extended, is huge |
| Stepladder | **aluminum**, fiberglass, wood | large | Fiberglass: proposed. Spans: a 6 ft one is about 1.8 m, a 4 ft one medium |
| Putty knife | **steel**, hard plastic, wood | small | |
| Fire extinguisher | **steel**, aluminum, hard plastic, rubber | medium | The aluminum is its valve head, the rubber its hose |
| Car jack | **steel** | medium | Which: a scissor jack taken, about 40 cm; a bottle jack is small |
| Creeper | **hard plastic**, steel, wood, vinyl | medium | Older ones are wood or steel with a vinyl pad |
| Funnel | **hard plastic**, steel | small | |
| Grease gun | **steel**, rubber | medium | Edge: about 35 to 45 cm |
| Jack stand | **steel** | small | Edge: about 28 cm lowered, 45 raised |
| Rolling tool chest | **steel**, hard plastic | medium | A top chest on a cabinet reaches about 1.5 to 1.7 m, large |
| Sawhorse | **wood**, steel, hard plastic | medium | |
| Socket set | **hard plastic**, steel | small | The case and ratchet; loose sockets are the socket object. Edge: big sets' cases are medium |
| Splitting maul | **steel**, wood, fiberglass | medium | Fiberglass: proposed, some handles |
| Tire iron | **steel** | medium | |
| Caulk gun | **steel**, hard plastic | medium | Edge: about 30 to 40 cm |
| Drain snake | **steel**, hard plastic | medium | Taken as a drum auger or toilet auger; a loose cable runs metres |
| Step stool | **hard plastic**, steel, wood | medium | Spans: a plastic step is about 25 cm, a folding steel one about 55 |
| Utility knife | **hard plastic**, steel, aluminum | small | Die-cast zinc bodies take aluminum roughly |
| Utility lighter | **hard plastic**, steel | small | Edge: about 25 to 30 cm |
| Anvil | **steel**, cast iron | medium | |
| Diagnostic scanner | **hard plastic**, rubber | small | |
| Fender cover | **vinyl**, foam, fabric | medium | |
| Multimeter | **hard plastic**, rubber | small | |
| Socket | **steel** | tiny | Edge: most are 2.5 to 5 cm; deep or big drive ones small |
| Timing light | **hard plastic** | small | |
| Torque wrench | **steel** | medium | |
| Transmission jack | **steel** | medium | Telescoping ones raise to about 1.9 m |
| Wheel dolly | **steel** | medium | Which: taken as a dolly for moving a tire and wheel |
| Machete | **steel**, wood, hard plastic | medium | |
| Snap-off cutter | **hard plastic**, steel | small | Near the utility knife: kept apart for its own outline |

### Power tools

| Object | Material | Size | Flag |
|---|---|---|---|
| Power drill | **hard plastic**, steel, aluminum | small | Older corded ones have metal bodies |
| Circular saw | **hard plastic**, aluminum, steel | medium | Edge: a 7 1/4 in saw is about 35 cm |
| Jigsaw | **hard plastic**, aluminum, steel | small | |
| Angle grinder | **hard plastic**, aluminum, steel | small | Edge: about 30 cm |
| Bench grinder | **cast iron**, steel, stone | medium | Stone: proposed, its grinding wheels. Edge: about 35 to 40 cm |
| Table saw | **steel**, cast iron, aluminum, hard plastic | medium | Spans: benchtop ones are mostly hard plastic and aluminum; cabinet saws have cast iron tops and reach about 1.5 m with wings |
| Chainsaw | **hard plastic**, steel, aluminum | medium | |
| Belt sander | **hard plastic**, aluminum, fabric | medium | The belt is cloth-backed grit, fabric roughly. Edge: about 30 to 40 cm |
| Nail gun | **aluminum**, hard plastic, steel | medium | Spans: a framing nailer is about 50 cm, a brad nailer small |
| Air compressor | **steel**, hard plastic, rubber | medium | Spans: a pancake is about 45 cm, a shop upright about 1.8 m, large |
| Welder | **steel**, hard plastic, rubber | medium | |
| Drill press | **cast iron**, steel, aluminum | medium | Spans: a benchtop one is about 75 cm, a floor one about 1.6 m, large |
| Bench vise | **cast iron**, steel | medium | Edge: a 5 in vise is about 30 to 40 cm long |
| Shop light | **steel**, glass, hard plastic, aluminum | medium | The glass is its fluorescent tubes; LED ones are aluminum and plastic |
| Engine hoist | **steel** | large | |
| Engine stand | **steel** | medium | |
| Air ratchet | **aluminum**, steel, hard plastic | small | |
| Alignment machine | **steel**, hard plastic, glass | large | Which: taken as the wheel aligner's console cart, about 1.7 m, with its wheel heads; its lift is the vehicle lift |
| Blow gun | **hard plastic**, aluminum, steel | small | |
| Brake lathe | **cast iron**, steel | medium | Edge: a bench lathe on its stand is about 1.2 to 1.5 m |
| Buffer | **hard plastic**, steel, foam, fabric | medium | Which: taken as a hand-held car polisher, about 40 cm; a bench buffer is a bench grinder with cloth wheels, a floor buffer about 1.2 m |
| Car crusher | **steel** | huge | |
| Cutting torch | **brass**, copper, rubber | medium | Brass and copper: proposed. Which: taken as the torch and hoses; the cart with its two cylinders is about 1.5 m |
| Hydraulic press | **steel** | large | |
| Impact wrench | **hard plastic**, aluminum, steel | small | |
| Oil filter crusher | **steel** | medium | |
| Parts washer | **steel** | medium | |
| Refrigerant machine | **steel**, hard plastic, rubber | medium | |
| Spray gun | **aluminum**, steel, hard plastic | small | |
| Strut compressor | **steel** | medium | Which: a floor or wall unit taken, about 1.2 to 1.5 m; a hand clamp pair is small |
| Tire changer | **steel**, hard plastic, rubber | large | Edge: about 1.5 to 1.8 m with its mount arm |
| Vehicle lift | **steel** | huge | |
| Welding blanket | **fabric** | large | Glass or treated cloth that doesn't burn; fabric fits roughly, but not how it burns. Spread about 1.8 m; folded medium |
| Wheel balancer | **steel**, hard plastic | medium | |

### Garden

| Object | Material | Size | Flag |
|---|---|---|---|
| Shovel | **steel**, wood, fiberglass | medium | Fiberglass: proposed, some handles. Edge: a long-handled shovel is about 1.5 m |
| Rake | **steel**, wood, hard plastic, fiberglass | large | Fiberglass: proposed. Edge: about 1.5 to 1.7 m; leaf rakes have plastic heads |
| Hoe | **steel**, wood | large | Edge: about 1.5 to 1.65 m |
| Pitchfork | **steel**, wood, fiberglass | medium | Fiberglass: proposed. Edge: about 1.3 to 1.5 m |
| Garden hose | **vinyl**, rubber, brass, hard plastic | medium | Taken coiled, about 50 to 60 cm. PVC hose cracks and stiffens as vinyl does. Brass: proposed, the couplings |
| Hose reel | **hard plastic**, steel | medium | |
| Push mower | **steel**, aluminum, hard plastic, rubber | medium | Edge: about 1.4 to 1.6 m with its handle |
| Reel mower | **steel**, wood, hard plastic, rubber | medium | Edge: about 1.4 m with its handle |
| Riding mower | **steel**, hard plastic, rubber, vinyl | large | |
| String trimmer | **hard plastic**, aluminum, steel | large | Edge: about 1.5 to 1.8 m |
| Leaf blower | **hard plastic** | medium | |
| Flowerpot | **ceramic**, hard plastic | small | Ceramic: proposed (terracotta). Big pots are medium |
| Planter box | **wood**, hard plastic | medium | |
| Watering can | **hard plastic**, steel | medium | Edge: a 2 gallon can is about 45 to 50 cm with its spout. Galvanized ones are older |
| Sprinkler | **hard plastic**, aluminum, brass | medium | Which: an oscillating sprinkler taken, about 40 cm; impact and spot sprinklers are small. Brass: proposed |
| Firewood rack | **steel** | medium | Spans: a 4 ft rack taken; 8 ft ones are large |
| Hanging planter | **hard plastic**, steel, plant matter | medium | Plant matter: proposed, a wire basket's coir liner. Edge: about 50 cm with its hanger, the pot alone small |
| Seed packet | **paper** | small | |
| Tomato cage | **steel** | medium | |
| Soil bag | **plastic film** | medium | The soil is contents |

### Machine parts

| Object | Material | Size | Flag |
|---|---|---|---|
| Electric motor | **steel**, cast iron, aluminum, copper | medium | Copper: proposed, its windings, seen through vents or a broken case. Edge: about 25 to 40 cm |
| Gearbox | **cast iron**, steel, aluminum | medium | Which gearbox is open. Edge: about 30 to 50 cm |
| Gear | **steel**, cast iron, hard plastic | small | |
| Pulley | **cast iron**, steel, aluminum | small | |
| Valve | **brass**, cast iron, steel | small | Brass: proposed. Spans: a plumbing valve is about 8 cm, industrial gate valves cast iron and medium |
| Pump | **cast iron**, steel, hard plastic | medium | Which: a well or jet pump taken, about 40 cm; sump pumps are small and often plastic |
| Bearing | **steel** | small | Edge: about 3 to 10 cm; small ones tiny |
| Hydraulic cylinder | **steel** | medium | |
| Conveyor roller | **steel**, hard plastic | medium | |
| Control panel | **steel**, hard plastic, glass | medium | Which: taken as an industrial control box with buttons and lights, about 40 to 80 cm |
| Pressure gauge | **steel**, brass, glass, hard plastic | small | Brass: proposed, its stem |
| Fan blade | **hard plastic**, aluminum, steel, wood | medium | Which fan is open: a box fan's, about 50 cm, taken; ceiling fan blades are wood board, car fans small |
| Drive belt | **rubber** | medium | Edge: a V-belt loop is about 30 to 50 cm, a serpentine belt longer |
| Sprocket | **steel** | small | |
| Small engine | **aluminum**, steel, hard plastic | medium | Edge: a mower engine is about 35 to 40 cm |
| Blower wheel | **steel**, aluminum | small | Edge: a furnace wheel is about 25 to 30 cm |
| Heating element | **steel** | medium | Which: an oven's bake element taken, about 40 cm; a stove coil or water heater element is small |

### Energy

| Object | Material | Size | Flag |
|---|---|---|---|
| Portable generator | **steel**, hard plastic, aluminum | medium | |
| Solar panel | **glass**, aluminum, plastic film | large | Spans: a house panel is about 1.65 to 2 m, RV panels medium. The film is its backsheet |
| Fuel can | **hard plastic**, steel | medium | Edge: a 5 gallon can is about 40 cm, 1 or 2 gallon ones small. Jerry cans and older cans are steel |
| Propane tank | **steel** | medium | |
| Fuel nozzle | **aluminum**, steel, hard plastic | medium | Edge: about 30 to 35 cm with its spout |
| Small wind turbine | **aluminum**, fiberglass, hard plastic, steel | medium | Fiberglass: proposed, some blades. Which: the head and blades, about 1.2 to 2 m across; on its mast it is huge |
| Battery bank | **hard plastic**, lead, steel, copper | medium | Lead and copper: proposed, its terminals and cables. Which: taken as four to eight deep-cycle batteries in a box or rack |
| Transformer | **steel**, ceramic, copper | medium | Which: a pole-mount can taken, about 1 m; a device's transformer is small. Ceramic: proposed, its bushings. Copper: proposed |
| Inverter | **aluminum**, hard plastic, steel | small | Edge: about 25 to 40 cm |
| Fuel hand pump | **cast iron**, steel, aluminum, rubber | medium | Which: a rotary barrel pump taken, about 1 m with its tube; siphon pumps are small and plastic |
| Electric meter box | **steel**, glass, hard plastic | medium | Edge: about 30 to 40 cm with its meter. Older meters have glass domes, newer plastic |
| Propane exchange cage | **steel** | large | |

### Farm

| Object | Material | Size | Flag |
|---|---|---|---|
| Hay bale | **plant matter**, woven plastic | medium | Plant matter: proposed (dry grass). The woven plastic is its twine; sisal twine is plant matter. Round bales are about 1.2 to 1.8 m |
| Feed trough | **steel**, hard plastic, wood | medium | Spans: 4 to 8 ft; 8 ft ones are large |
| Feed sack | **woven plastic**, paper, fabric | medium | Old feed sacks were printed cloth |
| Water trough | **steel**, hard plastic | large | Spans: an oval 6 ft stock tank taken; small tubs are medium, big round tanks huge |
| Plow blade | **steel** | medium | Which: one moldboard plow bottom taken; a whole plow is large, a snowplow blade a vehicle's |
| Harrow disc | **steel** | medium | |
| Tractor seat | **steel**, vinyl, foam | medium | Old pan seats are bare steel |
| Milk can | **steel**, aluminum | medium | |
| Chicken coop | **wood**, steel | large | The steel is its wire mesh, which takes a see-through material, and a tin roof. Spans: about 1.5 to 2.5 m |
| Egg basket | **steel**, wood | small | Wire, often plastic-coated; wicker ones take wood, as rule 8 |
| Saddle | **leather**, wood, steel | medium | Leather: proposed. The wood is its tree; synthetic saddles are fabric |
| Horseshoe | **steel** | small | |
| Fence charger | **hard plastic**, steel | small | |
| Seed spreader | **hard plastic**, steel | medium | Spans: a push spreader is about 1.1 m, a hand one small |

### Lab

| Object | Material | Size | Flag |
|---|---|---|---|
| Beaker | **glass**, hard plastic | small | |
| Flask | **glass** | small | |
| Test tube | **glass** | small | |
| Test tube rack | **hard plastic**, wood, steel | small | |
| Microscope | **aluminum**, cast iron, glass, brass, hard plastic | medium | Edge: about 30 to 40 cm. Die-cast bodies taken as aluminum; older ones are cast iron with brass tubes (brass: proposed) |
| Lab burner | **brass**, cast iron | small | Brass: proposed |
| Specimen jar | **glass**, hard plastic | small | Many are all plastic. The specimen is contents; a screw lid may be the jar lid, rule 4 |
| Petri dish | **hard plastic**, glass | small | |
| Centrifuge | **hard plastic**, steel, aluminum | medium | Edge: benchtop ones run 30 to 60 cm |
| Lab scale | **hard plastic**, steel, aluminum, glass | small | Which: a digital balance taken; triple beam balances are about 50 cm, medium |
| Fume hood | **steel**, glass | large | |
| Oscilloscope | **hard plastic**, steel, aluminum, glass | medium | CRT ones, to about 2000, have a metal case and glass screen, about 45 cm deep |
| Lab stool | **steel**, vinyl, hard plastic, wood | medium | |
| Glass tubing | **glass** | medium | Which form: a straight length, about 1 to 1.5 m; a cut and bent piece is small |
| Ring stand | **steel**, cast iron | medium | A rod of about 50 to 60 cm on a heavy base |
| Graduated cylinder | **glass**, hard plastic | small | Which: a 100 ml one taken, about 25 cm; plastic ones are hard plastic |

## 14. Building

### Wood

| Object | Material | Size | Flag |
|---|---|---|---|
| Board | **wood** | large | Spans: 6 to 16 ft; an 8 ft board taken, cut pieces medium |
| Two-by-four | **wood** | large | An 8 ft stud is about 2.4 m; 10 ft and up huge, offcuts medium |
| Plywood sheet | **wood** | large | Plywood peels apart in layers when wet; wood fits closely |
| Wood beam | **wood** | huge | Edge: a 12 ft beam taken, about 3.7 m; salvaged pieces large |
| Fence post | **wood** | large | |
| Railroad tie | **wood** | large | Creosoted; concrete ties exist but aren't taken |
| Particle board sheet | **wood** | large | Rough fit: crumbles and swells when wet instead of splitting |
| Wood trim | **wood** | large | Sold in 8 ft and longer lengths; pieces vary. MDF trim fits wood roughly |
| Log section | **wood** | medium | Taken as a cut round, about 30 to 60 cm |
| Wood lattice | **wood**, hard plastic | large | A 4 by 8 ft panel. Vinyl lattice is rigid PVC, hard plastic |
| Wood stairs | **wood** | medium | Which: a short outdoor run of 3 or 4 steps taken, about 1.2 m; a full flight is 3 to 4 m, huge |
| Cribbing block | **wood**, hard plastic | medium | Edge: about 45 to 60 cm |
| Split log | **wood** | medium | Edge: firewood is cut about 40 cm |
| Wood shim | **wood**, hard plastic | small | |

### Metal

| Object | Material | Size | Flag |
|---|---|---|---|
| Sheet metal panel | **steel**, aluminum | large | Spans: a 4 by 8 ft sheet taken; torn pieces vary |
| Corrugated panel | **steel**, hard plastic, fiberglass | large | Fiberglass: proposed, see-through panels. Spans: 8 ft taken; 10 to 12 ft ones huge |
| Roof shingle | **asphalt** | medium | Asphalt: proposed. In Metal, but shingles are mostly asphalt; metal shingles exist. About 1 m long |
| Shingle bundle | **asphalt**, paper | medium | Asphalt: proposed. The paper is its wrapper |
| Roof tile | **ceramic**, concrete, steel | medium | Ceramic and concrete: proposed. Clay tile taken; in Metal, so stone-coated steel tiles may be meant. Edge: about 40 to 45 cm |
| Gutter | **aluminum**, steel, hard plastic | large | Edge: a 10 ft length is 3 m; pieces shorter |
| Downspout | **aluminum**, steel, hard plastic | large | Edge: a 10 ft length is 3 m; pieces shorter |
| Flashing strip | **aluminum**, steel, copper | large | Copper: proposed. Drip edge comes in 10 ft lengths; cut and step pieces smaller |
| I-beam | **steel** | huge | Short salvaged pieces are large |
| Angle iron | **steel** | large | Stock lengths are 6 to 20 ft; cut pieces medium |
| Metal grate | **steel**, cast iron | medium | Which: a steel bar grate or a cast iron drain grate, both about 50 to 90 cm |
| Chimney cap | **steel** | medium | Edge: about 30 to 45 cm. Some are copper |
| Turbine vent | **aluminum**, steel | medium | Edge: about 35 to 45 cm |

### Masonry

| Object | Material | Size | Flag |
|---|---|---|---|
| Brick | **brick** | small | Brick: proposed |
| Cinder block | **concrete** | medium | Concrete: proposed |
| Concrete chunk | **concrete**, steel | medium | Concrete: proposed. The steel is rebar sticking out. Spans: a fist to a slab |
| Paving stone | **concrete**, stone, brick | small | Concrete, stone and brick: proposed. Natural flagstones are stone, clay pavers brick |
| Patio slab | **concrete** | medium | Concrete: proposed |
| Concrete parking stop | **concrete**, steel | large | Concrete: proposed. The steel is its rebar pins. About 1.8 m |
| Cement bag | **paper**, plastic film | medium | Contents left out; a bag left out in rain sets hard in its shape, a concrete variant? |
| Ceramic tile | **ceramic** | small | Ceramic: proposed. Edge: a 12 in floor tile is about 30 cm; wall tiles about 11, bigger floor tiles medium |
| Flue liner | **ceramic** | medium | Ceramic: proposed (clay) |
| Retaining wall block | **concrete** | medium | Concrete: proposed |
| Concrete pipe section | **concrete**, steel | large | Concrete: proposed. Spans: 30 cm drain pipe to a walk-in culvert, sections about 1.2 to 2.4 m |
| Terracotta tile | **ceramic** | small | Ceramic: proposed. Which: a floor tile (saltillo) taken, about 30 cm; a roof tile is the roof tile |
| Pier pad | **concrete**, hard plastic | small | Concrete: proposed. Which: a precast pier block, about 28 cm; mobile home ABS pads are hard plastic, about 40 to 55 cm |

### Doors & windows

| Object | Material | Size | Flag |
|---|---|---|---|
| Interior door | **wood** | large | Hollow core: its cardboard honeycomb shows only when broken, rule 10 |
| Exterior door | **steel**, wood, rigid foam, glass, fiberglass | large | Rigid foam: proposed, its core. Fiberglass: proposed, fiberglass doors. Older doors are solid wood |
| Screen door | **aluminum**, wood, woven plastic | large | The mesh is fiberglass screen, woven plastic roughly, or aluminum |
| Garage door panel | **steel**, aluminum, wood, rigid foam | large | One section of a single door, about 2.7 m wide; a double door's is huge. Rigid foam: proposed, insulated ones |
| Window frame | **aluminum**, wood, hard plastic, glass | medium | Vinyl frames are rigid PVC, hard plastic. Glass held in it is listed; a loose pane is the glass pane. Picture windows are large |
| Window sash | **wood**, aluminum, glass | medium | Glass held in it is listed; a loose pane is the glass pane |
| Glass pane | **glass** | medium | Spans: 30 cm to over 1.5 m |
| Sliding glass door | **glass**, aluminum, hard plastic | large | Taken as one panel in its frame, about 2 m tall; the two-panel unit is about 2.4 m wide |
| Door knob | **steel**, brass, glass, ceramic | small | Most are brass-plated steel; solid brass, glass and porcelain knobs are older. Brass and ceramic: proposed |
| Shutter | **hard plastic**, wood, aluminum | medium | Vinyl shutters are rigid PVC, hard plastic. Edge: about 1.2 to 1.8 m tall |
| Window screen | **aluminum**, woven plastic | medium | The mesh is fiberglass screen, woven plastic roughly |
| Door frame | **wood**, steel | large | |
| Skylight | **hard plastic**, glass, aluminum | medium | Taken as an acrylic bubble; house skylights are glass |
| Bifold door | **wood**, glass | large | Mirrored ones are glass |
| Storm shelter door | **steel**, wood | large | Edge: a bulkhead door is about 1.5 to 1.8 m. Old cellar doors are wood |

### Fences

| Object | Material | Size | Flag |
|---|---|---|---|
| Chain-link panel | **steel** | large | Edge: kennel and temporary fence panels are about 3 to 3.7 m long |
| Chain-link roll | **steel** | medium | A 4 ft roll lying on its side is about 1.2 m; 5 and 6 ft rolls are large |
| Picket fence panel | **wood**, hard plastic | large | Vinyl panels are rigid PVC, hard plastic |
| Privacy fence panel | **wood**, hard plastic | large | Vinyl panels are rigid PVC, hard plastic |
| Farm gate | **steel**, wood | huge | Spans: 4 to 16 ft; a 12 ft tube gate taken, 10 ft and under large |
| Garden gate | **wood**, steel, hard plastic | medium | Edge: about 0.9 to 1.5 m |
| Barbed wire coil | **steel** | medium | A spool, about 45 cm; a loose tangle about 1 m |
| Wire mesh roll | **steel** | medium | A 4 ft roll taken; 5 and 6 ft ones are large, hardware cloth small |
| Steel T-post | **steel** | large | |
| Iron railing | **steel**, cast iron | large | Most "wrought iron" is mild steel; cast iron for ornate older ones. Step railings are medium |
| Snow fence | **wood**, steel, woven plastic | medium | Wood slats on twisted wire taken, as a roll about 1.2 m tall; orange plastic mesh takes woven plastic, as the mesh fruit bag does. Set up it runs many metres |
| Wood rail | **wood** | large | Edge: split rails are about 3 to 3.4 m |

### Fasteners

| Object | Material | Size | Flag |
|---|---|---|---|
| Rope coil | **woven plastic**, fabric | medium | Poly rope takes woven plastic; cotton, manila and nylon rope fabric |
| Chain | **steel** | medium | As a heap; a 10 ft length laid out is 3 m |
| Bungee cord | **rubber**, fabric, steel | medium | |
| Duct tape roll | **plastic film**, fabric, cardboard | small | Film with a cloth mesh, behaves as film, rule 2. The cardboard is its core |
| Zip tie | **hard plastic** | small | |
| Nail | **steel** | small | Spans: a 16d framing nail is about 9 cm; finish and roofing nails tiny |
| Screw | **steel** | tiny | Edge: 2.5 to 8 cm; a 3 in deck screw is small |
| Bolt | **steel** | small | Short ones are tiny |
| Nut | **steel** | tiny | |
| Washer | **steel**, rubber | tiny | |
| Hinge | **steel**, brass | small | Brass: proposed |
| Bracket | **steel** | small | Which: a shelf or angle bracket; heavy ones medium |
| Wire coil | **steel**, copper | small | Which: steel tie wire taken; copper electric wire is the other reading (copper: proposed). Edge: coils 20 to 40 cm |
| Ratchet strap | **woven plastic**, steel | medium | Loose and tangled; rolled up it is about 20 cm, small. Webbing takes woven plastic |
| Hose clamp | **steel** | tiny | Edge: most are 2 to 6 cm across |

### Finishes

| Object | Material | Size | Flag |
|---|---|---|---|
| Carpet roll | **fabric** | huge | Broadloom is 12 ft wide, so a room's carpet rolled is about 3.7 m; remnants and runners large or medium |
| Carpet square | **fabric**, vinyl | medium | The vinyl is its backing |
| Linoleum roll | **vinyl** | huge | Most "linoleum" is sheet vinyl on a felt back; real linoleum fits vinyl roughly. 12 ft rolls taken; 6 ft ones large |
| Drywall sheet | **plaster**, paper | large | Plaster: proposed (gypsum core). The paper is its faces |
| Insulation roll | **glass wool**, paper, plastic film | medium | Paper facing, film wrap |
| Window blind | **hard plastic**, aluminum, wood | medium | |
| Curtain rod | **steel**, wood | medium | Edge: extends to about 2.2 m |
| Wallpaper roll | **paper**, vinyl | medium | |
| Ceiling tile | **plaster**, cardboard | medium | Plaster: proposed. Mineral fiber, plaster roughly; the 12 in stapled tiles of older homes are fiberboard, cardboard roughly |
| Baseboard | **wood**, vinyl | large | Sold in 8 to 16 ft lengths; pulled pieces vary. MDF fits wood roughly; vinyl cove base takes vinyl |
| Countertop section | **wood**, hard plastic, stone, ceramic | large | Laminate on particle board taken, the laminate as hard plastic; granite is stone, tiled ones ceramic (both proposed). About 1.8 to 2.4 m |
| Wood paneling | **wood** | large | Thin board with a printed face, a 4 by 8 ft sheet |
| Floorboard | **wood** | medium | Edge: strip flooring runs 0.3 to 2.1 m; old plank floors longer |
| Foam board | **rigid foam**, plastic film | large | Rigid foam: proposed. A 4 by 8 ft sheet; foil-faced boards behave as film, rule 2 |
| Plastic sheeting | **plastic film** | medium | Which form: a folded roll, about 0.6 to 1.2 m, or a torn sheet, spread large or huge |
| Closet rod | **steel**, wood | medium | Edge: about 0.8 to 1.8 m |

### Structures

| Object | Material | Size | Flag |
|---|---|---|---|
| Mobile home skirting | **hard plastic**, aluminum, steel | medium | One panel cut to height, about 0.7 to 1 m; a run along a home is huge. Vinyl skirting is rigid PVC, hard plastic |
| Portable steps | **steel**, aluminum, wood, hard plastic | medium | |
| Awning | **aluminum**, fabric, vinyl, steel | large | Which: a door or window awning taken; a patio awning is huge, an RV's roll-out vinyl about 4 to 6 m |
| Trailer hitch | **steel** | small | Which: a ball mount with its ball taken, about 25 cm; a receiver bar is about 1.2 m |
| RV roof vent | **hard plastic**, aluminum | medium | |
| RV door | **aluminum**, fiberglass, glass, rigid foam | large | Fiberglass and rigid foam: proposed |
| Leveling jack | **steel** | medium | Spans: a scissor stabilizer is about 60 cm, a screw jack small |
| Small greenhouse frame | **steel**, aluminum, hard plastic | large | Its cover, plastic film, taken as gone, as the name says frame |
| Carport frame | **steel**, aluminum | huge | |
| Trellis | **wood**, steel, hard plastic | large | Edge: about 1.5 to 2.4 m |
| Phone booth | **aluminum**, steel, glass, hard plastic | large | |
| Portable toilet | **hard plastic**, fiberglass | large | Fiberglass: proposed, older units |
| Ground anchor | **steel** | medium | Mobile home auger anchors, 30 to 48 in; tent and dog anchors are small |
| Skirting track | **hard plastic**, aluminum | large | Sold in about 10 to 12 ft lengths; bent and broken pieces medium |
| Skirting vent | **hard plastic**, aluminum | medium | Edge: about 30 to 40 cm |
| Tongue jack | **steel** | medium | |
| Underbelly sheet | **woven plastic**, plastic film, cardboard | large | Which form: a torn-off piece taken; whole it covers the home's underside. Older bottom boards are fiberboard, cardboard roughly |

## 15. Utilities

### Plumbing

| Object | Material | Size | Flag |
|---|---|---|---|
| Toilet | **ceramic** | medium | Ceramic: proposed. Its seat is the toilet seat, an object of its own, so left out |
| Toilet seat | **hard plastic**, wood | medium | Wood for molded wood seats |
| Bathtub | **steel**, cast iron, fiberglass | large | Fiberglass: proposed. Which is the default: enameled steel taken; clawfoot tubs cast iron, newer and mobile home tubs fiberglass. Edge: a 5 ft tub is about 1.5 m |
| Bathroom sink | **ceramic** | medium | Ceramic: proposed. Taken as the basin alone, about 50 cm; a vanity is furniture |
| Kitchen sink | **steel**, cast iron | medium | Stainless; older ones enameled cast iron |
| Pedestal sink | **ceramic** | medium | Ceramic: proposed |
| Faucet | **brass**, hard plastic | small | Brass: proposed. Chrome-plated; cheap ones are plastic |
| Shower head | **hard plastic**, brass | small | Brass: proposed. Chromed plastic taken; brass ones older |
| Shower stall | **fiberglass**, hard plastic | large | Fiberglass: proposed. Acrylic and ABS stalls are hard plastic. Its door is the shower door, left out |
| Water heater | **steel**, hard plastic | medium | Edge: a 40 gallon tank is about 1.5 m tall. Its foam insulation shows only when torn, rule 10; hard plastic its drain valve |
| Urinal | **ceramic** | medium | Ceramic: proposed |
| Toilet tank | **ceramic** | medium | Ceramic: proposed |
| Utility sink | **hard plastic** | medium | Older laundry tubs are concrete or soapstone |
| Toilet paper holder | **steel**, hard plastic | small | Chrome-plated; recessed ones ceramic |
| Towel bar | **steel**, aluminum | medium | |
| Drip pan | **aluminum**, hard plastic | medium | Which pan: taken as a water heater's pan, about 60 cm; a stove burner's is small and steel |
| Expansion tank | **steel** | medium | Edge: about 28 to 38 cm tall |
| Grab bar | **steel** | medium | |
| Shower door | **glass**, aluminum, hard plastic | large | Spans: a hinged door is about 1.9 m, a tub's sliding panel about 1.4 m (medium). Old panels textured plastic |

### Pipes

| Object | Material | Size | Flag |
|---|---|---|---|
| Copper pipe | **copper** | large | Sold 3 m long, rule 16; cut pieces medium |
| PVC pipe | **hard plastic** | large | Sold 3 m long, rule 16; cut pieces medium |
| Cast iron pipe | **cast iron** | large | Sold 1.5 or 3 m long; 3 m taken, rule 16; cut pieces medium |
| Pipe elbow | **hard plastic**, copper, steel, cast iron | small | Copper: proposed. PVC taken; copper, galvanized steel and cast iron ones too |
| Pipe tee | **hard plastic**, copper, steel, cast iron | small | Copper: proposed. As the pipe elbow |
| Flexible hose | **rubber**, steel | medium | Which hose: a washer hose or a braided supply line (steel braid over rubber), about 0.5 to 1.5 m |
| Sewer pipe | **hard plastic**, ceramic | large | Ceramic for old clay pipe. A 3 m plastic length taken, rule 16; longer ones huge, cut pieces medium |
| Sheet metal duct | **steel** | medium | Edge: a 5 ft round section is about 1.5 m |
| Flexible duct | **plastic film**, glass wool, steel | medium | Glass wool its insulation, the steel its wire coil. Spans: stretched it runs to 7 m; taken as a torn length. Dryer foil duct is aluminum |
| Duct elbow | **steel** | small | Taken as a round 6 inch elbow; rectangular ones medium |
| Drain grate | **cast iron** | medium | Which grate: taken as a street storm grate, about 60 cm; a shower's floor drain is small, steel or plastic |
| Vent register | **steel**, hard plastic | small | Edge: a 4 by 10 inch floor register is about 30 cm with its flange |
| Culvert pipe | **steel**, hard plastic, concrete | large | Concrete: proposed. Spans: a driveway culvert runs 6 m or more (huge); taken as a section about 2.4 m. Corrugated galvanized steel taken; plastic ones newer |
| Dryer vent hood | **hard plastic**, aluminum | small | |
| Foam pipe sleeve | **foam** | large | Gray polyethylene foam, soft, not rigid foam. Sold 1.8 m long, rule 16; cut pieces medium |
| Sewer cleanout | **hard plastic**, cast iron | small | Taken as the riser and cap standing up from a yard, about 15 to 30 cm; older ones cast iron |
| Sewer hose | **plastic film**, steel, hard plastic | medium | Thin ribbed vinyl hose; plastic film fits roughly. Steel is its wire coil, hard plastic its ends. Spans: collapsed about 0.6 m, stretched 3 m (large) |
| Stovepipe | **steel** | medium | |
| Drain trap | **hard plastic**, brass | small | Brass: proposed, for older chromed traps. Edge: a P-trap is about 25 to 35 cm |

### Electrical

| Object | Material | Size | Flag |
|---|---|---|---|
| Light bulb | **glass**, aluminum | small | The aluminum is its screw base |
| Fluorescent tube | **glass**, aluminum | medium | Spans: a 4 ft tube is 1.2 m, an 8 ft one large |
| Ceiling fixture | **glass**, steel | medium | Edge: a dome fixture is about 28 to 35 cm |
| Chandelier | **steel**, glass | medium | Brass-plated steel ages as plated steel; solid brass ones older |
| Wall sconce | **steel**, glass | small | |
| Work light | **steel**, glass, rubber | small | Which light: a portable halogen on its own feet, about 30 cm; a clamp light is an aluminum bowl, a twin light on a tripod medium. Rubber is its cord |
| Breaker box | **steel** | medium | Its breakers are the circuit breaker |
| Outlet | **hard plastic**, steel | small | Taken without its cover plate |
| Light switch | **hard plastic**, steel | small | |
| Wire spool | **wood**, hard plastic, rubber | medium | Which spool: taken as a wooden cable reel, about 1 m; a hand spool of wire is hard plastic and small. Rubber is wire left on it, copper at its cut ends |
| Conduit | **steel**, hard plastic | large | Sold 3 m long, rule 16; cut pieces medium. Gray PVC conduit too |
| Junction box | **steel**, hard plastic | small | |
| Street light head | **aluminum**, glass, hard plastic | medium | Cobra head, about 0.7 m |
| Smoke detector | **hard plastic** | small | |
| Thermostat | **hard plastic** | small | Old round ones hold a glass mercury bulb |
| Floodlight | **aluminum**, glass | small | |
| Ground rod | **copper**, steel | large | Copper: proposed. Copper-clad steel, 2.4 m; rusts once the skin wears through |
| Heat tape | **rubber** | medium | Which form: a pulled-off length, loosely coiled; its jacket is plastic, rubber by the cord rule |
| Light pole | **steel**, aluminum | huge | Spans: a yard light pole about 4 to 6 m, a street pole 9 m or more; both huge |
| Circuit breaker | **hard plastic** | small | |
| Fuse | **ceramic**, glass, brass | tiny | Ceramic, brass: proposed. Which fuse: a screw-in plug fuse taken, about 3 cm; a cartridge fuse is a cardboard or glass tube, small |

### Outdoor

| Object | Material | Size | Flag |
|---|---|---|---|
| Satellite dish | **steel**, aluminum, hard plastic | medium | Taken as a home dish, 0.5 to 1 m; an old C-band dish is 3 m or more, aluminum mesh. Hard plastic is its LNB |
| Rooftop TV antenna | **aluminum**, steel, hard plastic | large | Spans: small ones about 1.5 m, big fringe ones 3 m and more. Steel is its mast, hard plastic its insulators |
| Rabbit ear antenna | **hard plastic**, steel | medium | Spans: ears out about 1 m, folded under 30 cm |
| Water meter | **brass**, hard plastic, glass | small | Brass: proposed |
| Gas meter | **aluminum**, steel, hard plastic | medium | Edge: about 30 to 40 cm tall. Older cases tinned steel |
| Mailbox | **steel**, hard plastic | medium | Taken as a rural box, about 48 cm; its post is the mailbox post, left out. Plastic ones too |
| Mailbox post | **wood**, steel | medium | Edge: about 1.2 m standing, about 1.8 m pulled out with its buried end |
| Utility pole insulator | **glass**, ceramic, hard plastic | small | Ceramic: proposed. Taken as an old glass pin insulator, about 10 cm; porcelain ones, and gray polymer ones today |
| Manhole cover | **cast iron** | medium | |
| Fire hydrant | **cast iron** | medium | |
| Weather station | **hard plastic**, aluminum | medium | Which station: a home sensor suite on a short pole, about 40 to 60 cm |
| Cell antenna panel | **hard plastic**, aluminum | large | Spans: panels run 1.2 to 2.6 m. The radome can be fiberglass |
| Cluster mailbox | **aluminum** | large | Edge: about 1.6 to 1.8 m on its pedestal; a wall unit medium |
| Collection mailbox | **steel** | medium | |
| Gas regulator | **aluminum**, steel | small | |
| Parcel locker | **steel** | large | Which: one free-standing unit, about 1.8 m; a wall of lockers is huge |
| Power pedestal | **steel**, hard plastic | medium | Some are fiberglass or plastic |
| Rent drop box | **steel** | medium | Which: a wall or post box, about 30 to 50 cm; edge of small |
| Tornado siren | **steel**, aluminum | large | Taken as the siren head, about 1.5 to 2 m; on its pole it is huge |
| Utility pedestal | **hard plastic**, steel | medium | |
| Utility pole | **wood**, steel | huge | Steel is its crossarm hardware |
| Yard hydrant | **steel**, cast iron | medium | About 1 m above ground; pulled out with its buried pipe it is large |

## 16. Vehicles

### Body

| Object | Material | Size | Flag |
|---|---|---|---|
| Car door | **steel**, glass, hard plastic, vinyl | medium | Edge: a front door is about 1.1 to 1.3 m, a 2-door coupe's up to 1.5 m. Hard plastic and vinyl are its inner panel |
| Hood | **steel** | large | Edge: a car's about 1.4 to 1.7 m wide; aluminum on some newer ones |
| Trunk lid | **steel** | medium | Edge: about 1.2 to 1.5 m wide |
| Front bumper | **hard plastic**, steel | large | Which is the default: a plastic cover since about 1985, chrome steel before and on pickups |
| Rear bumper | **hard plastic**, steel | large | As the front bumper |
| Fender | **steel** | medium | |
| Grille | **hard plastic**, steel | medium | Chromed plastic since the 1970s, steel before. Edge: a truck's about 1.5 m |
| Tailgate | **steel**, aluminum | large | Edge: a pickup's is about 1.5 to 1.6 m wide. Aluminum on some newer trucks |
| Side mirror | **hard plastic**, glass | small | Truck tow mirrors medium; old ones chromed steel |
| Windshield | **glass**, rubber | large | Laminated: it cracks in a web and sags, not into shards; glass fits roughly. Edge: about 1.4 to 1.6 m wide. Rubber is its old gasket |
| Headlight | **hard plastic**, glass | medium | Spans: a modern assembly is about 40 to 60 cm; a 7 inch round sealed beam is glass and small. Which is the default is open |
| Taillight | **hard plastic** | medium | Edge: older and small cars' are under 30 cm |
| Car roof panel | **steel** | large | |
| Truck bed | **steel**, hard plastic | large | Edge: a long bed is about 2.5 to 2.7 m outside. Hard plastic is a drop-in liner |
| Camper shell | **fiberglass**, aluminum, glass | large | Fiberglass: proposed. Older shells aluminum |
| Car cover | **fabric** | huge | Spread over a car about 4.5 m, rule 14; heaped about 1 m, medium. Nonwoven synthetic, fabric fits roughly |
| Windshield wiper blade | **steel**, rubber, hard plastic | medium | Edge: 40 to 70 cm |

### Wheels

| Object | Material | Size | Flag |
|---|---|---|---|
| Car tire | **rubber**, steel | medium | Spec |
| Truck tire | **rubber**, steel | medium | Which: taken as a semi's tire, about 1 m; a pickup's is the car tire's light truck variant |
| Tractor tire | **rubber**, steel | large | Edge: a rear tire is about 1.4 to 1.9 m, fronts medium. Bias ply, so fabric cords under the rubber, in the texture |
| Motorcycle tire | **rubber**, steel | medium | |
| Bicycle tire | **rubber**, steel | medium | The steel is its bead wire |
| Steel rim | **steel** | medium | |
| Alloy rim | **aluminum** | medium | |
| Hubcap | **hard plastic**, steel | medium | Plastic wheel covers since the 1980s, chromed steel before; a small center cap is small |
| Wheel with tire | **rubber**, steel, aluminum | medium | |
| Trailer wheel | **rubber**, steel | medium | |
| Inner tube | **rubber** | medium | Which tube: a car or truck tube inflated, 0.6 to 1 m; a bike's is a limp loop |
| Tire chain | **steel** | medium | Spans: laid out about 1 to 1.5 m, in a heap under 30 cm |
| Wheel chock | **rubber**, hard plastic, wood | small | Edge: truck chocks about 30 to 40 cm |

### Engine

| Object | Material | Size | Flag |
|---|---|---|---|
| Engine block | **cast iron**, aluminum | medium | Many newer blocks aluminum |
| Cylinder head | **aluminum**, cast iron | medium | Aluminum on most cars since about 1990; older and truck heads cast iron |
| Radiator | **aluminum**, hard plastic, copper, brass | medium | Copper, brass: proposed, for older radiators. Hard plastic is its tanks |
| Car battery | **hard plastic**, lead | small | Lead: proposed, its posts and plates. Edge: about 25 to 31 cm |
| Alternator | **aluminum**, steel, copper | small | Copper: proposed, its windings seen through the vents |
| Transmission | **aluminum**, cast iron | medium | Older and truck cases cast iron |
| Exhaust pipe | **steel** | medium | Spans: a whole pipe is 2 to 3 m; taken as a cut or rusted-off length |
| Muffler | **steel** | medium | |
| Axle | **steel**, cast iron | large | Which: taken as a rear axle with its differential, about 1.5 m; a bare axle shaft is medium |
| Driveshaft | **steel** | medium | Edge: a car's about 1.2 to 1.5 m, a pickup's large |
| Carburetor | **aluminum** | small | Most bodies are zinc die-cast; aluminum fits roughly (dulls, white bloom, doesn't rust) |
| Brake disc | **cast iron** | small | Edge: about 25 to 33 cm |
| Leaf spring | **steel** | medium | Edge: a pickup's is about 1.2 to 1.5 m |
| Gas tank | **steel**, hard plastic | medium | Which is the default: plastic on most cars since about 1995, steel before and on many trucks |
| Oil filter | **steel** | small | |
| Spark plug | **steel**, ceramic | small | Ceramic: proposed, its insulator |
| Air filter | **paper**, rubber, steel | small | Spans: a panel filter about 25 cm, an old round one 35 cm. Rubber is its gasket frame, steel its mesh |
| Brake caliper | **cast iron**, aluminum | small | |
| Brake drum | **cast iron** | small | Edge: a car's about 23 to 30 cm, a truck's medium |
| Catalytic converter | **steel** | medium | Its ceramic honeycomb shows only cut open, rule 10. Edge: about 30 to 50 cm with its stubs |
| Radiator hose | **rubber**, steel | medium | Edge: 30 to 60 cm. The steel is its clamps |
| Shock absorber | **steel**, rubber | medium | |
| Spark plug wire | **rubber** | medium | |
| Starter motor | **steel**, aluminum | small | |

### Cabin

| Object | Material | Size | Flag |
|---|---|---|---|
| Car front seat | **fabric**, vinyl, leather, foam, steel | medium | Leather: proposed. Taken as a bucket seat |
| Car bench seat | **vinyl**, fabric, foam, steel | medium | Edge: about 1.3 to 1.5 m wide |
| Steering wheel | **hard plastic**, steel | medium | Some wrapped in leather or foam |
| Dashboard | **hard plastic**, vinyl, foam, steel | large | Edge: about 1.4 to 1.7 m wide. Older dashboards painted steel |
| Car radio | **steel**, hard plastic | small | |
| Gear shifter | **steel**, hard plastic, vinyl | small | Which: a floor shifter's lever, knob and boot, about 30 cm |
| Floor mat | **rubber**, fabric | medium | |
| Sun visor | **fabric**, vinyl, cardboard | medium | Cardboard is its pressed board core |
| Seat belt | **fabric**, steel, hard plastic | medium | Spans: cut free, its webbing runs 1.5 to 3 m (large); wound in its retractor small |
| Headrest | **fabric**, vinyl, foam, steel | small | Edge: about 25 to 30 cm, with its posts over 30 |
| Rearview mirror | **hard plastic**, glass | small | |
| Instrument cluster | **hard plastic** | medium | Edge: about 30 to 40 cm |
| Air freshener | **paper** | small | Which: the hanging card tree taken; vent clips and gel cans are hard plastic |
| Deployed airbag | **fabric**, hard plastic | medium | A passenger bag is larger |

### Bikes & carts

| Object | Material | Size | Flag |
|---|---|---|---|
| Bicycle | **steel**, aluminum, rubber, hard plastic | large | Edge: an adult bike is about 1.7 m long; a kid's medium |
| Bike frame | **steel**, aluminum | medium | |
| Tricycle | **steel**, hard plastic, rubber | medium | Taken as a child's tricycle; an adult trike is large |
| Kick scooter | **aluminum**, hard plastic | medium | |
| Shopping cart | **steel**, hard plastic, rubber | medium | Spec |
| Stroller | **aluminum**, fabric, hard plastic, steel | medium | |
| Wheelbarrow | **steel**, wood, hard plastic, rubber | medium | Edge: about 1.4 to 1.5 m with its handles. Wood handles, plastic trays on some |
| Hand truck | **steel**, aluminum, rubber, hard plastic | medium | Spec: its appliance variant, 1524 mm, is large |
| Wagon | **steel**, rubber, hard plastic, wood | medium | With its handle out about 1.5 m. Wood for stake sides |
| Moped | **steel**, hard plastic, rubber | large | |
| Dirt bike | **steel**, aluminum, hard plastic, rubber | large | |
| Golf cart body | **hard plastic**, fiberglass | large | Fiberglass: proposed, older bodies. Which: taken as the body shell off its frame, about 2.3 m |
| Roller skate | **vinyl**, leather, steel, hard plastic | small | Leather: proposed. Which: a boot skate taken; old clamp-on skates are all steel |
| Inline skate | **hard plastic**, fabric, aluminum | small | Edge: an adult skate is about 30 to 33 cm. Its wheels are urethane, taken as hard plastic |
| Go-kart | **steel**, rubber, hard plastic | large | |
| Parts cart | **steel**, rubber, hard plastic | medium | |

### Boats

| Object | Material | Size | Flag |
|---|---|---|---|
| Rowboat | **aluminum**, wood, fiberglass | huge | Fiberglass: proposed. Edge: a 10 ft dinghy is 3 m; 12 to 14 ft boats huge |
| Canoe | **aluminum**, fiberglass, hard plastic | huge | Fiberglass: proposed. Wood and canvas ones older |
| Kayak | **hard plastic** | large | Edge: a 10 ft rec kayak is about 3 m, longer ones huge |
| Outboard motor | **aluminum**, hard plastic, steel | medium | Big ones are large |
| Propeller | **aluminum**, steel | small | Edge: small outboards' about 20 to 25 cm, bigger ones 35 cm. Stainless and bronze ones too |
| Anchor | **steel** | medium | Which: a fluke anchor taken, about 50 to 60 cm; mushroom anchors cast iron and small |
| Buoy | **hard plastic**, foam | medium | Which: a mooring ball or marker buoy, 40 to 60 cm; a trap float is small, a channel buoy steel and huge. Foam is a filling, often rigid |
| Life jacket | **fabric**, foam | medium | |
| Life ring | **hard plastic**, foam, cork | medium | Foam is its filling; cork rings older |
| Fishing net | **woven plastic**, foam, lead | medium | Lead: proposed, its sinkers; foam its floats. Which: a heap of nylon net; a landing net has an aluminum hoop. Woven plastic fits a knotted net roughly |
| Oar | **wood**, aluminum, hard plastic | large | Edge: 1.8 to 2.4 m |
| Boat cleat | **aluminum**, steel, hard plastic | small | |
| Dock section | **wood**, rigid foam, hard plastic, steel | large | Rigid foam: proposed, its float billets; plastic float drums on others. Edge: 2.4 to 3 m long |
| Boat seat | **vinyl**, hard plastic, foam | medium | Taken as a pedestal fishing seat |

## 17. Containers

### Drums

| Object | Material | Size | Flag |
|---|---|---|---|
| Oil drum | **steel** | medium | Spec |
| Plastic drum | **hard plastic** | medium | |
| Wood barrel | **wood**, steel | medium | |
| Water tank | **hard plastic**, steel | large | Which tank: a plastic storage tank taken, 1.5 to 2 m; a well's pressure tank is steel and medium |
| Gas cylinder | **steel**, aluminum | medium | Which: a 20 lb propane tank taken, about 46 cm; welding cylinders about 1.4 m |
| Compressed air tank | **steel**, aluminum | medium | Which: a portable carry tank taken, about 50 cm; a scuba tank is aluminum, about 65 cm |
| Keg | **steel**, aluminum | medium | Stainless; aluminum kegs older |
| Rain barrel | **hard plastic** | medium | |
| Septic tank lid | **concrete**, hard plastic | medium | Concrete: proposed. Riser lids are green plastic |
| Intermediate bulk tank | **hard plastic**, steel, wood | medium | Edge: about 1.2 m. Steel is its cage; its pallet wood, steel or plastic |
| Burn barrel | **steel** | medium | |
| Heating oil tank | **steel** | large | Edge: a 275 gallon tank is about 1.5 m long |
| Bathtub water bladder | **plastic film** | medium | Edge: filled about 1.4 m; empty, a folded sheet |
| Waste oil tank | **steel**, hard plastic | large | Which: a shop's steel tank, about 1.5 m or more; a wheeled plastic drain caddy is medium |

### Crates

| Object | Material | Size | Flag |
|---|---|---|---|
| Milk crate | **hard plastic** | medium | Edge: about 33 cm |
| Bottle crate | **hard plastic**, wood | medium | Wood ones older |
| Wood crate | **wood** | medium | |
| Plastic tote | **hard plastic** | medium | |
| Storage bin | **hard plastic** | medium | Unclear how it differs from the plastic tote: taken as a smaller open or lidded bin, about 40 cm |
| Five-gallon bucket | **hard plastic**, steel | medium | The steel is its bail |
| Metal pail | **steel** | small | Edge: about 28 to 32 cm |
| Produce crate | **wood**, hard plastic | medium | |
| Bread tray | **hard plastic** | medium | |
| Wicker basket | **wood**, woven plastic | medium | Wicker (willow, rattan) counts as wood, as bamboo does; some are woven plastic. Edge: 30 to 45 cm |
| Parts bin | **hard plastic**, steel | small | |
| Hamper | **hard plastic**, wood, fabric | medium | Wicker hampers count as wood |

### Chemicals

| Object | Material | Size | Flag |
|---|---|---|---|
| Paint can | **steel** | small | Spec. Its grip switch is plastic or wood, not on the tag line; by rule 7 it would read steel, hard plastic, wood. Its paper label is print (rule 5) |
| Solvent can | **steel**, hard plastic | small | Taken as a 1 gallon flat can, about 27 cm; the plastic is its cap |
| Motor oil bottle | **hard plastic**, cardboard, steel | small | Quart cans before about 1985 were cardboard with steel ends |
| Antifreeze jug | **hard plastic** | small | Edge: a gallon jug is about 28 to 30 cm |
| Bleach bottle | **hard plastic** | small | Edge: a gallon bottle is about 28 to 30 cm |
| Pesticide sprayer | **hard plastic**, steel, rubber | medium | A pump-up tank sprayer, about 50 cm; older tanks steel. Rubber is its hose |
| Caulk tube | **hard plastic**, cardboard | small | |
| Glue bottle | **hard plastic** | small | |
| Grease tub | **hard plastic**, steel | small | A 1 lb tub; shop pails of grease are steel and medium |
| Sharps container | **hard plastic** | small | |
| Oil drain pan | **hard plastic**, steel | medium | |
| Absorbent pad | **fabric** | medium | Melt-blown polypropylene: fabric fits roughly, but it melts rather than burns |
| Body filler can | **steel**, hard plastic | small | |
| Brake fluid bottle | **hard plastic** | small | |
| Grease cartridge | **cardboard**, steel, hard plastic | small | |
| Washer fluid jug | **hard plastic** | small | Edge: a gallon jug is about 28 to 30 cm |

### Trash cans

| Object | Material | Size | Flag |
|---|---|---|---|
| Dumpster | **steel**, hard plastic | large | A front-load 4 to 8 yard bin, about 1.8 to 2 m; a roll-off is the skip bin. Hard plastic is its lids |
| Metal trash can | **steel** | medium | |
| Plastic trash can | **hard plastic** | medium | |
| Wheeled trash bin | **hard plastic**, steel | medium | The steel is its axle |
| Recycling bin | **hard plastic** | medium | Taken as an open curbside box, about 55 cm; a wheeled one is the wheeled trash bin's shape |
| Wastebasket | **hard plastic**, steel | small | Edge: about 25 to 35 cm. Steel for mesh ones |
| Step trash can | **steel**, hard plastic | medium | |
| Street litter bin | **steel**, concrete, hard plastic | medium | Concrete: proposed, for concrete-shelled bins |
| Skip bin | **steel** | huge | Roll-offs run 4 to 7 m; a small European skip about 2.6 m |
| Trash can lid | **steel**, hard plastic | medium | |
| Compost bin | **hard plastic**, wood | medium | Wood for slatted or pallet bins |
| Ash can | **steel** | medium | Which: a galvanized can for stove ashes taken; a smokers' ash urn is another thing |

## 18. Public

### Signs

| Object | Material | Size | Flag |
|---|---|---|---|
| Stop sign | **aluminum**, steel | medium | Sized by its face, about 75 cm; with its post about 3 m, large. The steel is its post |
| Speed limit sign | **aluminum**, steel | medium | Face about 60 by 75 cm; with its post large |
| Street name sign | **aluminum**, steel | medium | Blade about 75 cm; with its post large |
| Yard sign | **hard plastic**, steel | medium | Corrugated plastic counts as hard plastic, a rough fit: it creases more than it cracks. The steel is its wire stake |
| License plate | **aluminum**, steel | medium | Edge: a US plate is 30.5 cm, just past small, so small's budget would do; a European one 52 cm. Older plates steel |
| Neon sign | **glass**, steel | medium | Taken as bent tubes on a frame, about 1 m; big roadside ones are huge |
| Open sign | **glass**, hard plastic | medium | Which: a neon window sign, about 60 cm, or an LED one in plastic; a hanging open/closed card is small |
| Billboard panel | **wood**, steel, vinyl | large | Which: taken as one plywood or steel panel, about 2.4 m; a whole face is huge. The vinyl is a printed flex face; paper posters are print |
| Exit sign | **hard plastic**, steel | small | Edge: about 30 cm. Older boxes steel |
| Shop sign | **hard plastic**, aluminum, wood | medium | Which: a hanging or wall sign about 1 m; a fascia box over a shop front is large or huge. Lightbox faces plastic, painted signs wood |
| Real estate sign | **wood**, hard plastic, steel | large | Taken as a panel hanging from a wood post and arm, about 1.8 m; a stake sign is medium, like a yard sign |
| Traffic light | **aluminum**, hard plastic, glass | medium | The head alone, about 1 m; with its pole or mast arm huge. Lenses glass or plastic |
| Sandwich board | **wood**, hard plastic, steel | medium | Wood taken as the default; many are plastic or steel |
| Cardboard sign | **cardboard** | medium | Edge: some are under 30 cm |
| Entrance sign | **wood**, steel | large | Which: taken as a park's entrance sign, boards on two posts, about 2.5 m |
| Lot number marker | **wood**, aluminum | medium | Which: a numbered post about 1 m, or a number plate, small |
| Notice sign | **aluminum**, hard plastic | medium | Which: taken as a metal or plastic sign of rules, about 30 to 60 cm, edge; a paper notice is paper. How it differs from a warning sign is unclear |
| Slow down kid figure | **hard plastic** | medium | Some are painted plywood |
| Warning sign | **aluminum**, steel | medium | Spans: a road warning diamond is about 75 cm, more with its post; a small hazard plate on a fence is small |

### Street furniture

| Object | Material | Size | Flag |
|---|---|---|---|
| Park bench | **wood**, steel, cast iron | large | Wood slats on steel or cast iron ends; some all metal or concrete |
| Bus stop bench | **wood**, concrete, steel | large | Concrete: proposed. Ad benches are wood slats on concrete ends; newer ones steel |
| Bus shelter panel | **glass**, aluminum | large | About 1.2 by 2 m. Some panels are clear hard plastic; the aluminum is its frame |
| Bike rack | **steel** | large | Spans: a school grid rack is about 2 m; an inverted U about 90 cm, medium |
| Parking meter | **steel**, glass | medium | Edge: with its post about 1.4 m. The glass is its window; old heads cast iron or aluminum |
| Bollard | **steel**, concrete | medium | Concrete: proposed. Steel pipe filled with concrete, or all concrete |
| Drinking fountain | **steel**, concrete | medium | Concrete: proposed. Steel pedestal; older ones concrete or cast iron |
| Street planter | **concrete**, wood, hard plastic | medium | Concrete: proposed. Soil and plants are contents, rule 6 |
| Newspaper stand | **steel**, hard plastic | medium | The window is clear hard plastic |
| Tree grate | **cast iron** | medium | |
| Public ashtray | **steel** | medium | Taken as a standing receptacle, about 1 m; wall ones are small |
| Donation bin | **steel** | large | Edge: about 1.8 m |
| Flagpole | **aluminum**, steel, fabric | huge | A yard pole is about 6 m; a house's bracket pole is medium. The fabric is its flag, if it has one |
| Outdoor bulletin board | **wood**, cork, glass | large | Edge: a board about 1.2 m, about 2 m on its posts. The glass is a locked case's door |

### Roadwork

| Object | Material | Size | Flag |
|---|---|---|---|
| Traffic cone | **hard plastic**, rubber | medium | Soft PVC bends more than hard plastic, but cracks and fades as it does. The rubber is a black base on some. Small 45 cm cones too |
| Traffic barrel | **hard plastic**, rubber | medium | The rubber is its base ring, often a cut tire |
| Concrete barrier | **concrete**, steel | huge | Concrete: proposed. Edge: a 3 m section is just past large, so large's budget would do; longer ones 4 to 6 m. The steel is its lifting loops |
| Sawhorse barricade | **wood**, steel, hard plastic | large | Spans: 1.2 to 2.4 m wide. Newer ones all plastic |
| Portable cement mixer | **steel**, rubber | medium | Edge: about 1.3 to 1.6 m with its frame. The rubber is its tires |
| Scaffold frame | **steel** | large | A walk-through frame is about 1.5 by 2 m |
| Warning light | **hard plastic** | small | Taken as a battery flasher on a barricade |
| Caution tape | **plastic film** | medium | Which form: a torn strip lies a metre or more long; a roll is small |
| Construction fence panel | **steel**, concrete, hard plastic | huge | Concrete: proposed. Edge: about 3.5 by 1.8 m; chain-link mesh, see-through. Feet concrete or plastic |
| Mortar tub | **hard plastic**, steel | medium | Steel tubs are older |
| Road plate | **steel** | large | Spans: 1.5 by 2.4 m to 1.8 by 3 m |
| Portable light tower | **steel**, aluminum, glass, rubber | huge | Stowed on its trailer about 3.5 m; mast raised about 9 m. The glass is its lamps, the rubber its tires |
| Speed bump | **rubber**, hard plastic | medium | Taken as a bolted rubber or plastic section, about 1 m; an asphalt hump is part of the road |

### Memorials

| Object | Material | Size | Flag |
|---|---|---|---|
| Roadside cross | **wood**, steel | medium | Flowers and ribbons on it are their own objects |
| Gravestone | **stone**, concrete | medium | Stone, concrete: proposed. Granite or marble; cheap ones concrete. A flat marker is small |
| Votive candle | **wax**, glass | tiny | Edge: about 5 cm. The glass is a holder, if any; the prayer candle jar is its own object |
| Plastic flowers | **hard plastic**, fabric, steel | medium | Edge: a bunch is about 30 to 50 cm. Petals often polyester cloth; the steel is wire in the stems |
| Memorial plaque | **brass**, stone | medium | Brass, stone: proposed. Cast bronze taken as brass, a close fit. Edge: about 30 to 60 cm. Some are carved stone |
| Statuette of a saint | **plaster**, ceramic, hard plastic | small | Plaster, ceramic: proposed. Resin ones taken as hard plastic. Garden ones in concrete are medium |
| Rosary | **wood**, hard plastic, glass, steel | small | Beads wood, plastic or glass; the steel is its chain and cross |
| Church pew | **wood** | huge | Spans: short pews are about 2 to 3 m, large; usual ones 3 to 5 m |
| Urn | **brass**, ceramic, stone | small | Brass, ceramic, stone: proposed. Taken as a cremation urn; the ashes are contents. A cemetery vase urn is another |
| Flag on a stick | **fabric**, wood | medium | Edge: grave flags are about 30 to 75 cm. Some sticks plastic |
| Prayer candle jar | **glass**, wax | small | |
| Hymn board | **wood**, hard plastic | medium | The numbers are cards, wood or plastic |
| Wall crucifix | **wood**, brass, hard plastic | small | Brass: proposed. Edge: about 20 to 40 cm. The figure is metal or plastic |

## 19. Scrap

### Litter

| Object | Material | Size | Flag |
|---|---|---|---|
| Bottle cap | **steel**, hard plastic | tiny | Spec, which doesn't name a class: about 30 mm across. Its hard plastic is the liner, drawn only as a color; no variant is plastic |
| Can pull-tab | **aluminum** | tiny | |
| Gum wad | **rubber** | tiny | Rubber, a rough fit: gum base is a soft synthetic rubber; it goes hard, dark and flat |
| Cork | **cork** | tiny | Edge: a wine cork is about 4.5 cm |
| Rubber band | **rubber** | tiny | Edge: a usual band lies about 4 to 6 cm across |
| Paper clip | **steel** | tiny | |
| Twist tie | **plastic film**, paper, steel | small | Edge: about 10 cm straight, less bent, so tiny's budget would do. The steel is its wire core |
| Ice pop stick | **wood** | small | |
| Toothpick | **wood** | small | Edge: about 6.5 cm; tiny's budget would do |
| Earplug | **foam** | tiny | |
| Bread clip | **hard plastic** | tiny | |
| Sunflower shells | **plant matter** | tiny | Plant matter: proposed. One shell; a scatter is the pile builder's |
| Dryer sheet | **fabric** | small | Nonwoven polyester sheet, taken as fabric |
| Lint clump | **fabric** | small | Fabric, a rough fit: loose felted fibers that don't fray, but stain, soak and burn as cloth does. Edge: a wad about 5 cm, a screen's sheet 15 cm |
| Can lid | **steel**, aluminum | small | Taken as a food can's cut-off lid; a drink can's end is aluminum |
| Jar lid | **steel**, hard plastic | small | Plastic lids are newer; a mason jar's lid and band are both steel |
| Paper ball | **paper** | small | Edge: a crumpled sheet is about 6 to 8 cm |

### Fragments

| Object | Material | Size | Flag |
|---|---|---|---|
| Glass shard | **glass** | small | Spans: bits are tiny; taken as about 10 cm |
| Ceramic shard | **ceramic** | small | Ceramic: proposed |
| Plastic fragment | **hard plastic** | small | |
| Wood splinter | **wood** | small | Which: taken as a broken sliver about 15 cm; a splinter in a hand is tiny |
| Metal fragment | **steel**, aluminum | small | |
| Mirror shard | **glass** | small | Its silvered back goes in the texture |
| Foam chunk | **rigid foam**, foam | small | Rigid foam: proposed. A polystyrene chunk taken as the default; a cushion's chunk is foam |
| Rubber scrap | **rubber** | small | Taken as a piece of tire or hose, about 20 cm |
| Cloth rag | **fabric** | small | Edge: crumpled small; open about 40 cm, medium |
| Torn cardboard piece | **cardboard** | small | Spans: up to about 50 cm |
| Paper scrap | **paper** | small | |
| Cracked tile piece | **ceramic** | small | Ceramic: proposed. Taken as glazed ceramic; vinyl floor tiles are another |

### Scrap metal

| Object | Material | Size | Flag |
|---|---|---|---|
| Rebar | **steel** | large | Spans: cut pieces 0.5 to 2 m; a full bar 6 m, huge |
| Copper wire bundle | **copper** | medium | Copper: proposed. Edge: a coil is about 30 to 40 cm. Insulated wire would add a plastic coat |
| Scrap pipe | **steel**, cast iron, copper | medium | Copper: proposed. Steel taken as the default; cast iron drain and copper water pipe too |
| Cable spool | **wood**, steel | medium | Which: a wood reel about 1 m, empty or with cable left; big reels are large, plastic spools small |
| Metal shavings | **steel**, aluminum | small | A handful of curls; a heap is the pile builder's |
| Crushed metal cube | **steel** | medium | About 0.6 to 1 m; a baled car is about 1.5 to 2 m, large |
| Sheet scrap | **steel**, aluminum | medium | Spans: offcuts run small to medium |
| Cast iron piece | **cast iron** | small | Spans: a broken piece of a radiator or engine is 20 to 40 cm |
| Aluminum ingot | **aluminum** | small | Home-cast ingots are 10 to 20 cm; a smelter's about 70 cm, medium |
| Stripped wire tangle | **copper** | medium | Copper: proposed. Edge: about 30 to 50 cm. How it differs from the copper wire bundle: loose, not coiled |
| Steel cable | **steel** | medium | Taken as a coiled length about 50 cm; stretched out it runs metres |
| Spring | **steel** | medium | Which: taken as a car's coil spring, about 35 cm, edge; a mattress or door spring is small |

### Wreckage

| Object | Material | Size | Flag |
|---|---|---|---|
| Twisted frame | **steel** | large | Which frame is unclear; taken as a bent steel frame about 2 m |
| Twisted girder | **steel** | huge | Edge: bent pieces 2 to 6 m |
| Crumpled sheet metal | **steel**, aluminum | medium | |
| Burst tank | **steel** | medium | Which tank: taken as one about 1 to 1.5 m, like a water heater or fuel tank; a 20 lb propane tank is about 45 cm, a big one huge |
| Mangled railing | **steel**, aluminum | large | Spans: a section 1.5 to 3 m |
| Torn ductwork | **steel**, aluminum | medium | Galvanized steel; flex duct is aluminum foil over wire |
| Bent scaffold pipe | **steel** | large | Spans: tubes are cut 1.5 to 6 m |
| Bent rail section | **steel** | huge | Which rail: a cut railroad rail or a road guardrail; both run 3 m or more |
| Fuselage section | **aluminum**, hard plastic | huge | The hard plastic is its windows. A small plane's section is large |
| Aircraft wing piece | **aluminum** | huge | A small plane's piece can be large |
| Helicopter rotor blade | **aluminum**, fiberglass | huge | Fiberglass: proposed. Newer blades are composite |
| Ship hull plate | **steel** | huge | Edge: a torn piece can be large |

## 20. Debris

### Rubble

| Object | Material | Size | Flag |
|---|---|---|---|
| Brick rubble | **brick**, concrete | medium | Brick, concrete: proposed. Mortar taken as concrete. Taken as a small heap about 1 m; one broken brick is small |
| Plaster chunk | **plaster**, paper, wood | small | Plaster: proposed. Drywall taken as plaster with its paper face; old lath-and-plaster pieces carry wood lath |
| Asphalt chunk | **asphalt** | small | Asphalt: proposed. Edge: 20 to 50 cm |
| Insulation clump | **glass wool**, paper | medium | The paper is its facing. Edge: about 40 to 60 cm |
| Mud clod | **soil** | small | Soil: proposed |
| Gravel heap | **stone** | medium | Stone: proposed. A heap about 1 m; close to the pile builder's job |
| Dirt clod | **soil** | small | Soil: proposed. How it differs from a mud clod: dry, taken |
| Tangled debris | **wood**, steel, hard plastic, fabric | medium | Mixed by nature; wood taken as main. Which object it means is unclear, and how it differs from a pile builder's pile |
| Rock pile | **stone** | medium | Stone: proposed |
| Stone rubble | **stone**, concrete | medium | Stone, concrete: proposed. Taken as broken dressed stone from a wall, mortar as concrete; how it differs from a rock pile |

### Burnt remains

| Object | Material | Size | Flag |
|---|---|---|---|
| Charred timber | **wood** | large | Charred is the burned damage. Spans: beams 1 to 4 m |
| Charred log | **wood** | medium | |
| Ash heap | **ash** | medium | Ash: proposed |
| Cinders | **ash** | tiny | Ash: proposed, a rough fit: cinders are hard porous lumps, nearer slag. One lump; a bed of them is the pile builder's |
| Smoldering embers | **wood**, ash | tiny | Ash: proposed. One ember; a bed of them is the pile builder's. The glow is a look |
| Burn pile | **wood**, ash, steel | large | Ash: proposed. Mixed; wood taken as main. A heap burned on purpose, of brush and trash, about 2 m |
| Burnt debris pile | **wood**, steel, hard plastic, ash | large | Ash: proposed. Mixed: what's left of a burned room or shed. How it differs from a burn pile |
| Melted plastic lump | **hard plastic** | small | |
| Fused glass blob | **glass** | small | |
| Slag lump | **stone** | small | Stone: proposed, a rough fit: glassy, porous and brittle; iron-rich slag stains with rust |
| Charred paper scraps | **paper** | small | Charred is the burned damage. One scrap; a scatter is the pile builder's |

### Collapse

| Object | Material | Size | Flag |
|---|---|---|---|
| Wall chunk | **concrete**, steel | medium | Concrete: proposed. Which wall is open: taken as a broken concrete piece about 1 m, the steel its rebar |
| Brick wall section | **brick**, concrete | large | Brick, concrete: proposed. Mortar taken as concrete |
| Concrete wall slab | **concrete**, steel | large | Concrete: proposed. The steel is rebar at its breaks. Edge: 2 to 3 m |
| Floor slab chunk | **concrete**, steel | medium | Concrete: proposed. Edge: 1 to 2 m |
| Collapsed roof section | **wood**, asphalt | large | Asphalt: proposed. Wood framing and sheathing under shingles; metal roofs are steel. Edge: 2 to 4 m |
| Fallen ceiling section | **plaster**, paper, wood | large | Plaster: proposed. Drywall with its paper face, on joists; a drop ceiling's tiles and grid are another |
| Broken column | **concrete**, steel | large | Concrete: proposed. A stone column is another |
| Stair fragment | **concrete**, steel | large | Concrete: proposed. Wood stairs are another |
| Balcony slab | **concrete**, steel | huge | Concrete: proposed. Edge: about 3 by 1.5 m |
| Chimney stack | **brick**, concrete | large | Brick, concrete: proposed |
| Facade piece | **stone**, concrete, brick | medium | Stone, concrete, brick: proposed. Which: taken as stone trim, about 1.5 m, edge; brick or concrete cladding too |
| Rebar-studded beam | **concrete**, steel | large | Concrete: proposed. Edge: 2 to 4 m |

### Piles & bales

| Object | Material | Size | Flag |
|---|---|---|---|
| Filled trash bag | **plastic film** | medium | Spec |
| Filled clear bag | **plastic film** | medium | Its contents show through; whether they are part of it, or out by rule 6, is open |
| Cardboard bale | **cardboard**, steel | medium | Edge: a mill-size bale is about 1.5 m. The steel is its wire ties |
| Can bale | **aluminum**, steel | medium | A steel can bale is steel; the ties are steel |
| Plastic bale | **hard plastic**, plastic film, steel | medium | Crushed bottles taken as main. The steel is its wire ties |
| Clothing heap | **fabric** | medium | A heap, close to the pile builder's job |
| Paper stack | **paper** | medium | Edge: a tied bundle of newspapers is about 30 to 40 cm |
| Bundled branches | **wood**, fabric | medium | The fabric is its twine |
| Leaf bag | **paper**, plastic film | medium | A kraft paper lawn bag taken as the default; plastic ones too. The leaves are contents, rule 6 |
| Firewood bundle | **wood**, plastic film | medium | The film is its wrap |
| Oil dry pile | **sand** | medium | Sand: proposed, a rough fit: clay granules, oil-soaked. Close to the pile builder's job |
