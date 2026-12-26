# Baseline

An experiment, kept apart from the library and the Field Guide. Started 2026-12-23, from the owner's idea after the milk carton went from 22 to 20 triangles.

**The question:** what is the lowest-triangle version of each model that still looks as detailed as the one we have, and can we write rules that find it every time?

A **baseline** is that version. It sits beside the detailed model and doesn't replace it.

## Why

The milk carton is all flat faces, so its minimum is exact: 20. Round and soft shapes have no exact minimum. The scout models also look built up to their budget: half of the 300 have more than 282 triangles, and many small ones sit just under the 300 limit.

## The rule for when to stop

Remove triangles until you can see the difference at the distance the object is judged at, then go back one step. Every build brings both: the baseline, and the version one step too far, which shows why it stopped.

## How it runs

1. Opus plans each object: what must stay, what moves into the texture.
2. A fresh session on high builds it, Sonnet or Opus (see below), from [rules.md](rules.md) and its own brief in `briefs/`.
3. Opus compares old and new, and sends back what's weak. The builder never has the last word on its own work.
4. The owner makes the final call.

Then the rules are fixed up for each kind of shape, tried on new objects, and only then used on the rest.

## The pilot

All eleven objects are built. The owner accepted them as detailed enough on 2026-12-23, so they set the standard.

| Kind of shape | Object | Detailed | Baseline | Folder |
|---|---|---|---|---|
| Flat | Milk carton (done as a probe) | 22 | 20 | |
| Flat | Pizza box | 82 | 12 | `pizza-box/` |
| Round | Food can | 288 | 171 | `food-can-12/` |
| Round | Beer bottle | 492 | 266 | `beer-bottle/` |
| Wheel | Car tire | 864 | 512 | `car-tire/` |
| Soft | Work boot | 228 | 88 | `work-boot-opus/` |
| Soft | Sandbag | 324 | 86 | `sandbag/` |
| Frame | Lawn chair | 628 | 228 | `lawn-chair-2/` |
| Frame | Shopping cart | 1,246 | 194 | `shopping-cart-opus/` |
| Many parts | Office chair | 1,324 | 461 | `office-chair/` |
| Large | Couch | 2,164 | 461 | `couch/` |

Without the milk carton, that is 7,640 triangles down to 2,479, a cut of 68%. `models/pilot.png` shows all ten.

## The second batch

Ten objects with shapes the rules hadn't met, to see whether the rules work on their own. The owner accepted all ten on 2026-12-23.

| Kind of shape | Object | Detailed | Baseline | Cut | Built by | Folder |
|---|---|---|---|---|---|---|
| Boxy appliance | Refrigerator | 916 | 154 | 83% | Sonnet | `refrigerator/` |
| Many parts | Upright vacuum | 1,444 | 412 | 71% | Sonnet | `upright-vacuum/` |
| Open and woven | Wicker basket | 1,368 | 406 | 70% | Sonnet | `wicker-basket/` |
| Wheels and frame | Bicycle | 2,502 | 826 | 67% | Opus | `bicycle/` |
| Wire cage | Table fan | 1,438 | 510 | 65% | Opus | `table-fan-opus/` |
| Character | Teddy bear | 1,270 | 481 | 62% | Opus | `teddy-bear/` |
| Tiny and thin | Plastic fork | 224 | 92 | 59% | Sonnet | `plastic-fork/` |
| Limp | Banana peel | 272 | 146 | 46% | Sonnet | `banana-peel/` |
| Boards | Wood pallet | 420 | 280 | 33% | Sonnet | `wood-pallet/` |
| Open and round | Metal trash can | 728 | 510 | 30% | Sonnet | `metal-trash-can/` |

That is 10,582 triangles down to 3,817, a cut of 64%. `models/batch-2.png` shows all ten. With the pilot, twenty objects went from 18,222 to 6,296, a cut of 65%.

**Did the rules work on their own?** For finding the waste, yes. For knowing when to stop, no: 4 of the 10 passed first time, and 6 went back once. All six had been cut too far on the outline (the basket's rim, the banana's tips, the fan's rims, the vacuum's grip, the bicycle's tires, the bear's plumpness). Fixing them cost 11 to 100 triangles each. The rules now say where to look for this. The review step stays.

Cost: about 4.1 million tokens for eleven builds with their repairs, most of them 210,000 to 420,000, the bear 730,000 (see Cost). Most took 5 to 17 minutes. The bear took 48.

**Faults found in the detailed models,** not changed there:
- Wicker basket: both floors face the wrong way, and the rim, handle and feet are inside out.
- Upright vacuum: the stem, grip and cord are inside out, and the housing is open underneath.
- Table fan: the tilt knobs float beside the yoke, and the base has no underside.
- Bicycle: the rear cog floats off the frame, and the rear tire hangs 3 mm above the ground.
- Banana peel: the strips start clear of the stalk.
- Refrigerator: an open slot behind the top hinge cover.

## The drums

The first whole category: thirteen objects, five builders, each making up to four similar ones in a row. The owner accepted all thirteen on 2026-12-23.

| Object | Detailed | Baseline | Cut | Built by | Folder |
|---|---|---|---|---|---|
| Bathtub water bladder | 1,343 | 278 | 79% | Opus | `bathtub-water-bladder/` |
| Gas cylinder | 1,400 | 374 | 73% | Sonnet | `gas-cylinder/` |
| Burn barrel | 1,200 | 386 | 68% | Sonnet | `burn-barrel/` |
| Compressed air tank | 1,308 | 425 | 68% | Sonnet | `compressed-air-tank/` |
| Heating oil tank | 2,778 | 916 | 67% | Opus | `heating-oil-tank/` |
| Wood barrel | 1,090 | 420 | 61% | Sonnet | `wood-barrel/` |
| Keg | 1,116 | 436 | 61% | Sonnet | `keg/` |
| Rain barrel | 1,448 | 585 | 60% | Sonnet | `rain-barrel/` |
| Intermediate bulk tank | 1,410 | 634 | 55% | Opus | `intermediate-bulk-tank/` |
| Septic tank lid | 1,014 | 456 | 55% | Sonnet | `septic-tank-lid/` |
| Plastic drum | 1,032 | 484 | 53% | Sonnet | `plastic-drum/` |
| Waste oil tank | 1,460 | 772 | 47% | Opus | `waste-oil-tank/` |
| Water tank | 1,376 | 902 | 34% | Sonnet | `water-tank/` |

That is 17,975 triangles down to 7,068, a cut of 61%. `models/drums.png` shows all thirteen. With the twenty before them, 36,197 went to 13,364, a cut of 63%.

**Round things save more than the pilot suggested** (41 to 46% there, 53 to 73% on the barrels and cylinders here). The water tank saves least, because its five ribs are its outline.

**Passing first time:** 5 of 13. The other eight went back once. Six of them had stopped too soon, the opposite of the second batch, after the rules warned so firmly about cutting too far. Four had a fault that showed (the wood barrel's hoop and rim, the rain barrel's scuffs, the bulk tank's cage colour, a painted seam on the bladder). The rules now cover both directions.

**Did grouping save tokens?** Some new ones, but not the re-reading. See Cost.

**Faults found in the detailed models,** not changed there:
- Burn barrel: the inner wall comes through the dent as a big dark patch, and is inside out.
- Intermediate bulk tank: the cage and deck top are inside out, the label's print is mirrored, and the tank floats 20 mm above the deck. Turned the right way, the cage looks a little paler than on the detailed model.
- Bathtub water bladder: no underside.
- Wood barrel: the loose hoop's picture is smeared.
- Water tank: the broken pipe ends have open slits.

## The bins

The second whole category, trash cans and bins: eleven objects, five builders with two or three each. The owner accepted all eleven on 2026-12-24.

| Object | Detailed | Baseline | Cut | Built by | Folder |
|---|---|---|---|---|---|
| Dumpster | 1,310 | 201 | 85% | Opus | `dumpster/` |
| Trash can lid | 695 | 174 | 75% | Opus | `trash-can-lid/` |
| Recycling bin | 660 | 198 | 70% | Sonnet | `recycling-bin/` |
| Ash can | 775 | 250 | 68% | Sonnet | `ash-can/` |
| Skip bin | 1,168 | 402 | 66% | Opus | `skip-bin/` |
| Step trash can | 738 | 260 | 65% | Sonnet | `step-trash-can/` |
| Wastebasket | 764 | 290 | 62% | Sonnet | `wastebasket/` |
| Plastic trash can | 720 | 358 | 50% | Sonnet | `plastic-trash-can/` |
| Wheeled trash bin | 766 | 387 | 49% | Sonnet | `wheeled-trash-bin/` |
| Compost bin | 658 | 348 | 47% | Sonnet | `compost-bin/` |
| Street litter bin | 730 | 402 | 45% | Opus | `street-litter-bin/` |

That is 8,984 triangles down to 3,270, a cut of 64%. `models/bins.png` shows all eleven. All forty-four so far: 45,181 went to 16,634, a cut of 63%.

**Big plain boxes save most.** The dumpster's dents went into a normal map, and what is left is a box, a rail and a few fittings. Bins with holes, handles and wheels save least.

**Passing first time:** 3 of 11 (dumpster, compost bin, ash can). The other eight went back, and the step trash can went back twice. The faults were open rims with too few sides, dents (too sharp, then gone from the outline), print cut by a fold, and a handle that no longer looked like a loop.

**Faults found in the detailed models,** not changed there:
- Ash can: no underside, and the standing stubs are inside out.
- Trash can lid: the handle hangs 8 mm off the ground.
- Skip bin: the lug at the crushed corner floats clear of the wall.
- Plastic trash can: the handles poke through the wall, and the inner wall comes through the dent.
- Wheeled trash bin: the inner wall comes through the front corner's dent, and there is a slit under the lid's rim.
- Step trash can: the catch has faces inside out.
- Wastebasket: the rim pokes through the liner in dark slivers.

## A cheaper way: the six-object test

2026-12-24. The owner asked why a baseline costs more than a new model, and agreed to a test: three existing models with a lighter process ([light-brief.md](light-brief.md)), and three new ones built lean from the start ([lean-brief.md](lean-brief.md)). All by Sonnet on high, one builder each, at most 6 looks and one round of fixes. The owner accepted them the same day, and the lighter process is now the standard. `models/light-test.png` shows all six.

| Object | How | Detailed | Result | Fix round | New tokens | Re-read |
|---|---|---|---|---|---|---|
| Microwave | light | 954 | 255 | none | 165,000 | 1.5 million |
| Five-gallon bucket | light | 1,008 | 510 | none | 151,000 | 1.2 million |
| Fire extinguisher | light | 1,202 | 477 | none | 159,000 | 1.1 million |
| Window air conditioner | new | | 201 | yes, still 201 | 187,000 | 1.9 million |
| Milk can | new | | 368 | yes, from 618 | 182,000 | 2.0 million |
| Camp lantern | new | | 426 | yes, from 818 | 201,000 | 1.8 million |

- **The light process works.** 158,000 new tokens an object, about half of the drums (308,000) and a third of the bins (442,000), and about a fifth or less of the re-reading. All three passed the first time, with the outline never more than 5.2 px off. They stop a little above the floor: the bucket could probably lose more.
- **Building lean costs the same as building.** The first builds took 142,000 new tokens on average, and a normal scout build takes about 142,000 (the middle one of 279). The fix round added about 48,000.
- **Rules alone didn't keep round objects lean.** Both needed cutting. A range and side counts are now in lean-brief.md; whether they save the fix round isn't tested.
- **Still weak:** the lantern's knobs and mantle look angular up close, and the air conditioner's bent corner looks a little cut off from behind.
- **What it doesn't show:** three objects each is few, they are different objects from the ones before, and soft shapes, wire and big things weren't tried.

About 90 of the scout's remaining objects have 400 triangles or more, and hold more than half of all the triangles left. At this cost they would take about 14 million new tokens.

## The cleaners

The third whole category, and the first with the lighter process: eight objects, one builder each. The owner accepted all eight on 2026-12-24.

| Object | Detailed | Baseline | Cut | Built by | Folder |
|---|---|---|---|---|---|
| Robot vacuum | 849 | 265 | 69% | Sonnet | `robot-vacuum/` |
| Handheld vacuum | 1,004 | 360 | 64% | Sonnet | `handheld-vacuum/` |
| Canister vacuum | 1,334 | 540 | 60% | Opus | `canister-vacuum/` |
| Garment steamer | 1,326 | 548 | 59% | Sonnet | `garment-steamer/` |
| Floor polisher | 1,072 | 463 | 57% | Sonnet | `floor-polisher/` |
| Wet-dry vacuum | 1,124 | 491 | 56% | Sonnet | `wet-dry-vacuum/` |
| Pressure washer | 1,288 | 645 | 50% | Opus | `pressure-washer/` |
| Carpet cleaner | 932 | 500 | 46% | Sonnet | `carpet-cleaner/` |

That is 8,929 triangles down to 3,812, a cut of 57%. `models/cleaners.png` shows all eight. With the three from the six-object test, all fifty-five rebuilt so far went from 57,274 to 21,688, a cut of 62%.

**Passing first time:** 7 of 8. The wet-dry vacuum looked right but stopped too early, at 641. One round took it to 491. The reviewer softened one painted line on the floor polisher.

**The lighter process stops a little above the floor.** The carpet cleaner's wheels (72 triangles) could still lose some. It wasn't worth another round.

**Faults found in the detailed models,** not changed there:
- Pressure washer: the frame cuts through the grips, the flat wheel floats 21 mm off the ground, and the wheels are open on the inside.
- Canister vacuum: the wheels have no backs, so part of them vanishes from low on the far side.
- Garment steamer: the lettering is mirrored.
- Robot vacuum: the bumper's ends are open.
- Wet-dry vacuum: a hard shading line down the front of the drum.

**Two faults in the measuring tool, fixed:**
- Tall objects ran out of the outline picture, which gave false figures (168 and 249 px; really 8.5 and 5.8). Tall objects measured before 2026-12-24 may have a wrong worst figure in their notes.
- Some builders gave every triangle its own three corners, so a few baselines had more vertices than the detailed model. The tool now joins corners that are the same in everything, before it counts and exports. Fourteen objects were measured again: the pictures are the same to the pixel, and all fourteen have fewer vertices than the detailed model.

## The wheels

The fourth whole category, with the lighter process: eleven objects, one builder each. The car tire was already in the pilot, and the wheel chock (253 triangles) is under the 400 mark, so it was left out. The owner accepted all eleven on 2026-12-24.

| Object | Detailed | Baseline | Cut | Built by | Folder |
|---|---|---|---|---|---|
| Hubcap | 684 | 210 | 69% | Sonnet | `hubcap-take-2/` |
| Wheel with tire | 960 | 386 | 60% | Opus | `wheel-with-tire/` |
| Trailer wheel | 876 | 356 | 59% | Sonnet | `trailer-wheel/` |
| Inner tube | 696 | 295 | 58% | Opus | `inner-tube/` |
| Bicycle tire | 760 | 336 | 56% | Sonnet | `bicycle-tire/` |
| Steel rim | 702 | 344 | 51% | Sonnet | `steel-rim/` |
| Alloy rim | 914 | 463 | 49% | Opus | `alloy-rim/` |
| Truck tire | 712 | 396 | 44% | Opus | `truck-tire/` |
| Tractor tire | 1,228 | 704 | 43% | Opus | `tractor-tire/` |
| Tire chain | 426 | 260 | 39% | Opus | `tire-chain/` |
| Motorcycle tire | 768 | 480 | 38% | Sonnet | `motorcycle-tire/` |

That is 8,726 triangles down to 4,230, a cut of 52%. `models/wheels.png` shows all eleven. All sixty-six rebuilt so far: 66,000 went to 25,918, a cut of 61%.

**Passing first time:** all 11. The reviewer changed one number on the bicycle tire, which took away a dotted line.

**Open tires save least.** Nearly every ring draws the outside or the edge of the hole. A tire closed by its rim saves more: its inside can't be seen, so it has none.

**Weakest:** the bicycle tire's knobs look smoother along the near edge than in the detailed model. The steel rim's far side is darker, because a fault was fixed.

**Faults found in the detailed models,** not changed there:
- Steel rim: the barrel is inside out, so its light and dark sides are swapped.
- Truck tire: the face of the peeled strip's broken end is inside out, so it doesn't show.
- Trailer wheel: the rim is only on top, so the tire is open from below.
- Inner tube: the valve's boot hangs out below the wall, open at the end.
- Tire chain: the hook and ring float above their chains, and the heap hovers 3 mm off the ground.
- Wheel with tire: the rust on the well's walls is stretched into stripes.

## The small appliances

The fifth whole category, with the lighter process: seven objects, one builder each. The microwave was already in the pilot, and the other small appliances are under the 400 mark. The owner accepted all seven on 2026-12-24.

| Object | Detailed | Baseline | Cut | Built by | Folder |
|---|---|---|---|---|---|
| Toaster oven | 881 | 350 | 60% | Sonnet | `toaster-oven-take-2/` |
| Air fryer | 984 | 392 | 60% | Sonnet | `air-fryer/` |
| Blender | 1,331 | 536 | 60% | Sonnet | `blender/` |
| Slow cooker | 1,374 | 578 | 58% | Opus | `slow-cooker/` |
| Coffee maker | 1,129 | 495 | 56% | Opus | `coffee-maker/` |
| Stand mixer | 1,354 | 596 | 56% | Opus | `stand-mixer-take-2/` |
| Food processor | 1,024 | 509 | 50% | Sonnet | `food-processor/` |

That is 8,077 triangles down to 3,456, a cut of 57%. `models/small-appliances.png` shows all seven. All seventy-three rebuilt so far: 74,077 went to 29,374, a cut of 60%.

**Passing first time:** all 7. The reviewer also drew each one with its loose parts taken off, and the parts alone: nothing is open or missing.

**See-through parts** went from two skins to one, drawn from both faces. On the blender the print sits on a label of its own, so it never shows backwards. On the coffee maker the cup marks now show on the far side too, faintly.

**Weakest:** the food processor's handle is boxier and brighter. The back end of the stand mixer's head is crisper.

**Faults found in the detailed models,** not changed there:
- Stand mixer: pale stretched patches on the nose and the foot's tip, name plates standing clear of the head at one end, and a cord floating behind the column.
- Air fryer: a square shadow painted under the handle, and a line down the middle of the back.
- Food processor: the base and the lid are open underneath.
- Coffee maker: the carafe's lid has no underside.
- Blender: the handle's ends poke through the jar's wall.
- Toaster oven: the rack passes through the open door's glass. Kept in the baseline.

## Shipping

The sixth whole category, with the lighter process: six objects, one builder each. The other shipping objects are under the 400 mark. The owner accepted all six on 2026-12-24.

| Object | Detailed | Baseline | Cut | Built by | Folder |
|---|---|---|---|---|---|
| Cardboard sheet | 1,136 | 154 | 86% | Sonnet | `cardboard-sheet/` |
| Bubble sheet | 1,344 | 230 | 83% | Opus | `bubble-sheet/` |
| Mailing tube | 1,136 | 340 | 70% | Opus | `mailing-tube/` |
| Plastic strapping | 888 | 268 | 70% | Sonnet | `plastic-strapping/` |
| Bulk sack | 1,038 | 368 | 65% | Opus | `bulk-sack/` |
| Plastic pallet | 492 | 188 | 62% | Sonnet | `plastic-pallet/` |

That is 6,034 triangles down to 1,548, a cut of 74%, the biggest of any category. `models/shipping.png` shows all six. All seventy-nine rebuilt so far: 80,111 went to 30,922, a cut of 61%.

**Thin sheets save most.** The detailed ones were even grids. Only the edges and the folds make the outline, so the middle needs almost nothing.

**Passing first time:** five. The bulk sack went back once: its standing loops shrank to a hairline seen from straight ahead, the folds across its top were too weak, and its spout was too neat. The fixes cost 36 triangles.

**Not quite the same pose:** the bubble sheet's loose top layer sank through the layer below. It now lies clear and its torn end curls up, so its outline differs by up to 16 px there.

**Weakest:** the bulk sack's bunched top is still a little neater than the detailed one.

**Faults found in the detailed models,** not changed there:
- Bubble sheet: the top layer sinks up to 24 mm through the one below.
- Plastic pallet: the walls of the four big openings are inside out, so they never show, and the corner feet poke past the deck.
- Bulk sack: the walls don't meet at the corners, which leaves a white gap, and the spout's end shows smeared print.
- Mailing tube: the inside wall pokes through as a dark patch, and the plug has no back.
- Cardboard sheet: the edge strip faces inwards.
- Plastic strapping: blocky steps from light to dark along the strap.

**The tool** cut off the corners of anything over about 1 m wide in the near and around pictures. They now grow to fit, at the same scale; two smaller objects were drawn again and match to the pixel.

## The crates

The seventh whole category, with the lighter process: seven objects, one builder each. The owner accepted all seven on 2026-12-24.

| Object | Detailed | Baseline | Cut | Built by | Folder |
|---|---|---|---|---|---|
| Bottle crate | 532 | 115 | 78% | Sonnet | `bottle-crate/` |
| Produce crate | 551 | 139 | 75% | Sonnet | `produce-crate/` |
| Wood crate | 472 | 117 | 75% | Sonnet | `wood-crate/` |
| Storage bin | 804 | 211 | 74% | Sonnet | `storage-bin/` |
| Bread tray | 504 | 162 | 68% | Sonnet | `bread-tray/` |
| Hamper | 934 | 299 | 68% | Opus | `hamper-take-2/` |
| Plastic tote | 788 | 414 | 47% | Opus | `plastic-tote/` |

That is 4,585 triangles down to 1,457, a cut of 68%. `models/crates.png` shows all seven. All eighty-six rebuilt so far: 84,696 went to 32,379, a cut of 62%.

**Passing first time:** all seven. The lids of the hamper, the wood crate and the tote, and the storage bin's open drawer, were taken off to check: each leaves a finished box.

**Why the tote saved least:** its rounded corners run through the tub, the lip and the lid, and it is finished inside for when the lid comes off.

**Weakest:** the produce crate's gaps are cut out in the texture, so their edges are slightly stair-stepped close up. The bread tray's corner posts sit flusher with the walls, and its grid looks a little busier.

**Faults found in the detailed models,** not changed there:
- Hamper: the lid hovered 7 mm above the rim, and the rope pattern was smeared plain on most of the rims.
- Storage bin: broken stripes along the foot, where two faces lay in the same place, and a loose plate behind the middle finger hole.
- Plastic tote: the ribs and the lettering bent where they crossed the big triangles, and the lid's ribs sank into its panel.
- Produce crate: the wire bands ended in T-shaped caps standing off the rim.
- Wood crate: the end stencil floated 16 mm off the boards.
- Bottle crate: 192 of its 532 triangles could never be seen.

## The picked leftovers

The last seven of the owner's picked models with 400 triangles or more, from Drinks, Food and Bathroom. The lighter process, one builder each. The owner accepted all seven on 2026-12-24.

| Object | Detailed | Baseline | Cut | Built by | Folder |
|---|---|---|---|---|---|
| Bread bag | 732 | 224 | 69% | Opus | `bread-bag/` |
| Shower caddy | 1,136 | 473 | 58% | Opus | `shower-caddy/` |
| Liquor bottle | 496 | 250 | 50% | Opus | `liquor-bottle/` |
| Mason jar | 486 | 262 | 46% | Sonnet | `mason-jar-take-2/` |
| Drink pack | 1,422 | 894 | 37% | Opus | `drink-pack-take-2/` |
| Wine bottle | 432 | 284 | 34% | Sonnet | `wine-bottle/` |
| Jam jar | 444 | 322 | 27% | Sonnet | `jam-jar/` |

That is 5,148 triangles down to 2,709, a cut of 47%. `models/leftovers.png` shows all seven. All ninety-three rebuilt so far: 89,844 went to 35,088, a cut of 61%.

**Passing first time:** three of seven: the shower caddy, the liquor bottle and the jam jar. The other four each had one small fault, fixed in the review without sending them back: the wine bottle's mouth read as a cap, the mason jar's rim was a cut-out with jagged edges, the bread showed through the bread bag's open neck, and the drink pack's film left a dotted line in its shadow.

**Why these saved less:** seen from 0.6 m, a jar's round edge needs nearly all its 12 to 16 sides, and the detailed ones had no more than that. Only rings could go. The drink pack is 15 bottles that were already cheap, at 88 triangles each, now 58.

**Weakest:** the bread bag's small print is harder to read near the ground, and its tail is less crumpled. The jam jar's shoulder is one slope, not a curve.

**Lids off:** the liquor bottle, the mason jar and the jam jar each show a finished neck and mouth.

**Not tested:** the drink pack's film in an exported GLB file. Its shadow may lose the torn edge there.

**Faults found in the detailed models,** not changed there:
- Drink pack: the words on the bottles run backwards, the label is squashed onto each shoulder a second time, and leaning bottles come through the tray.
- Bread bag: the loaf pokes through the film, and its end by the tie is inside out, so it never shows.
- Shower caddy: open notches where the wires meet, and S-hooks that float above the rim.
- Mason jar: the rust on the band's rim is smeared into blocks.
- Jam jar: the small print zigzags, the label shows mirrored from behind, and the letters run off the lid's gold disc.
- Liquor bottle: the scratches on the base run to a middle point.

## Garden decor

The seven heaviest of the scout's Garden decor models, all over 850 triangles, built on 2026-12-24 with the light process after the owner asked whether the new models had become too complex. The owner accepted all seven the same day.

| Object | Detailed | Baseline | Cut | Built by | Folder |
|---|---|---|---|---|---|
| Stone lion | 1,131 | 518 | 54% | Opus | `stone-lion/` |
| Lawn deer | 876 | 451 | 49% | Opus | `lawn-deer/` |
| Bottle tree | 1,095 | 570 | 48% | Opus | `bottle-tree/` |
| Fiberglass statue | 1,274 | 679 | 47% | Opus | `fiberglass-statue/` |
| Tire planter | 852 | 480 | 44% | Sonnet | `tire-planter/` |
| Fountain | 1,176 | 681 | 42% | Sonnet | `fountain/` |
| Scrap metal sculpture | 854 | 504 | 41% | Opus | `scrap-metal-sculpture/` |

That is 7,258 triangles down to 3,883, a cut of 47%. `models/garden-decor.png` shows all seven. With these, a hundred are rebuilt: 97,102 went to 38,971, a cut of 60%.

**Passing first time:** four of seven. The other three went back once. The fountain's upper bowl was a pointed star from above. The deer's hooves came to a point like slippers, and it had a pale fleck at the belly. The lion's forelegs came through the mane, and painted grooves on his rump looked like wrinkles.

**Why these saved less than most:** nearly all of them is outline: petals, plumes, antlers, ten bottles, a round rim. All seven ended over the guide in their briefs or near its top.

**What worked:**
- **An animal's face can keep its look at 100 triangles or fewer** when the eyes, nostrils and mouth are baked from the detailed model. The lion's head took 98, the deer's about 38.
- **Feathers and locks go into a normal map,** with real points only where they break the outline.
- **A scalloped edge needs two corners out and one in for each scallop.** With one and one it is a star. Everything below and inside it can be plain round.
- **A hoof or a square foot turned corner forward reads as a slipper.** Put a flat edge or a blunt toe in front.

**Parts off:** the scrap bird's body is whole behind its loose wing, and the bottle tree's rods are whole under their bottles. The fountain's pedestal has a finished top.

**Weakest:** from behind, the lion's rump is one plain round shape, and his shadow has a pinhole or two of light. The fountain's rim is a little more faceted. The rooster and the lion each carry a normal map the detailed model didn't have.

## A short version for the library

[low-from-the-start.md](low-from-the-start.md) is the short version for building new models low from the start, with triangle counts by shape from the 97 baselines accepted by then: the ninety-three before Garden decor, the milk carton, and the three new ones from the six-object test. Drafted on 2026-12-24 at the owner's word, then added to the library the same day as [low-from-the-start.md](../../library/docs/low-from-the-start.md), again at the owner's word, with medium's triangle range starting at 200 instead of 300.

### The page test

Four new objects, each built once from the page alone ([page-test-brief.md](page-test-brief.md)), with no count in the brief and no fix round. Set beforehand: the page works for a shape if the count lands between the lowest and highest of its row and the object reads as detailed at 2 m. All four did. The owner accepted all five models as detailed enough on 2026-12-24. `models/page-test.png` shows them.

| Object | Row | As built | Most in the row | Lowest to highest | Now | Built by | New tokens |
|---|---|---|---|---|---|---|---|
| Desktop tower | Box-shaped | 268 | 200 to 390 | 154 to 461 | 268 | Sonnet | 155,000 |
| Sleeping bag | Soft | 262 | 150 to 280 | 86 to 481 | 263 | Opus | 223,000 |
| Birdcage | Wire | 456 | 300 to 470 | 194 to 826 | 456 | Opus | 153,000 |
| Water heater | Drum, tank | 615 | 370 to 510 | 250 to 916 | 613 | Sonnet | 203,000 |
| Duffel bag, not counted | Soft | 407 | 150 to 280 | 86 to 481 | 407 | Opus | 223,000 |

- The duffel bag's builder read rules.md first, against its brief, so it says nothing about the page. The sleeping bag took its place.
- "As built" is what each builder handed over, after looking at its own work up to six times. Their first drafts were higher for the tower (323) and the sleeping bag (310).
- Fixed afterwards: the ground showed through the water heater's rust hole from above, and the sleeping bag's folded corner had a gap at the front.
- The water heater is above most of its row because its taps, valves and pipes took a third of the count (223).
- All five together: 958,000 new tokens, 192,000 each, and 1.4 million re-read each.

## Cost

Counted from each builder's own record: everything it read for the first time, plus everything it wrote, repairs included. Earlier figures here came from the builders' reports and were too low.

| | New tokens per object | Re-read per object |
|---|---|---|
| Second batch, one builder each | 373,000 | 6.0 million |
| Drums, mostly grouped | 308,000 | 6.3 million |
| Bins, all grouped | 442,000 | 8.6 million |
| Cleaners, lighter process, one builder each | 176,000 | 1.4 million |
| Wheels, the same | 171,000 | 1.5 million |
| Small appliances, the same | 211,000 | 1.7 million |
| Shipping, the same | 176,000 | 1.4 million |
| Crates, the same | 167,000 | 1.3 million |
| Picked leftovers, the same | 162,000 | 1.1 million |
| Garden decor, the same | 255,000 | 2.8 million |

A builder re-reads its whole session at every step. That is much cheaper per token, but there is a lot of it, and a longer session has more to re-read. So grouping saved 17% of the new tokens and nothing on re-reading. The objects differ too, so this is a rough comparison.

The bins cost the most so far, 43% more new tokens than the drums. More of them went back (8 of 11, against 8 of 13), and work stopped once at a usage limit, after which a session has to be read in again. How much each added isn't known. On the bins, Opus used fewer tokens per object than Sonnet: 403,000 new and 5.3 million re-read, against 463,000 and 10.5 million. The two built different objects, so that isn't a fair race.

The cleaners cost 40% of what the bins did in new tokens, and a sixth of the re-reading: 1.4 million new tokens for all eight.

Garden decor cost the most of the light batches, 1.8 million new tokens for all seven. The three that went back took more than half of it, and the lion alone 366,000.

## Sonnet or Opus

Both built these from the same brief, without seeing each other's.

| Object | Sonnet | Opus | Picked |
|---|---|---|---|
| Office chair | 461 | 463 | Sonnet's: they look the same |
| Shopping cart | 322 | 194 | Opus's: as good at the judging distance |
| Work boot | 119 | 88 | Opus's. Sonnet's keeps a little more of the ankle's curve and the torn collar |
| Table fan | 822 | 510 | Opus's: the guard became a shell with the wires cut out. Sonnet kept it as real wire |

Sonnet trims the parts it is given. Opus also asks what each part needs to be: wheels cut out of squares, frame wires printed on the panels. In the pilot, Opus used fewer tokens each time (268,000 to 308,000, against 333,000 to 416,000), though each costs more. On the fan it used more (393,000 against 303,000). On the fan, from the second batch, the gap was still there, partly because the rules then allowed cut-outs only where an object already had them. That is fixed.

So: Sonnet for boxes, boards, cans and other simple shapes. Opus for wires, wheels, frames, soft shapes and anything with a face.

## What the pilot taught

- **The method works on every kind of shape.** Round things save least (41 to 46%), because their sides are their outline. Frames, soft things and large things save most.
- **Rethinking parts saves more than trimming them.** It is now the first step in the rules.
- **The numbers can't judge softness.** The sandbag got to 62 triangles with fair numbers, and looked stiff. 24 more brought it back.
- **The review step mattered on 5 of the 10:** a better trade on the can, a glint on the chair, the stiff sandbag, a bottle label that would have broken on export, and hidden triangles in the couch.
- **Cost:** 180,000 to 640,000 tokens an object with repairs. A first build took 3 to 13 minutes.

## Open

- Leaving one side out of thin tubes, found on the bicycle, could also shrink the lawn chair, shopping cart and office chair.
- The lawn chair's arm cap no longer comes off. Keeping it loose costs about 24 triangles.
- The bottle's label stands half a millimetre off the glass. It can flicker from 3 m on in a game whose camera is set to see extremely close things.
- The car tire at 432 and the bottle at 258 are close calls.

## Measuring

```
node experiments/baseline/tools/compare.mjs "food can"            the build in food-can/
node experiments/baseline/tools/compare.mjs "food can" --source   only the detailed model
```

It draws the versions side by side, textured and as wireframe, and at the judging distance. It also measures:

- **Triangles never seen** from any side, such as a face lying against another.
- **Flat faces cut into more triangles than they need.** On the milk carton's old build it finds exactly the 2 spare ones on the bottom.
- **The outline** against the detailed model, from 24 sides, in pixels on a 1080p screen at the judging distance.
- **The same object from the front, the side and above,** at the judging distance (`-around.png`).
- Vertices, draws, materials and textures, since those often cost a game more than triangles do.

The detailed models are listed in `sources.json`. Pictures and GLB files go in `models/`, which git ignores.

## In the library's browser

The accepted baselines show there beside their detailed models (the owner's go-ahead, 2026-12-24). After a new one is accepted, write the list the browser reads:

```
node experiments/baseline/tools/list.mjs
```

Where the accepted folder isn't the object's own name, `baseline` in `sources.json` names it.

## The knives, from the tiers experiment

Six baselines that weren't made by this experiment's process. On 2026-12-25 the tiers experiment's knives pass ([experiments/tiers/](../tiers/README.md)) rebuilt five knives and the knife block from a knife generator, silhouette first. The owner asked for them on the site the same day. Each folder here holds that description, built by `experiments/tiers/knives/family.js`.

| Object | Detailed | Baseline | Cut | Folder |
|---|---|---|---|---|
| Plastic knife | 272 | 49 | 82% | `plastic-knife/` |
| Table knife | 130 | 49 | 62% | `table-knife/` |
| Kitchen knife | 146 | 63 | 57% | `kitchen-knife/` |
| Putty knife | 214 | 78 | 64% | `putty-knife/` |
| Utility knife | 250 | 69 | 72% | `utility-knife/` |
| Knife block | 252 | 118 | 53% | `knife-block/` |

That is 1,264 triangles down to 426, a cut of 66%.

- **They are new takes, not cut-down copies.** The tiers experiment asks for the fewest triangles that still capture the object, so handles, colours and wear differ from the detailed models. The other baselines keep the detailed model's look.
- **No "one step too far"** was built, and no review round was run here. The measurements are in `results/`.
- **The utility knife is turned end for end,** so its blade points the way the detailed model's does.
