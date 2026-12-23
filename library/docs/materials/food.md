# Food

Part 4 of the [map](../map.md), the shared lists. Words are defined in [words.md](../../../docs/words.md). **This whole page is *(proposed)*.** Drafted 2026-12-10 from the scout experiment's sixteenth batch, the library's Scraps, where fifteen food objects were built and picked (`experiments/scout/objects.md`). Nothing here is agreed until the owner says so.

A material page says how one material ages and breaks, in more detail than the [materials table](../shared-lists.md#materials) has room for. A recipe page gives an object its shape; a material page gives it its surface and its wear. An object takes one recipe and one or more materials, whatever group it sits in. This is the first material page. *(proposed)*

## What it covers

Food and the leftovers of meals: fruit and vegetables, bread, cooked meat, and the bone and shell left over. It carries all fifteen of the Scraps (Organic group). Others could borrow it:

- **Yard waste:** the pumpkin rots as fruit does.
- **Bones:** its bone and shell kind is the start for the long bone and the animal skull, which are older and sun-dried. *(open)*
- **Carcasses:** raw flesh, fur and feathers are not food, and would want their own page. *(open)*

Paper, cardboard, film and plastic around food keep their own materials. A coffee filter is paper; a pizza box's grease is the box's own wear, written in its spec.

## The kinds

Food is not one material, but four kinds cover it. A kind is its own row only when it ages a different way: soft against hard, wet against dry, rotting against drying. A different color is the object's tint, not a kind. A spec names the kinds it has, like `materials: produce` for an apple core, or `materials: bread, cooked food, produce` for a hamburger, its lettuce the produce. (Agreed by the owner, 2026-12-10: four kinds, not ten.)

| Kind | Covers | Breaks by | Ages by | Wet or dry |
|---|---|---|---|---|
| Produce | Fruit flesh and peel, vegetables, leaves, coffee grounds | Bitten, squashed, splits, tears | Goes soft, browns from every cut face, wrinkles and shrivels, rots dark where it rests, fuzzy mold | Wet where rotting, peel and cut edges drying |
| Bread | Loaves, buns, crusts | Tears, crumbles, gnawed | Dries hard: the crust dulls and cracks, the cut face dries gray, mold grows in round colonies with pale rims | Dry |
| Cooked food | Meat, cheese, fries, pizza topping | Tears, bitten, bends, snaps | Goes cold and greasy, meat grays to gray-brown and fat yellows, then edges dry dark and leathery; cheese hardens and cracks | Greasy, drying at the edges |
| Bone and shell | Bones, eggshell | Snaps, splinters, cracks, crushes, gnawed | Already dry: grays or yellows, cracks, stains; gristle dries brown on bone, shell crazes and stains inside | Dry |

None rusts. All burn, char black first. Produce, bread and shell float for a while.

**What a spec writes itself.** One food's own way of ageing goes in its spec's Wear section, as the [template](../specs/template.md) says for any object that wears in its own way: a banana peel blackens, an orange peel dries hard and curls, a potato greens and sprouts, lettuce goes limp and slimy at the base, fries stick together.

**The next kind to split out**, if builds show it's needed, is peel: flesh goes soft and wet while peel dries hard and curls, and peel is thin and two-sided. Add it only when a build gets peel wrong in a way its own row would have fixed. *(open)*

## How old

Food in the library is days to weeks old: rotting, moldy, drying and dirty, but not gone. Bone and shell are older, dry and grayed. Food years old would be gone, so it isn't modeled. *(proposed: the owner's answer for Scraps, 2026-12-10)*

**Its own color first.** Wear is marks on the food's own color, which must still read at a glance: a banana is yellow on its ridges, a tomato red. Past fresh, never bright like new food, but never a gray wash. The first Scraps run came out too gray, and the owner asked for more color: all fifteen were made about a quarter to a third more saturated, with less grime and mold over them, and kept their age.

## The surface, in layers

Paint every food surface in this order. The bar is the library's rusty oil drum: as much going on in the surface.

1. **Base color,** its own color, a little duller and browner than fresh.
2. **Fine grain** all over: pores, fibers, seeds, specks, 1 to 4 px, so no area reads as flat color.
3. **Browning and bruising:** soft brown patches growing from every cut, bitten and touching face, darkest at the heart.
4. **Mold** where it's damp: clusters of fuzzy spots in white, gray-green, blue-green and black, growing from cuts and from where it rests. Many small, soft-edged dabs.
5. **Drying:** cut edges and thin parts darken.
6. **Dirt:** grit and dust on the underside and low edges, and a dark wet line where it lay.

**Check:** in the picture at its judging distance, any thumbnail-sized patch of one flat color is not done.

**Wet and dry.** Rot and grease are a little glossy; dried parts are matte. Two surfaces are fine, a matte one and a wet one. Otherwise keep it matte and paint small highlights on the wet parts.

## The shape

What food does to the mesh, whatever its recipe.

- **Soft forms.** No perfect spheres or cylinders. Food is lumpy, sags toward the ground and flattens where it rests.
- **Cut and bitten faces** show the inside's own color and grain, with a thin band of skin or crust at the edge.
- **Layered food,** like a hamburger or pizza, is one squeezed form, its layers slid and drooping, not separate discs stacked.
- **Thin food,** like peel and shell, is two surfaces a hair apart where inside and outside differ.
- **Small repeated shapes,** like kernel sockets, seeds and fine ribs, are painted; only those that change the outline are modeled. Vary them: a regular grid reads as print or weave.
- **Mold in the mesh** only for the biggest bloom, as a low lump in the skin. Painted fuzz reads better than bumps at small budgets: modeled mold came out as cones, cubes and stickers.

## Damage

Food damage changes the shape, so it goes in the mesh. Four new names for the [damage list](../shared-lists.md#damage-shapes): *(proposed)*

| Damage | How far it goes |
|---|---|
| Bitten | One to three bites, each a scallop of tooth marks about 30 to 40 mm across, eating up to half the object. Build the whole thing first, then bite it. *Guess* |
| Gnawed | Small tooth pits and scratches eating a corner or an end, by an animal. On bone, the soft end opened. *Guess* |
| Shriveled | Thin parts and cut edges curl and wrinkle, shrinking up to a fifth; the big wrinkles in the mesh, the fine ones painted. *Guess* |
| Collapsed | Rot sinks one side to about two thirds of the height, the skin wrinkled over it, split and weeping along a crease. Not Sagged, which is a top bowing in. *Guess* |

Torn, Cracked, Crushed, Flattened and Burned already in the list apply as they are.

## Lessons from the first build

Fifteen food objects, 2026-12-10. Five first passes went back:

- **Units.** A pizza slice built in millimeters, a thousand times too big. Sizes are in meters.
- **Too clean.** A chicken bone in one pale cream. Bone needs mottling, grease, dried meat and dirt like the rest.
- **Read as something else.** Round sockets on a corn cob read as leopard print; a gray banana peel read as wooden planks. Keep the food's own color and break up regular patterns.
- **Mold as solids.** A tomato's mold read as bright white cubes. Paint it soft.

## Open

- **Names the check accepts.** Specs' materials must match the shared lists. Once the page is agreed, the four kinds join the [materials table](../shared-lists.md#materials) as short rows pointing here. *(open)*
- **Age as a look.** "Days to weeks" is one age. A generator might offer a few, like fresh, days, weeks, as looks of the same model. *(open)*
- **Whether material pages are a part of their own** in the map, next to recipe pages, or stay inside the shared lists. *(open)*
- **How to test this page:** rebuild a few food objects from it alone, some outside Scraps, like the pumpkin, and compare them with the scout picks. *(open)*
