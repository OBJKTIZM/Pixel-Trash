# Wastebasket: baseline notes

764 triangles down to **290**. "Under" is 266. One 1024 px texture, two materials (the bin and the two-sided cut-out
liner), two parts (`body`, `liner`), as the detailed model. Size 307 x 339 x 309 mm against 305 x 344 x 307.

The open rim and the liner have 14 sides, the wall below the rim 10 and the foot 12, each pair joined by one band. The
floor inside has 6 sides. One column runs down the middle of the dent, and the wall's column nearest the crack is moved
onto it. The liner's torn hems and holes are cut out in its picture: the detailed liner is painted as before, then
redrawn onto the new faces.

## For the reviewer

- The liner's fold over the rim is one flat step. Its edges share normals that lean round the roll, so it reads soft. It
  is a little thinner than the detailed roll from behind, and the bin is 5 mm lower at its highest point.
- The moulded band has two rings, so it steps out at the side and goes straight on up to the lip. A third ring, where the
  detailed one draws back in, could not be told apart (20 more).
- "Under" (12 sides on the rim and liner) shows only mildly.
- The detailed model's rim pokes through its liner in thin dark slivers. That is not copied.
- With the liner off, the bin is whole, with its thick lip and inside (208 triangles). The compare tool doesn't show
  this; it was checked once by leaving the liner out.

## What was kept

| Ring, part or group | Triangles | What looks wrong without it |
|---|---|---|
| Foot: bottom edge, widest ring, the neck above | 46 | Without the middle ring the foot has a squared, blocky bottom |
| Wall, neck to the moulded band | 20 | The bin itself |
| Three corners half-way up the dent | 6 | No waist, seen from behind |
| The moulded band's step | 20 | The wide band is paint only, with no break in the outline |
| Wall, band to the lip (10 sides to 14) | 24 | The bin itself |
| Under the thick lip, and in over its top, 14 sides | 56 | With the liner off, the thick lip becomes a thin flared edge |
| Inside wall, lip to floor, with one corner for the dent | 22 | Needed to look in |
| Floor, one flat 6-sided face | 4 | Open bottom inside |
| Underside, one flat 12-sided face | 10 | A hole when knocked over |
| Liner: the hang inside | 28 | No pale lining inside, no torn points |
| Liner: the fold over the rim | 28 | The film would pass through the rim |
| Liner: the flap outside (one face left out where it is torn away) | 26 | No hem, no long hanging corner |

## Moved into the texture, or dropped

- The wall's other rings, and the band's upper ring.
- The liner's ragged hems (16 corners each), its middle row inside and the middle of its rolled fold.
- One of the foot's chamfers, and the fans on the floor and underside.

No normal map. The bin's painting is the detailed model's own. The liner's picture has a little less pixel density down
the inside than before and a little more on the flap, in the same space. Smooth shading is read from the detailed shape,
except on the liner's fold.

## The "under" version

12 sides on the open rim and the liner (266 triangles): the oval that is looked at first gets visible corners. It is a
small step.

Also tried: 12 sides everywhere (the rim reads angular and the fold's edge hard); no rings for the moulded band (40
fewer, the step goes); one ring for it (a bend with no step); the foot with one band (a squared bottom); the lip without
its step (can't be seen with the liner on, but the bare bin loses its thick rim); one dent corner (4 fewer, the waist
nearly goes).

## Tricks

- A rim with more sides than the wall below it, joined by one band (14 over 10), rounds the part that is looked at and
  costs less than 14 everywhere.
- A flat step standing in for a roll reads soft when both its edges get normals that lean part of the way round it.
- A raised band needs only the two rings that make its step.

## Rules that were unclear or missing

- Parts that come off are never seen off. Some cuts only show on the bare object, so the compare tool should draw it
  without them too.
- A painted cut-out needs part alpha in its edge pixels. A plain on/off mask shows steps at the judging distance.
- A thin dented wall can have its inside poke through its outside, or through a liner, after any change of side counts.
  Nothing in the pictures flags it, so it is worth a check by rays from the axis.
- When a ring goes, a painted line that it held level can slide with a damaged ring above. The picture row then has to
  follow the height after damage.
- "Under" doesn't say what to do when the next step shows only mildly.
