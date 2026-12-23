# Car tire baseline: notes

**864 → 512 triangles.** One step too far: 432. Same textures as the detailed model, same size, 4 meshes, nothing added.

| | Triangles | Outline: average farthest off | Worst view | Area that differs |
|---|---|---|---|---|
| Baseline | 512 | 2.6 px | 3 px (up 8) | 0.95% |
| Under | 432 | 3.57 px | 4.8 px (up 30) | 1.48% |

Neither version has a hidden triangle or a spare one on a flat face.

## What is kept

The outside has 24 sides, as the detailed model has. Four rings a half replace its five.

| Group | Triangles | What looks wrong without it |
|---|---|---|
| Bead faces (toe to heel), both | 96 | The crisp lip round the hole turns into a soft, wide chamfer. Off by 8 px from above. |
| Sidewalls, heel to the ring on the ground, both | 96 | This ring is the bulge. The sidewall turns flat and cone-shaped. |
| Sidewalls, ground ring to shoulder ring, both | 96 | The same, with a pinch at the far rim. |
| Sidewalls, shoulder ring to tread edge, both | 96 | No soft shoulder. |
| Tread band | 48 | It is the tire's widest part. |
| Inner liner: top toe (24 sides) to the upper far ring (8) | 32 | No hollow under the top sidewall. |
| Inner liner: the wall behind the tread, 8 sides | 16 | No back wall to the hollow. |
| Inner liner: lower far ring (8) to the bottom toe (24) | 32 | No floor to the hollow. |

The inner liner went from 336 to 80. Its far rings are never in the outline, so they take 8 sides, stitched to the 24 at the toes. Those stay at 24 so the beads and the liner meet with no gap. Normals on every ring come from the round shape.

## What moved into the texture

Nothing new. The tread and lettering were already in the normal map, and the painting code is the detailed model's, unchanged for this variant. The rings that went (the bulge's extra ring on each side, and four liner rings) are carried by smooth normals.

## The "under" version

Only the sides change, from 24 to 20 (the radius grows by 0.4 mm to keep the average width). It shows most face on, as for a standing or rolling tire, or from straight above: the ring and the hole read more as a polygon. **In the near pictures, with the tire lying, it is slight:** a longer flat at the left and right ends. This is the closest call here. If the judge sees nothing, 432 becomes the baseline. 16 sides is plainly a polygon.

## Also tried, and put back

| Cut | Triangles | What showed |
|---|---|---|
| Liner far rings at 6 sides | 504 | A notch in the hole's edge in the near picture, and a straight edge inside a standing tire. |
| One liner ring at mid height, in place of two | 504 (at 12 sides) | A light patch at the bottom of the hole. |
| Ground ring at 12 sides, the rest at 24 | 480 | The hole turns into a polygon in the near picture. |
| Three rings a half at 28 sides (fewer rings, rounder) | 480 | Rounder face on, but the sidewall is flat and pinched at the far rim. 6.7 px off. |
| Three rings a half at 24 sides | 432 | The same, and less round. |
| No bead faces, the lip painted | 432 | The lip goes soft. |

The liner at 8 sides, against 10 or 12, shows only as a slightly kinked shading line inside, seen from below.

## Rules: what was wrong, unclear or missing

1. **Rings can have different side counts.** Rule 4 treats a round shape as one count. Giving the never-outlined rings fewer sides saved more here than anything else.
2. **A ring that looks interior can still make an outline.** At a slant, the near sidewall's bulge hides part of the hole, so the ground ring draws the hole's edge. Look before cutting sides there.
3. **The near pictures miss the face-on view.** Both show the tire lying. A rolling tire is seen face on and standing, where side count and the hollow show most. I checked those with a script of my own. Objects that stand or roll should get such a view.
4. **Sides should be a multiple of 4,** to be as wide from the side as from the front. Rule 4 gives the aim but not the number.
