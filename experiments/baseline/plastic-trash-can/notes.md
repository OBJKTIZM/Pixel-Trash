# Plastic trash can: baseline notes

720 triangles down to **358**. "Under" is 326. One 1024 px texture, one material, one part (`plastic trash can`), as
the detailed model. Size 584 x 690 x 558 mm against 584 x 690 x 560.

The wall has 12 columns instead of 20: two on each channel's ridge (36 and 54 degrees either side), one down the
front dent and one under each handle. They fall on the detailed model's own columns, so the channels and the step in
to the foot keep their outline. The lip has 17 columns, 18 degrees apart round the sag and 23 elsewhere. The foot has
16.

## What was kept

| Ring, part or group | Triangles | What looks wrong without it |
|---|---|---|
| Underside, one flat 16-sided face | 14 | A hole when knocked over |
| Foot: ground edge and its top, 16 sides | 32 | The line the can stands on; the foot loses its band |
| Step in from the foot (16 to 12) | 28 | The step is in the outline |
| Lower wall, where the channels grow | 24 | Without the ring at 170 mm the channels fade out low down |
| Wall up to the lip, with two corners down the dent | 28 | The dent. With one corner it is too shallow in profile |
| One corner beside the dent, high on the right | 2 | A sharp notch in the outline under the lip, seen from the right |
| Underside of the lip (12 to 17) | 29 | The lip floats off the wall or loses its overhang |
| Lip: face, rounded top edge, top, 17 sides | 102 | The thick pale lip and its sag |
| Inside wall, lip to floor in one band, one corner on the dent | 31 | Needed to look in. Without the corner it comes through the dent |
| Floor, one flat 12-sided face | 10 | Open bottom inside |
| Whole handle: two bars and two posts, no face against the can | 28 | The square loop you see through |
| Broken handle: the same, broken off, with its raw ends | 30 | The second thing that says broken |

## Moved into the texture, or dropped

- Wall rings at 480, 620 and 632 mm: only the dent's two corners stay.
- The inside wall's ring at 655 mm and the ring at 400 mm (now one corner on the dent).
- The band of zero width where the floor met the wall (40 triangles that drew nothing).
- The handles' buried ends, and the 6 mm step of the posts behind the bars.
- The groove where the wall meets the lip: a soft dark line in the painting, strongest behind.
- Centre points of the floor and underside.

No normal map. The painting is the detailed model's own, plus that one line. Smooth shading is read from the detailed
shell.

## Faults not copied

- The detailed model's handle boxes reach through the can, so pale slivers show inside, clearest from above by the
  broken handle. Gone here.
- Its inside wall comes about 10 mm through the outer wall at the dent. The inside wall stays inside here.

## For the reviewer

- The handles' posts are flush with the bars, where they stood 6 mm back (about 4 px). It would cost 14 triangles.
- The detailed groove also bites about 8 px out of the outline at one end of the lip, seen from behind. Paint can't.
- The lip is a little rounder on the sag side than on the other, by design.
- The pale under-lip nick at the channels (8 px at worst) is not there: it would take another ring.

## The "under" version

Lip and foot on 14 (326 triangles): the sag loses its dip and the back of the lip becomes one straight line.

Also tried: lip and foot on 20 (38 more, no visible gain over 17); an even 16 on the lip (10 fewer, the dip goes soft).

Also tried for the handles: a box each with the hole cut out of its face (36 fewer). It did not read as a loop: the
inside of the box filled the opening with pale faces, and the broken one looked like a solid L.

## Rules that were unclear or missing

- A dent's extra corners are not enough: the diagonals on both sides of it must run the same way. One wrong diagonal
  put the outline 14 px off.
- "Open rim" side counts can be uneven: finer round a sag, coarser elsewhere.
- A thin wall inside another, round a dent, needs checking with rays from the middle. The tool doesn't catch it.
- A cut-out face only works for a flat thing. On a loop with depth, what you see through the hole is the loop's own
  inside faces, so they have to be where the real ones are.
