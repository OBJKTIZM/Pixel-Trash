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

The first whole category: thirteen objects, five builders, each making up to four similar ones in a row. Waiting for the owner's verdict.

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

## Cost

Counted from each builder's own record: everything it read for the first time, plus everything it wrote, repairs included. Earlier figures here came from the builders' reports and were too low.

| | New tokens per object | Re-read per object |
|---|---|---|
| Second batch, one builder each | 373,000 | 6.0 million |
| Drums, mostly grouped | 308,000 | 6.3 million |

A builder re-reads its whole session at every step. That is much cheaper per token, but there is a lot of it, and a longer session has more to re-read. So grouping saved 17% of the new tokens and nothing on re-reading. The objects differ too, so this is a rough comparison.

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
