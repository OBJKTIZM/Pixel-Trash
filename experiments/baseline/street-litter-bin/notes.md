# Street litter bin: baseline notes

730 triangles down to **402**. "Under" is 367. One 1024 px texture and four materials, as before. Seven parts (`drum`,
`drum-inner`, `floor`, `plate`, `hood`, `posts`, `liner`). Size 644 x 905 x 662 mm against 645 x 904 x 662. Nothing
comes off.

The drum's rim and foot have 12 columns instead of 16, and the wall between them, inside and out, has 10. The plate and
the hood's lip have 14.

## What was kept

| Ring, part or group | Triangles | What looks wrong without it |
|---|---|---|
| Drum: rolled rim and foot, 12 columns, and the two ledges that join them to the wall | 92 | Rim and foot stand 12 mm proud, about 9 px of outline |
| Drum: wall in one band, 10 columns, plus one corner in the dent | 22 | Holds the holes; no dent without the corner |
| Inner wall, 7 mm inside the outer one | 22 | See below |
| Floor, one flat 10-sided face | 8 | You look through the lower holes at the ground |
| Plate: top ring, edge, underside | 66 | The bent plate is part of the outline, and its edge is 10 px thick |
| Three bolt ears: top and outer edge, and an underside for the torn one | 14 | A must-show |
| Hood: lip band, 14 sides | 28 | The hood's edge turns sharp |
| Hood: dome, rings of 14, 12, 10, 7 and 5, with a flat 5-sided top | 80 | With one ring fewer (18 triangles) the outline has one clear corner on each side, just above the shoulder, wherever that ring is put. With a point on 8 corners the top showed as a tent from behind |
| Hood: underside, one flat face | 12 | You see into the hood from the side |
| Three straight posts and the bent one, 4-sided | 40 | With 3 sides the posts go flat and lose their lit edge |
| Liner: rows of 3, 3, 4 and 7 corners | 18 | Its lower edge hangs in folds up to 60 mm deep. With 5 of the 7 corners its side was 25 px off |

## The drum as one two-sided wall

Tried with 12 columns, 26 triangles fewer, and not kept. The holes lost the dark crescent that gives the steel its thickness. The far
wall and the inside of the slot showed in the outside's lighter paint, so the holes stopped reading as holes.

## Moved into the texture, or dropped

- The wall's rings at 0.25 and 0.40 m, inside and out.
- One of the hood's rings, and the shallow cone of its underside.
- The liner's fourth row and most of its columns above the foot. Its shading is still the detailed film's.
- The undersides of the two ears that lie flat. Seen from below they show the back of their top face.
- The crown of the hood has its own round picture, 164 px, in a free part of the same texture: the old strip wrapped into
  a disc. The strip pinches to a point at the crown, and on a flat top it broke into zigzags.

No normal map.

## The "under" version

9 columns on the rim and foot and 8 on the wall (367 triangles). From behind, the open rim and the foot turn into straight
pieces with corners you can count.

The step before, 12 columns all the way down, cost 14 more and couldn't be told from this baseline at full size.

Also tried: 16 sides on the plate and hood (16 more; could not be told from 14 at full size).

## The dent, and the largest outline difference

The outline numbers' worst view, 12.8 px from above on the back right (turn 140, up 60), is the drum's wall just under the
hood, above the dent. One straight face runs from the ledge to the bottom of the dent, where the detailed wall stays out down
to about 0.40 m. The wall's columns now stand closer together beside the dent (31 degrees, against 42 elsewhere), which
keeps the dent its right size seen edge-on, for free. A corner at 0.40 m as well (2 more) couldn't be seen, so it was left out.

## For the reviewer

Seen from below, the drum's foot comes a little way through the underside on the bent side, as it does in the detailed
model. Cutting the foot to fit hid it, but it flattened the bottom outline from the side, so it was left.

## Rules that were unclear or missing

- A cut-out wall needs its second skin when the holes are big enough to look into. Here they are 40 mm, about 30 px.
- A picture that pinches to a point only works on a fan of thin triangles. A flat top needs its own picture from above.
- A dent needs narrow faces beside it as well as a corner in it. With wide ones it spreads and looks too big.
- The rim and foot of a drum can have more columns than the wall between them, at no cost in the ledges that join them.
- A hanging edge needs its corners along the free edge only. Rows can have different counts, as rings can.
