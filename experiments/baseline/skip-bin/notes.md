# Skip bin: baseline notes

1,168 triangles detailed, **402** baseline, 357 "under". Same 2048 px texture, same size (3744 x 1231 x 1677 mm). New: a 1024 px normal map (2048 looked the same at full size), and a second material for the cut-out lug holes, which the ribs use too.

The outline tool can't measure this one: at 3 m the skip runs off its picture, so its farthest distance comes out as 1,000,000 px. These numbers come from the same check with a picture twice as wide and high, at the same scale.

| Outline (24 views, 3 m, wide picture) | Area differs | By more than 2 px | Farthest, average | Worst |
|---|---|---|---|---|
| Baseline | 0.94% | 0.63% | 22.1 px | 38 px |
| Under | 0.98% | 0.67% | 24.4 px | 42 px |

The worst view (turn 140, up 30) is the lug at the crushed corner, which now reaches the wall: a fault fixed on purpose. The rest is the long edges, a few pixels off between the corners that were kept.

## What was kept

| Part or group | Triangles | What looks wrong without it |
|---|---|---|
| Outer walls | 26 | No box. The corners sit where a dent bends the rim or foot, plus one in the middle of each long side, where the dents are deepest |
| Outer cut corners | 8 | Sharp corners at the rim and the foot |
| Underside | 7 | Open when knocked over |
| Inner walls and cut corners | 30 | You see through the box; with fewer corners the outer wall comes through |
| Floor inside | 3 | No floor |
| Rolled rim: lip leaning out | 30 | The wavy yellow edge loses its overhang |
| Rolled rim: lip leaning back in | 30 | With one leaning face and one top face, either the near rim shows a wide rusty strip and the far rim a yellow line, or the yellow vanishes from above the ends |
| Rolled rim: top | 30 | No thickness |
| Eight ribs on the long sides | 101 | They still read head on, but from along the side they go flat |
| Four ribs on the ends | 45 | Flat ends, seen from the end and above (that is "under") |
| Four lugs, 18 each | 72 | No lugs. The cut corners and the thickness both make the outline |
| Two rails under the floor, no top | 20 | The skip sits flat on the ground |

A rib is 10 triangles: a slope at the foot, a face, a slope at the top and two sides. It gets one more where the wall behind is dented in by over 14 mm, or light shows under it. Without the slope at the top it is 6, but the rib fades out below the rim where the detailed one has a shoulder.

## What moved into the texture

- All dents between the kept corners, and the ribs seen from inside: normal map, baked from the detailed shell.
- The lug holes: cut out of a copy of the lug's paint at twice the size.

## What "under" cuts

The four ribs on the ends become shading. From the end and from above, the ends go flat. The long sides are the same in both, so the near picture doesn't show it: look at the middle row of the around picture.

## Faults fixed

- The lug at the crushed corner floated clear of the end. Its root now runs in until it meets the dented wall. The other three do the same.

## Rules

What a large box needs that rules.md doesn't say:

- **Dents.** Between the edges they are free: bake them. Keep a corner only where a dent bends the rim, the foot or an upright corner by more than the eye forgives (here about 20 mm), and one in the middle of a wall if it is deeper than about 70 mm.
- **Upright corners bend too.** Check each one halfway up. Three of the four here were 42 to 69 mm off a straight line.
- **Ribs.** Lay them over the wall instead of cutting them into it. Sink their feet a little, and check them wherever the wall is dented behind.
- **Overlays and normal maps.** A rib that shares the wall's paint can't share its normal map: the two want different shading at the same place, and a pale line shows along the join. Give the rib no normal map and round its corners' normals.
- **A rolled rim** takes three faces: out, back in, and the top. Its colours change at the folds, and it is seen from outside, inside and above, so painting two colours on one face fits only one of those views.
- **Folds under a normal map.** Run the corners' normals smoothly over a fold that shares its picture on both sides, or a hairline shows along it.
- **Inside and outside.** Both skins need the same bends, or one comes through the other. The inside can drop the small cut corners.
- **Fittings.** Once the walls are flat, small parts are most of the count: ribs and lugs are 218 of 402. Look there last and hardest.
- **Pictures.** A box over about 2 m runs off the near picture, and "under" may only show at an end. The tools should add a picture of each end at the judging distance, and a wider outline picture.
