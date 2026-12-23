# Office chair baseline (second build): notes

The task chair, lowered. No other variant, state or damage.

| | Detailed | Baseline | Under |
|---|---|---|---|
| Triangles | 1,324 | 463 | 443 |
| Size, mm | 688 x 991 x 676 | 688 x 993 x 677 | 688 x 993 x 677 |
| Never seen / spare flat | 169 / 200 | 6 / 0 | 6 / 0 |
| Outline area differing / by over 2 px | | 0.8% / 0.04% | 1.3% / 0.23% |
| Farthest off, average | | 4.96 px | 5.4 px |
| Worst three views, px | | 7.2, 7.1, 6.7 | 7.2, 7.1, 6.7 |

The worst views are the arms' square foot corners and the lever's thin back edge, both under the seat.

## Kept

| What | Triangles | What looks wrong without it |
|---|---|---|
| Seat, cushion and shell in one: walls | 24 | No seat |
| Seat: one bevel round the top | 16 | A hard box edge, and no soft shading |
| Seat: flat top and underside | 12 | No top, or see up into it. 16 of the seat's 52 are for a second piece on each upright corner: with one, the corners read as cut off |
| Back, the same shape | 52 | As the seat. Its corners stand against the background, so one piece shows even more |
| 5 legs: top, sides and underside, in two runs | 80 | One run: the tips no longer level out over the casters |
| 5 legs: tip ends | 10 | See into the leg |
| 5 casters, a 7-sided block: round | 70 | No casters. 6 sides look like a nut |
| 5 casters: two sides each | 50 | See into them |
| Hub, 9 sides | 18 | 7 sides look lopsided from the front, 8 look like a box |
| Hub: top and bottom | 14 | Holes, from above and from low down |
| Column cover, 7 sides, no ends | 14 | 5 sides leave a flat foot and pale edges; 6 change width by 4 px as you go round |
| Mechanism, a box with no top | 10 | Nothing holds the seat |
| Tilt knob, 6 sides and its underside | 16 | 5 sides read as a pentagon from low down |
| Lift lever: top, underside, front, end | 7 | No lever |
| Spine: back and underside, with one cut at the bend | 6 | Without the cut (4 of the 18) the bend is a sharp corner behind the seat |
| Spine: front | 2 | See through it between seat and back |
| Spine: edges and top end | 10 | It thins to nothing from the side |
| 2 arm bars: outside, inside, edges | 24 | No posts. With 3 sides instead of 4, the dark front edge goes and they look thinner |
| 2 arm bars: top of the foot | 4 | Never seen while the arm is on. A hole in it once it comes off |
| 2 arm pads, a box each | 24 | No pads |

## Moved into the texture

- The shell's rim and the cushion's darker side: bands on one wall.
- The hood over the wheels: a line across the caster's side, the wheel below it with its hub cap, and a dark line between the two wheels on the round.
- Left out, nothing drawn: the column (inside its cover) and the caster stems (each caster now meets its leg).

The welt is the detailed model's own print, on the bevel. No normal map. The texture is still one 1024 px sheet.

## Under

The legs' undersides run straight from hub to tip, with no bend (20 triangles). The leg gets thinner toward the caster, by up to about 7 px, and the tip looks like a blunt wedge. The casters stand 4 mm taller to meet it. It showed less than 6-sided casters (20) or one-piece cushion corners (16 each).

## Changed on purpose

- Each caster's flat top sits on its leg. In the detailed model it hangs on a sliver of stem.
- The arms' and spine's feet thin to nothing under the shell, where it can't be told, so they need no end.
- The lever is a wedge: its underside rises 8 mm to the back edge.
- Part names: `caster 1` to `5` replace the wheels and hood; `seat cushion` and `back cushion` include their shells; `arm left` and `arm right` include the pad.

## Trades tried

- Casters: 6 to 7 sides, all of it spent on the lower half, since the leg hides the top. Added 20.
- Column cover from 8 to 7 sides and hub from 10 to 9. Gave back 6, with no change seen.

## For rules.md

1. **Use an odd number of sides on a round post.** A 7-sided one changes width by 2.5% as you go round, an 8-sided one by 8%, a 6-sided one by 15%. This matters more than turning the corners (rule 4).
2. **Say how to cut a rounded edge with one flat face.** Start and end it 0.7 of the radius from the corner: it stays within about 2 px of the round, inside and out. Starting where the round starts cuts 8 px off.
3. **Say what the normals do on that face:** straight out at the wall's end, straight up at the top's end. The whole turn then happens on the bevel and the flat faces stay flat.
4. **Spend sides where they show.** A round part needn't have even corners: the caster has two on its hidden top and three below.
5. **Rule 5, 3 sides on thin tubes, is for round tubes.** A flat bar needs 4, or its edge stops catching the light.
6. **Parts that come off** need their hidden joint faces closed, against "remove hidden faces". Say which wins. I closed them.
7. **Bands in the texture need a border at both ends too.** Mine left a pale line up one corner until the bands ran past the edge.
8. "Keep the part names" clashes with "can be one shape". Say what the joined part is called.
