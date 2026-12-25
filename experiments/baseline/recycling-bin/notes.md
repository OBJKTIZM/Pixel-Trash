# Recycling bin baseline

660 triangles to 198 ("under" 174). Same 1024 px texture and the same paint. No normal map.

The detailed rings are still worked out in code. The baseline takes its corners, texture places and shading from them,
so nothing had to be repainted.

## What is left

| Part | Triangles | What looks wrong without it |
|---|---|---|
| Underside, 12 corners | 10 | The tub would be open from below |
| Bevel round the foot, 12 sides | 24 | The bottom corners turn square and the dark bottom edge goes |
| Under the lip | 28 | The lip would not stand off the wall, and its dark line goes |
| Lip, outer face | 28 | The rim loses its thick upright edge, which is the outline from almost every side |
| Lip, top | 28 | The pale rim seen from above goes |
| Outer wall: split corner | 6 | The split would run to the foot, or close |
| Outer wall: front and corners | 14 | (the wall itself; 3 points to a corner) |
| Outer wall: two hand grips | 12 | No recess in the ends, only paint |
| Outer wall: bowed back | 6 | The wall under the dented rim would stick out or fold |
| Inner wall: split corner | 6 | As outside |
| Inner wall: front and corners | 11 | (the wall itself; 2 points to a corner at the bottom, 3 at the top) |
| Inner wall: two hand grips | 12 | The outer grips would come through the inner wall |
| Inner wall: bowed back | 6 | The outer dent would come through |
| Floor | 7 | No bottom to look into |

The back long side has two extra points on each rim ring for the dent. A third point low on the wall, inside and out,
carries the bow.

The lip is one ring shorter than the detailed model's. Its two outer corners stand between the old rings, so the rim
keeps its width.

The rim's roll into the tub has no ring of its own. The top band slopes down to the inner edge, 10 mm below the old
crest, and that edge takes the picture place and shading of the old roll's foot, so the band goes from pale and lit to
dark and turned away. The wall's top corners are shaded as wall and the underside of the lip as underside (two copies of
one point, no extra triangles).

The foot ring above the bevel is tucked in 2.5 mm, so the straight wall lies where the old one did.

## Moved into the texture

Nothing new was painted. These rings were dropped, and their painted bands stay where they were by height: the wall
rings at 140, 240 and 300 mm, the roll's ring at the top of the rim, and the inner rings at 300, 200 and 100 mm. The ribs,
arrows, words, sticker and scratches were already paint.

## "Under"

Drops the bevel round the foot (24 triangles): the wall runs straight down to the floor. The bottom corners turn sharp
and the dark bottom edge goes. It shows most face on and from the ends, and only slightly in the three-quarter view, so
this is the closest call in the model.

## Things to look at

- The end walls' inner edge is straight. The detailed model's bulges in about 15 mm at the grips, which shows from above
  as a pale smudge at each end.
- The grips' side walls slant more gently than the detailed ones.
- Outline: the worst point is the lower tip of the split's outer flap, about 13 px on a sliver 1 px wide.

## Rules

- "Take the shading from the detailed shape" worked best by taking every corner from the detailed model itself:
  position, texture place and normal together. Worth saying for models built as lofted rings.
- For dents, the rules say turn the sides so a column of corners runs down the deepest line. On a flat wall it is
  cheaper still: one free point in the middle of the face. Worth adding.
