# Wood barrel: baseline notes

1,090 triangles down to **420**. "Under" is 376. One 1024 px texture as before, plus a 512 px normal map. One material.
Size 597 x 900 x 607 mm against 597 x 900 x 608. Nothing comes off.

The barrel has 17 corners round instead of 20. They aren't even: they sit on stave edges round the three low places
(staves 2, 11 and 17 to 19) and are 22 to 24 degrees apart elsewhere. The painting runs by angle and by height, so the
20 painted staves don't depend on the corners.

## What was kept

| Ring, part or group | Triangles | What looks wrong without it |
|---|---|---|
| Foot ring and its wall (0 to 160 mm), corners lifted by the staves' own 0 to 6 mm | 34 | The barrel runs straight to the ground |
| Walls 160 to 340 and 340 to 530 mm | 68 | With one ring at the belly, the waist shows a corner and the painted joints bend there |
| Walls 530 to 700 mm and 700 mm to the top | 68 | Holds the upper curve; the top corners carry the ragged rim and the bites |
| Rim: the thickness of the staves | 34 | The open top turns paper thin on the near side |
| Inside wall, one band, bottom head to the top | 34 | Nothing behind the rim, the broken stave or the gap in the head |
| Top head, one flat disc in two pieces, the second plank cut out | 13 | No sunk head, or no hole in it |
| Bottom head, one flat disc | 15 | A hole when knocked over |
| Three hoops, one slanted band each | 102 | The hoops are must-shows, and they make the outline |
| Loose hoop, one upright band, 16 sides | 32 | A must-show |
| Loose hoop's top edge, 12 mm, on the 10 sides standing clear | 20 | Seen edge-on at the left and right, the hoop turns into a hairline |

## Moved into the texture, or dropped

- The 20 separate staves are one shell. Their joints were already painted; the three shrunk ones (4, 12, 18) got wider
  dark joints. Their flat faces are now the normal map.
- Stave tops at different heights are corners moved up or down. A bitten stave ends flat on its own two corners, apart
  from its neighbours', so the bite has upright sides at no extra cost. No cut-outs. The bites are staves 2, 11 (14 mm)
  and 17 to 19.
- The broken staves' pale wood is painted along the broken edge.
- The head's four planks are one disc with the second plank left out, so the gap is a real hole onto the dark inside.
  Paint alone stayed slate grey: a flat disc facing up catches the sky however black it is. The short plank's gaps are
  painted. The plank sides and the 6 mm sag are gone.
- Each tight hoop's two edge faces are gone. The band leans out from 2 mm at the top to 9.5 mm at the bottom, so it still has
  a top face from above, and a light line is painted along that edge. With an even 5.5 mm standoff, the background showed
  between hoop and stave from above.
- The dent is now the corners either side of stave 1, pushed in 10 mm at the belly.

## Fault fixed

The loose hoop's picture ran off the edge of the texture and smeared into plain streaks round a third of the ring. It now
shows rust all round.

## The "under" version

15 corners (376 triangles). Only the two even runs get coarser (to 29 and 30 degrees). From above, the open rim shows
corners, most at the back. It is faint from the side; the view from above is where it shows.

Also tried: four bands up the wall instead of five. It showed more: a corner at the waist, with the joints bending.

## Rules that were unclear or missing

- A thin band standing off a surface (a hoop) has no rule. Dropping its edge faces is safe only if the band closes up to
  the surface on the side it is looked down on; leaning it does that for free.
- "Parts can be painted" doesn't say what to do about flat facets lost when separate planks become one round shell. A
  very simple normal map did it here.
- A thin loose ring needs its thickness where it stands clear of everything, and nowhere else. One lip on those sides
  did it for 20 triangles.
