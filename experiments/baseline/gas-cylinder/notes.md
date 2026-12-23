# Gas cylinder: baseline notes

1,400 triangles down to **374**. "Under" is 310. One 1024 px texture, one material, one part (`cylinder`).
Size 231 x 1399 x 231 mm against 230 x 1400 x 230. Outline off by 3.5 px on an average view, 4.2 at worst.

12 sides on the body, neck and cap, 16 on the edge the bottle stands on, 8 on the cap's flat top. The radius is
about 0.6% bigger to keep the average width. Corners sit on the detailed surface, dents, crush and lean included.

## What was kept

| Ring, part or group | Triangles | What looks wrong without it |
|---|---|---|
| Underside, one flat 16-sided face | 14 | A hole when knocked over |
| Foot ring: bottom edge (16) to its top lip (12) | 28 | The foot goes. With 12 on the bottom edge it shows corners where it meets the ground |
| Ledge under the wall, and the curve up into the wall | 48 | The foot ring stops standing in from the body |
| Wall, one long face per side | 24 | Holds the bottle |
| Nine more corners in three columns, at 0.30, 0.50 and 0.70 m | 18 | The low dent leaves the outline |
| Round shoulder: rings at 1.03, 1.12, 1.18, 1.22 and the neck root | 96 | The shoulder turns into a cone, and the shoulder dent goes |
| Neck collar: its bottom and top edges, the cap's lower edge | 72 | The collar stops bulging |
| Cap: side, rounded edge, flat top | 74 | The cap turns into a plain drum and loses its crush and lean |

## Moved into the texture, or dropped

- The five wall rings from 0.30 to 0.90 m: the wall is straight. Only the dent's corners remain.
- The cap's thread ribs (six rings): faint light and dark lines, painted.
- The narrow groove above the neck collar (one ring, 24 triangles): a thin dark line where its shadow was. It moves
  the outline by a few pixels at one spot, not visible at full size; the colour change parts collar from cap.
- The middle ring of the cap's side: it moved the crush by under 3 px.
- The domed base inside the foot ring: a flat face, its picture taken from the rusty patch low at the back.
- The centre corner on the cap's top: a flat face, its picture laid straight down on it.

No normal map. The painting is the detailed model's own code plus the rib and groove lines. Shading is read from the detailed
model's smooth normals, except on the cap's rounded top, which is shaded as a plain dome.

## The "under" version

10 sides all round, the standing edge too (310). The bottom edge turns into a row of straight cuts with plain
corners, seen at full size in the near picture, and the bottle's width changes as you walk round (225 mm one way).

Also looked at: 14 sides looked no different from 12 at full size, so 12 is the baseline.

## Rules that were unclear or missing

- "Give the rim more sides than the body below" also pays off on the edge a bottle stands on: 8 triangles did what
  two more sides all round would have cost 60 for.
- A flat face with no centre corner samples whatever rows of the picture it lands on. Painted lines there (here the
  ribs) show as a slot across the top. The rules could say: give a new flat face a patch with nothing drawn on it.
