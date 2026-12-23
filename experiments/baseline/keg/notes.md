# Keg: baseline notes

1,116 triangles down to **436**. "Under" is 400. One 1024 px texture, one material. Size 414 x 600 x 414 mm against
410 x 600 x 410 (the fewer corners are pushed out so the average width stays the same).

The wall and ribs have 12 columns. The foot's ground edge and the open collar's rim keep 20.

## What was kept

| Ring, part or group | Triangles | What looks wrong without it |
|---|---|---|
| Foot, ground edge (20) to lower rib, with two corners for the dent | 38 | The foot is the line it stands on, and the dent is one of the things that must show |
| Lower rib, four rings | 72 | The rib is in the outline. With one crown ring it comes to a sharp point |
| Plain wall between the ribs | 24 | Holds the keg |
| Upper rib, four rings | 72 | As the lower one |
| Collar wall, upper rib to the rim (12 to 20) | 32 | Holds the collar |
| Lip: the thickness of the steel, 20 sides, with the crushed place | 40 | The mouth turns into paper and the crushed rim goes |
| Inside of the collar (20 to 12) | 32 | No way to look in, and the hand holes would show nothing behind them |
| Dish, a 12-sided cone to a point under the valve | 12 | Open top |
| Underside | 18 | A hole when knocked over |
| Valve boss (10 sides), collar (9), neck (7), broken stub (7), pin (4) | 96 | The broken valve: each step of it reads from above |

The valve pieces have no bottoms, and the neck no top: those ends sit inside their neighbours.

## Moved into the texture, or dropped

- The rings at 82, 90, 100 mm on the foot and 495, 505, 575 mm on the collar: steps of 4 to 5 mm, already marked by
  painted rust lines. The rim stands 1.5 mm further out so the straight collar stays within 2 px of the old step.
- The dish's three middle rings.
- The foot's flat ground lip (16 mm wide) is painted round the underside, in a spare corner of the texture.
- The hand holes were already cut in the painting and still are.

No normal map. Smooth shading is read from the detailed shell. The ends of the two long plain stretches that lost their
rings are shaded nearly upright, or a highlight smears over the whole collar.

## The "under" version

10 columns (400 triangles): the ribs and the foot turn into visible flats with kinks in the outline.

14 columns (472) against 12 could not be told apart at full size, so 12 is the baseline. If the reviewer finds the ribs
angular, 14 is the fix.

## Rules that were unclear or missing

- Cutting rings changes shading as well as outline: the normals at the ends of the longer stretch need setting, not just
  copying from the same ring. Worth a line under smooth shading.
- With a two-sided material, a re-made flat face wound the wrong way is lit from the wrong side, and only the below view
  shows it. Worth adding to the checks.
