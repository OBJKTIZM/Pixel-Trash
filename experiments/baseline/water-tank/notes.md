# Water tank: baseline notes

1,376 triangles down to **902**. "Under" is 810. One 1024 px texture, one material, five named parts.
Size 1087 x 946 x 1161 mm against 1084 x 950 x 1160. Outline off by 7.7 px on an average view, 9 at worst.

16 sides round the tank against 20, a little further out to keep the average width. Corners sit on the detailed
surface: slump, crush and wobble included. The tank is about 800 px wide at the judging distance, so it needs far
more sides than the two small tanks.

## What was kept

| Ring, part or group | Triangles | What looks wrong without it |
|---|---|---|
| Underside, one flat 16-sided face | 14 | A hole when knocked over |
| Foot: the standing edge, the round of the corner, up to the first rib | 64 | The tank meets the ground at a sharp square edge |
| Five ribs: valley, two hard edges each, valley | 480 | The ribs, which are the object |
| Ledge between the top rib and the dome | 32 | The step under the dome goes |
| Dome: four bands | 128 | The dome shows corners in profile |
| Dome up to the lid, with a last ring in the five slumped columns only | 37 | The dome meets no lid; without the extra ring the edge above the slump bulges |
| Lid: side and flat top, 11 corners with the bite | 31 | The lid goes, or turns smooth-edged |
| Outlet, six-sided: flange, pipe, jagged broken rim, a lid across the mouth | 52 | The snapped outlet goes |
| Overflow stub, six-sided: boss, step, pipe, jagged rim, recessed mouth | 64 | The snapped stub goes |

## Moved into the texture, or dropped

- The lid's narrow rounded top edge (two rings). The top is now one flat face with its picture laid on it.
- The dome's last ring everywhere the dome is not slumped.
- Four of the twenty sides. On the lid, every other corner, which the detailed model keeps in line anyway.
- The buried neck of the outlet (the flange now runs straight back into the tank) and the middle of the stub's
  straight pipe.
- Two of the eight sides of each pipe. The jagged rim takes six of its eight heights, the deep notch among them.
- The recess of the outlet's mouth: a lid on the inner edge of the rim, shaded and painted like the floor behind it.
- One lid corner that sat in line with its neighbours.

No normal map. The painting is the detailed model's own code, unchanged. Shading is read from the detailed
model's smooth normals.

## The "under" version

14 sides (810). The left edge of the tank seen from the front left turns into one straight line down all the ribs,
and the tank is 22 mm narrower that way. It shows at full size.

18 sides (94 more) was also built. At full size it is hard to tell from 16. 16 sides is the closest call: its flat
facets are a little longer than the detailed model's when the two are held side by side. A reviewer who sees that
should take 18.

The same lid on the overflow stub did show: that stub hangs loose over the slump, and from the front left the far
wall of its recess is seen through its open inner end. So it keeps the recess. Closing the mouth of either pipe with
one funnel from the outer rim to the floor showed too: the broken lip was gone.

## Fixed on the way

- Both broken ends had a thin open slit in the detailed model, where its first and last corner were jagged apart.
  They are closed.

## Rules that were unclear or missing

- A side count does not carry between sizes. What was right for a 230 mm bottle is far too few for a 1.1 m tank.
- "Never seen from any side" can also mean a face wound the wrong way. Here it was the underside.
- The buried end of a fitting may be needed: where the wall is dented away from it, it shows.
