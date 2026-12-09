# Tags

*(proposed)* First pass, 2026-12-09, written by AI for the owner's review. Words are defined in [words.md](../../docs/words.md).

Two tags for every object, kept here in one light list so neither [objects.md](objects.md) nor the specs grow heavier: **material** and **size class**, as [database.md](database.md) plans them. Values come only from the Materials and Size classes tables in [shared-lists.md](shared-lists.md). The rest, broad material, burnable, rusts and floats, are worked out from these and aren't written here.

This pass covers the Packaging group only, 97 objects, as a test before the other 20 groups.

## How to read it

- **Material:** every material any of the object's versions shows, the main one first and in bold.
- **Size:** the size class of the object's usual variant, by its longest side as the real object is: tiny up to 5 cm, small up to 30 cm, medium up to 1.5 m, large up to 3 m, huge over that.
- **Flag:** a word on why a line is uncertain. Blank lines are ones AI is fairly sure of.
- **Spec:** where an object has a spec, its material comes from the spec's own `tags` line and its size from the spec's sizes. The spec wins: when it changes, this line follows it.

Sizes here are from general knowledge, not measured. Once an object has a spec, its size class comes from the spec's sizes, as the [template](specs/template.md) says, and each variant takes its own.

## Rules that came up

*(proposed)* Picked while tagging. Each says what it settled.

1. **The main material is the one most of the object is**, what you see and what decides how it breaks and ages. It sets the derived tags, like burnable.
2. **A laminate takes its body layer.** A juice box is paperboard, plastic and a foil layer, and it breaks and ages as coated board, so it is coated board. A juice pouch is film with foil inside, so it is plastic film, as the [chip bag](specs/chip-bag.md) already is. The foil that shows in a tear goes in the texture.
3. **Coated board where a coat keeps liquid in:** paper cups, juice boxes, takeout cartons, ice cream tubs. Plain paperboard, like a cereal box or a six pack carrier, is cardboard, with corrugated board.
4. **A closure that is an object of its own stays out:** bottle cap, cork, jar lid, cup lid, drinking straw, twist tie, bread clip. They carry their own tags. A closure that is only a loose part, like a screw cap on a carton or a pump on a bottle, is listed. This is how the [beer bottle](specs/beer-bottle.md) (glass, its cap left out) and the [milk carton](specs/milk-carton.md) (its screw cap in) already work.
5. **Labels and print stay out.** They are print in the texture, as the Labels section of the shared lists says.
6. **Contents stay out.** A drink pack's cans and a diaper package's diapers are objects of their own.
7. **Every variant's material is listed, the default's first.** A food can is steel; a sardine tin can be steel or aluminum, so it lists both. This is how the [sandbag](specs/sandbag.md) works. The [drink can](specs/drink-can.md) doesn't yet: its steel variant isn't on its tag line (flagged below).
8. **Bamboo counts as wood.** It splits, splinters, grays and burns as wood does.
9. **The size class is the object as it usually lies, its first state.** A bag is sized filled, as the bag specs model it, not laid flat; a state bigger than that keeps the first state's class, as the template says.
10. **One that spans two classes takes its usual variant's and is flagged.** When it gets a spec, each variant takes its own class, as the [cardboard box](specs/cardboard-box.md) and [pizza box](specs/pizza-box.md) do.

## Proposed new material

*(proposed)* One, for the owner to decide.

| Material | Breaks by | Ages by | Rusts | Burns | Floats |
|---|---|---|---|---|---|
| Rigid foam | Snaps clean, crumbles into beads at the break, dents where pressed and stays dented | Yellows a little, goes chalky and brittle in sun, sheds beads | No | Melts, then burns | Yes |

**Why:** the shared lists' foam is soft foam, like a cushion's: it tears and goes powdery. Packaging foam, the white polystyrene of a foam cup, meat tray or packing block, snaps and crumbles into beads instead. Nine objects here would take it: foam cup, burger clamshell, meat tray, foam plate, food tray, foam packing block and packing peanuts as their main material, and egg carton and instant noodle cup as a variant's. Until it's decided they are tagged foam and flagged *rigid foam*.

Looked at and not proposed, since a listed material fits well enough:

- **Molded pulp** (egg carton, some paper plates): soft and fibrous, no layers, but it folds, tears and soaks as cardboard does.
- **Plastic net** (mesh fruit bag): a knitted onion bag frays and tears as woven plastic does. An extruded citrus net fits less well.
- **Tube laminate** (toothpaste tube): thicker than film and holds a squeeze, but crumples and tears as film does.
- **Ceramic** is needed elsewhere (ceramic shard, tiles), not in Packaging. It comes up with the next group that has it.

## Drinks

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
| Foam cup | **foam** | small | Rigid foam |
| Juice box | **coated board** | small | Laminate, rule 2; its straw is the drinking straw |
| Juice pouch | **plastic film** | small | Laminate, rule 2: reads as foil, behaves as film |
| Milk carton | **coated board**, hard plastic | small | Spec |
| Drink pack | **cardboard**, plastic film | medium | Spans: a 12 pack box or a 24 bottle case is medium, a film-wrapped six small. Which one the object means is open |
| Six pack carrier | **cardboard** | small | |
| Milk jug | **hard plastic** | small | |

## Food

| Object | Material | Size | Flag |
|---|---|---|---|
| Chip bag | **plastic film** | small | Spec |
| Candy wrapper | **plastic film**, paper, aluminum | small | Spans: a bar's wrapper is small, a twisted sweet's tiny. Paper and foil wrappers are older |
| Pizza box | **cardboard** | medium | Spec: the 10 inch box is small |
| Egg carton | **cardboard**, foam, hard plastic | small | Molded pulp counts as cardboard; foam is rigid foam. Edge: a dozen is about 30 cm, 18 eggs medium |
| Food can | **steel** | small | |
| Sardine tin | **steel**, aluminum | small | Many are aluminum now; steel taken as the default for its age |
| Cereal box | **cardboard**, plastic film | small | Edge: a usual box is about 30 cm, a family size medium. The film is its liner bag |
| Jam jar | **glass** | small | Rule 4: its lid is the jar lid |
| Yogurt cup | **hard plastic**, aluminum | small | The aluminum is its peel-off foil lid |
| Takeout carton | **coated board**, steel | small | The steel is its wire handle |
| Burger clamshell | **foam**, cardboard | small | Rigid foam. Which is the default: foam to about 1990, paperboard since |
| Squeeze bottle | **hard plastic** | small | |
| Ice cream tub | **coated board**, hard plastic | small | Spans: a pint or half gallon carton is coated board, a big tub hard plastic |
| Bread bag | **plastic film** | medium | Edge: a filled loaf is about 30 to 40 cm |
| Flour sack | **paper**, fabric | small | Spans: a 5 lb bag is about 28 cm, a 25 lb sack medium. Fabric for old cloth sacks |
| Instant noodle cup | **coated board**, foam | small | Paper since about 2020 in the US, rigid foam before; which is the default is open |
| Mason jar | **glass** | small | Rule 4: its lid and band are the jar lid |
| Spice jar | **glass**, hard plastic | small | Many jars are all plastic |
| Bakery box | **cardboard**, plastic film | small | Edge: a cake box can be over 30 cm. The film is its window |
| Meat tray | **foam**, plastic film | small | Rigid foam. The film is its wrap |
| Dog food bag | **paper**, plastic film | medium | Big bags today are often laminated or woven plastic; paper taken as the older default |

## Tableware

| Object | Material | Size | Flag |
|---|---|---|---|
| Paper plate | **paper** | small | Thick plates are pressed board or molded pulp, nearer cardboard; coated ones coated board |
| Foam plate | **foam** | small | Rigid foam |
| Plastic fork | **hard plastic** | small | |
| Plastic knife | **hard plastic** | small | |
| Plastic spoon | **hard plastic** | small | |
| Drinking straw | **hard plastic**, paper | small | |
| Cup lid | **hard plastic** | small | |
| Stir stick | **wood**, hard plastic | small | |
| Food tray | **foam**, cardboard | small | Which tray: taken as a throwaway lunch tray (rigid foam) or paper food boat. A cafeteria tray is hard plastic and medium, and not packaging |
| Paper napkin | **paper** | small | Folded or crumpled; open it is about 33 cm |
| Chopsticks | **wood** | small | Rule 8 |
| Skewer | **wood** | small | Rule 8 |
| Sauce packet | **plastic film** | small | Edge: about 5 to 6 cm, just past tiny; tiny's budget would do |

## Products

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

## Bags & wraps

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

## Shipping

| Object | Material | Size | Flag |
|---|---|---|---|
| Cardboard box | **cardboard** | medium | Spec: the appliance box is large |
| Mailing tube | **cardboard**, hard plastic | medium | The hard plastic is its end caps |
| Padded mailer | **paper**, plastic film | small | Spans: common sizes are 25 to 30 cm, larger ones medium. Some are all film |
| Wood pallet | **wood** | medium | Spec |
| Plastic pallet | **hard plastic** | medium | |
| Foam packing block | **foam** | small | Rigid foam. Spans: end caps for a TV or appliance are medium |
| Packing peanuts | **foam** | tiny | Rigid foam. One peanut; a spill is the pile builder's. Starch peanuts dissolve |
| Bubble sheet | **plastic film** | medium | |
| Packing tape roll | **plastic film**, cardboard | small | The cardboard is its core |
| Bulk sack | **woven plastic** | medium | Edge: a usual bag is about 90 cm by 90 by 110; tall ones reach large |
| Plastic strapping | **hard plastic**, steel | medium | Taken as a cut tangle about a metre across. Steel strapping is older. Strap plastic bends more than hard plastic, but cracks and snaps as it ages |
| Cardboard sheet | **cardboard** | medium | Spans: a flattened box is medium, a big sheet large |

## Counts

97 objects: 75 small, 21 medium, 1 tiny, none large or huge. 61 with one material. 69 flagged, 9 of them for rigid foam.

Main materials: hard plastic 25, plastic film 16, cardboard 14, glass 10, foam 7, paper 7, coated board 6, wood 4, aluminum 3, steel 3, woven plastic 2.

## Into the browser

Not built yet: the browser's code is another lane's. How it could go, for whoever builds it:

1. `build.py` already reads `docs/objects.md` and writes `browser/js/catalog-data.js`. It would also read this file's tables: each row under a category heading gives the object, its materials (the bold one is main) and its size class. About 30 lines.
2. Each object in the catalog data gets `material: [...]` with the main one first, and `size: "small"`. A few bytes each, which stays inside the catalog's budget in database.md.
3. The build warns when a row's object isn't in `objects.md`, when a value isn't in the shared lists, or when a spec's own tag line disagrees with the row here; the spec wins.
4. Derived tags come from the Materials table in the shared lists: burnable and floats from the main material's row, rusts if any listed material rusts. The build can write them, or the browser can work them out.
5. The flag column stays out of the browser data. It is for the review.

## Open

- Whether rigid foam joins the shared lists.
- Whether the drink can's tag line should list steel, by rule 7.
- Which object a few names mean: water jug, drink pack, food tray, blister pack, shrink wrap.
- Which variant is the default where the material changed over time: burger clamshell, instant noodle cup, sardine tin, dog food bag.
- Whether tags stay in this one file as the library grows to 20 groups, about 1,700 objects, or split into one file per group.
