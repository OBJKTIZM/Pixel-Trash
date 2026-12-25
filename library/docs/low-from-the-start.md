# Low from the start

For the model builder: how to build a new model with few triangles and still have it look detailed. Agreed as a guide on 2026-12-24, unless marked *(proposed)*. Where a spec, the [shared lists](shared-lists.md) or a [recipe page](recipes/spun-profile.md) says something different, that wins. How a model then steps up or down is in the [builder notes](builder-notes.md#triangle-steps).

The counts come from 97 low models the owner accepted. How they were made and tested is in [experiments/baseline/](../../experiments/baseline/README.md).

## The idea

Build the fewest triangles that still look detailed from where the object is [judged](shared-lists.md#size-classes). A count is a guide, never a budget to fill. Every triangle does one of these jobs:

1. **It makes the outline.** Without it, the shape against the background changes.
2. **It holds a sharp fold** you can see from the judging distance.
3. **It stops something looking wrong:** a gap, a floating part, a stretched picture.

Everything else is painted: grooves, ribs, seams, rivets, buttons, small dents, label edges. Give them a soft light edge and a dark one.

## Before building

1. List the parts, each with its triangles and its reason.
2. For each part ask: can it go, be painted on its neighbor, be cut out of a flat face, or join the part it touches? A must-have or a named part never goes.
3. Take a count from the table. If the list comes out well over it, look at the biggest part first.

| Shape | Most take | Lowest to highest | Where the triangles go |
|---|---|---|---|
| Folded box | 12 to 20 | pizza box 12, milk carton 20 | The panels, nothing else |
| Crate, pallet, tray | 115 to 190 | bottle crate 115, wood pallet 280 | Top edges, corner posts |
| Box-shaped, like a fridge, bin or couch | 200 to 390 | refrigerator 154, couch 461 | Rims, one bevel on the edges you see |
| Thin sheet or strap | 150 to 270 | cardboard sheet 154, strapping 268 | Edges and folds |
| Flat round, like a lid or hubcap | 170 to 270 | trash can lid 174, septic tank lid 456 | The outer edge |
| Bottle, jar, food can | 250 to 280 | food can 171, jam jar 322 | Shoulder, rim, lid |
| Drum, bucket, round bin, tank | 370 to 510 | ash can 250, heating oil tank 916 | Rim and foot |
| Tire, rim, wheel | 340 to 480 | tire chain 260, tractor tire 704 | Sides, not rings |
| Soft thing | 150 to 280 | sandbag 86, teddy bear 481 | Where the shape turns |
| Wire, tube frame, basket | 300 to 470 | shopping cart 194, bicycle 826 | Tubes that make the outline |
| Machine with many parts | 460 to 550 | handheld vacuum 360, pressure washer 645 | Small fittings: check them last |

"Most" is the middle half of each group, or the whole group where it has four objects or fewer. Only medium objects were tested from this table, and it has no tiny ones. The frames in it use tubes of 3 sides; the library's thin tubes take 6, so a frame here comes out higher.

**These come on top of a row** *(proposed)*: a loose strap (60 to 85 each), an inside you can look into, and taps, valves and pipes. If the small fittings pass a third of the whole, cut them first.

## While building

- **Round things:** drop rings before sides.
- **Flat faces:** no center points and no extra corners. A straight edge needs none, even beside a curved one.
- **Holes, grilles, mesh:** cut them out in the texture. Keep a real edge where the thickness or the outline shows. A shallow hole can just be painted dark. Thin wires need about 4 pixels each in the texture, with their color carried on between them *(proposed)*.
- **Rounded edges:** one bevel, with the shading of the round shape.
- **Soft things:** corners where the shape turns, not even rings, except on quilting, where the rows sit on the stitched lines *(proposed)*. Small folds go in a normal map.
- **Dents:** put points round the dent's edge, or the long faces beside it hide it from the side. *(proposed)*
- **Loose parts:** whatever comes off leaves a finished object behind.

## Mistakes that kept coming back

- Cutting too far on an outline: an open rim, a curled tip, a handle's end, a turned wheel.
- Stopping too soon on small parts: a valve or a tap can cost more than the body.
- Parts that don't quite touch, or poke through each other: inner walls behind dents, lids, labels, handles.
- Print that is mirrored, stretched, or bent where it crosses a big triangle.
- A real hole with no floor: from above, the ground shows through it.
- Faces turned inside out, and glass or film that shows something it shouldn't.

So look at it from the front, the side, above, below and behind, at the judging distance, with every loose part on and off.
