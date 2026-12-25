# Low from the start

**The experiment's own page, kept as the record.** On 2026-12-24 the owner had it added to the library as a builder's guide, [library/docs/low-from-the-start.md](../../library/docs/low-from-the-start.md). That copy is the one to use and edit; it follows the library's own rules on tubes and sides. The short version of [rules.md](rules.md), for building a new model low instead of cutting a detailed one down. The numbers come from the 97 baselines the owner accepted.

## The idea

Build the fewest triangles that still look detailed from where the object is judged: 0.6 m for a small one, 2 m for a medium one, 3 m for a large one. A count is a guide, never a budget to fill. Every triangle does one of these jobs:

1. **It makes the outline.** Without it, the shape against the background changes.
2. **It holds a sharp fold** you can see from the judging distance.
3. **It stops something looking wrong:** a gap, a floating part, a stretched picture.

Everything else is painted: grooves, ribs, seams, rivets, buttons, small dents, label edges. Give them a soft light edge and a dark one.

## Before building

1. List the parts, each with its triangles and its reason.
2. For each part ask: can it go, be painted on its neighbor, be cut out of a flat face, or join the part it touches?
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

"Most" is the middle half of each group, or the whole group where it has four objects or fewer. Two objects fit no row: the plastic fork (92) and the drink pack (894), which is 15 bottles at up to 58 each.

**These come on top of a row:** a loose strap (60 to 85 each), an inside you can look into (about a third of the desktop tower), and taps, valves and pipes. If the small fittings pass a third of the whole, cut them first.

## While building

- **Round things:** 12 to 16 sides on rims, lids and a round foot, 18 to 24 on an open tire. The body between may take 8 to 10 where a rim or lid hides the change; otherwise it keeps the rim's sides. Drop rings before sides.
- **Flat faces:** no center points and no extra corners. A straight edge needs none, even beside a curved one.
- **Tubes and wire:** 3 sides up to about 8 mm thick on a small object and 27 mm on a medium one. Thicker pipes take up to 6, flat bars 4. A long bend costs most: a half circle on the outline took 10 pieces.
- **Holes, grilles, mesh:** cut them out in the texture. Keep a real edge where the thickness or the outline shows. Thin wires need about 4 pixels each in the texture, with their color carried on between them. A shallow hole can just be painted dark.
- **Rounded edges:** one bevel, with the shading of the round shape.
- **Soft things:** free corners where the shape turns, not even rings. The exception is quilting, where the rows sit on the stitched lines. Folds go in a normal map.
- **Dents:** put points round the dent's edge, or the long faces beside it hide it from the side.
- **Loose parts:** whatever comes off leaves a finished object behind.

## Mistakes that kept coming back

- Cutting too far on an outline: an open rim, a curled tip, a handle's end, a turned wheel. The most common one early on.
- Stopping too soon on small parts: a valve or a tap can cost more than the body.
- Parts that don't quite touch, or poke through each other: inner walls behind dents, lids, labels, handles.
- Print that is mirrored, stretched, or bent where it crosses a big triangle.
- A real hole with no floor: from above, the ground shows through it.
- Faces turned inside out, and glass or film that shows something it shouldn't.

So look at it from the front, the side, above, below and behind, at the judging distance, with every loose part on and off.

## Where this differs from the library today

As it stood before the owner's decision on 2026-12-24: medium now starts at 200 and keeps its top of 1,500, since existing specs like the office chair (up to 1,472) need it. The rest is unchanged.

| | Library then | What the baselines show |
|---|---|---|
| Medium triangles | 300 to 1,500 | 8 of 10 took 190 to 550. The most was 902 |
| Large triangles | 500 to 3,000 | 154 to 916, from only seven objects |
| Small triangles | 100 to 300, glass up to 525 | 88 to 322, glass 250 to 322 |
| Thin tubes | 6 sides | 3 sides |
| Sides on a round body | One number from bottom to top | More at the rim and foot, fewer between |
| Camera for judging | 60 degree view | 40 degrees, so objects looked 1.6 times bigger. In the library's view these counts have room to spare |

## How it was tested

On 2026-12-24 four new objects were built from this page alone, with no count in their briefs. All four landed inside their row, and the owner accepted them as detailed enough: desktop tower 268, sleeping bag 262, birdcage 456, water heater 615. Two had a small see-through gap, fixed afterwards. What their builders found missing has been added above, and those additions are not tested. More in the [README](README.md#the-page-test).

**What isn't known yet:** only medium objects were tested. Tiny objects weren't tried at all, nor were the library's sliders and damage shapes.
