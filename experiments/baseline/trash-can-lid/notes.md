# Trash can lid: baseline notes

695 triangles down to **174**. "Under" is 160. One 1024 px texture, one new 512 px normal map, one material, two parts
(`lid`, `handle`; the detailed model is seven unnamed meshes). Size 516 x 200 x 502 mm against 516 x 203 x 498.
Nothing comes off.

## What was kept

| Ring, part or group | Triangles | What looks wrong without it |
|---|---|---|
| Rolled edge, upper face, from the wall out to the widest line, 16 sides | 32 | The rusty edge has no width seen from above |
| Rolled edge, outer face, leaning back in under it | 32 | From behind and from the side the edge ends in a knife point instead of a blunt roll |
| Wall, one band | 32 | The dish has no depth |
| Cone, wall to a ring of 10 corners just outside the outer pressed ring | 26 | See the next row |
| Cone, those 10 corners to 5 just outside the inner pressed ring | 15 | Without the 10 corners the belly underneath is up to 6 px too flat from low down |
| Flat middle, 5 corners | 3 | A hole |
| Strap: outer face and both edges, 5 pieces | 30 | With two faces in a low ridge (10 fewer) the strap loses its light edge and fades into the lid from below |
| Two foot plates, one face each | 4 | A must-show from low down |

One of the ten corners sits in the bottom of the dent, so the dent is still a real one.

## Moved into the texture, or dropped

- The two pressed rings, the dent's round shape and the dish's curve: a 512 px normal map, made in code from the detailed
  model's own dome. The dome is built once for this and never drawn. It works on both sides of the sheet, raised on one and
  sunk on the other.
- The three rivets, the plates' thickness and the flat end of the strap: painted on the plates, in two free corners of
  the texture.
- The roll's other three rings. Its two faces lean back toward the wall, and the 4 mm still open under it doesn't show.
- The roll's roundness: a soft light line along its widest line, and the wall behind it a little darker, so the near edge
  stands out against the far wall from low behind. A thin rusty line along the top of the wall stands in for the inner side
  of the roll. All are drawn with the lid's own 16 corners: drawn as circles they sagged along every side.
- The strap's inner face: the back of the outer face does it.

**Fault fixed:** the handle hung 8 mm clear of the ground. Its crown is now about 7 mm lower and stands on it. That is the
largest difference the outline numbers report.

## The "under" version

14 sides round the edge (160 triangles). Seen face on, the edge turns into straight pieces with corners you can count.

Also tried: 18 sides (14 more; could not be told from 16 at full size) and a roll of one leaning face (32 fewer; it ends
in a point from behind).

## For the reviewer

From low down on the side, the detailed model's pressed rings make two small steps in the outline underneath. Here they
are only shading, so that line is smooth.

## Rules that were unclear or missing

- Where a flat middle or a fold runs under a painted ring, the ring looks bent. Put the corners just outside the ring, so
  the whole ring lies on one flat face or one cone.
- A line painted along a polar strip has to be a polygon with the mesh's own corners. A circle sags between them.
- A rolled edge made of two faces: put the widest line about a quarter of the way down and lean the lower face back in. An
  upright outer face ends in a square step, and one that leans out shows its bright back from the side.
- A flat strip can leave its inner face out: 6 triangles a piece, not 8, and it keeps its lit edges.
- When a surface is flattened, parts fixed to it from behind can come through to the other side. The tool doesn't say so:
  a foot plate showed inside the dish until it was moved out 1 mm.
