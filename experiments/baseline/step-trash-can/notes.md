# Step trash can: baseline notes

738 triangles down to **260**. "Under" is 244. One 1024 px texture, two materials (steel and the two-sided cut-out
liner), four parts (`body`, `pedal`, `liner`, `lid`), as the detailed model. Size 333 x 672 x 391 mm against
334 x 672 x 391.

The open rim and the lid's edge have 14 sides, the wall below the rim 10 and the foot 12, each pair joined by one band.
The floor inside has 6 sides and the lid's pressed ring 8. One column runs down the middle of the dent, with a column
22 degrees to each side of it. The dent's column and the outboard one have their own corner half-way up.

The steel material is now two-sided, for the catch. It is still the one material for the can, pedal and lid.

## For the reviewer

- **The catch** is a thin plate, 22 mm each side of the middle, bent down at its right end to the lid, seen from both
  sides. Two faces of the detailed one are inside out; this keeps the look they give from the front without copying the
  fault. It is still the "farthest off" in the outline numbers, seen from behind.
- "Under" (12 sides on the rim and lid) shows only mildly, on the lid more than on the rim.

## What was kept

| Ring, part or group | Triangles | What looks wrong without it |
|---|---|---|
| Foot: bottom edge, top of the ring, the groove above | 46 | Without the middle ring the foot flares like a skirt |
| Wall, groove to the rim in one band, with a corner for the dent | 26 | No dent |
| A second corner for the dent, on the outboard column | 2 | The dent leaves the outline: the wall looks straight down the side |
| Rim: crest and inner lip, 14 sides | 28 | The open top is what is looked at first; 12 sides reads angular |
| Inside wall, lip to floor, with one corner for the dent | 22 | Needed to look in; without the corner the wall comes through the dent |
| Floor, one flat 6-sided face | 4 | Open bottom inside |
| Underside, one flat 12-sided face | 10 | A hole when knocked over |
| Hinge: a flat block, top, back and two sides | 8 | The lid hangs free of the can |
| Lid rim, 14 sides | 28 | The lid's edge, seen face on and edge-on |
| Lid dome to the pressed ring (14 to 8 sides) | 22 | The dome turns into a flat cone |
| Lid's middle, a fan of 8 | 8 | The top comes to a flat stop, seen edge-on |
| Lid underside, one flat face | 12 | Seen from the front, the main thing on show |
| Catch: a bent strip, top and end | 4 | A "must show" part; a solid block reads three times as heavy |
| Pedal plate and bracket, the detailed model's own | 16 | The plate must be closed when knocked over |
| Liner, four columns and three bands | 24 | The torn piece loses its long drip and its bent top edge |

## Moved into the texture, or dropped

- The rim's bead (3.5 mm proud): its dark line and worn edge were already painted.
- The wall's rings at 60 and 340 mm, and three of the inside wall's.
- One of the foot's chamfers, and the fans on the floor, underside and lid underside.
- The hinge barrel's six sides, and the lid's hinge tab, which was buried in the lid.
- The liner's outer fold row. The fold stands 5 mm further out to make up for it, and the liner's picture is moved up or
  down so the tear stays where it was.

No normal map. The painting is the detailed model's own. Smooth shading is read from the detailed model's shape.

## The "under" version

12 sides on the open rim and the lid's edge (244 triangles): the two ovals that are looked at first get visible corners.
It is a small step.

Also tried: 12 sides everywhere (the rim and lid read angular, and the dent was a sharp fold that swallowed the start
of the label); a foot without its middle ring (a flared skirt); a three-column liner (straighter top edge); a 12-sided
pressed ring (could not be told apart); a corner on the inboard dent column too (2 more, no change to be seen); the catch
as a solid block (6 more, too heavy), or with its lip bent down at the front instead of the end (a solid-looking tab).

## Tricks

- A rim with more sides than the wall below it, joined by one band (14 over 10), rounds the part that is looked at and
  costs less than 14 everywhere.
- A dent needs narrow faces beside it as well as a corner in it. Moving the two neighbouring columns closer is free.
- A column standing close beside a dent needs its own corner in it, or its straight edge takes the dent out of the
  outline. Only the outboard one did here.
- Two columns placed at the lid's back edge, either side of the hinge, keep the lid meeting the hinge at any side count.

## Rules that were unclear or missing

- A picture region that only wraps inside part of the sheet needs a warning: when a ring with its own side count is
  joined, a corner can run past a whole turn and pick up the neighbouring picture as a pale sliver.
- Turning on texture repeat for the outer wall made a cut-out neighbour pick up a line from the far edge of the sheet.
  Keep cut-out pictures a few pixels in from the sheet's edges.
- "Under" doesn't say what to do when the next step shows only mildly.
- A dent has to be judged where it makes the outline, from in front and from behind, not only face on.
