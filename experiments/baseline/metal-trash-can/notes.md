# Metal trash can: baseline notes

728 triangles down to **510**. "Under" is 478. One 1024 px texture, one material, three parts (`can`, `right handle`,
`bent left handle`; the detailed model is one mesh called `can`, and the brief asked for plain names, so it draws 3
times until export merges them). Size 662 x 649 x 516 mm against 663 x 650 x 521.

The shell has 14 sides instead of 16. The columns aren't quite even: 42, 67.5 and 90 degrees sit on the dent and the
right handle, and the other eleven are about 26 degrees apart. The radius is 0.8% bigger to keep the average width.

## What was kept

| Ring, part or group | Triangles | What looks wrong without it |
|---|---|---|
| Foot ring: bottom edge, one middle ring, the groove above it | 56 | With two rings the waist goes and the sides run straight to the ground |
| Wall, groove to first band | 28 | Holds the drum |
| Three raised bands, three rings each | 168 | The bands are the shape. A two-ring band turns the drum into stepped cones |
| Wall between the bands | 56 | Holds the drum |
| Wall, top band to rim | 28 | Holds the drum |
| Rolled rim: under the roll, crest, inner lip | 56 | The rim stops standing out, or the opening loses its thickness |
| Inside wall, lip to floor in one band | 28 | Needed to look into the can |
| Three inside corners at the dent, and the diagonals bent to meet them | 6 | The inside wall comes out through the dent as a dark patch |
| Floor, one flat 14-sided face | 12 | Open bottom. With 7 corners its edge showed as a heptagon from above |
| Underside, one flat 14-sided face | 12 | A hole when knocked over |
| Two wire handles, three-sided, five pieces each | 60 | Each bend is many pixels deep, so no point of either loop can go |

## Moved into the texture, or dropped

- The four lug plates (8 triangles): printed on the wall where they stood, rivets and all, with a light top edge and a
  dark lower one.
- The fourth rim ring: the roll is now three rings.
- The inside wall's extra rings (0.6 m and 0.31 m all round): gone. Only the three dent corners stay.
- One of the two foot-ring face rings.
- The 18 mm hollow in the underside, and the fans' centre corners on floor and underside.
- The handles' fourth side. Bends are cut on the slant so the wire keeps its width.

No normal map was needed. The painting is the detailed model's own, plus the lug plates. Smooth shading is read from
the detailed shell's normals, not from the new faces.

## The "under" version

13 sides (478 triangles). From above and behind, the open rim shows distinct kinks, mostly on the back and left where
the columns are 30 degrees apart. Its outline is off by up to 9 px against 7.7 px for the baseline. It is a small
difference: a judge could reasonably take 13.

Also tried: 12 sides (more plainly polygonal) and a two-ring foot (14 sides, 28 fewer; the pressed waist disappears).

## Rules that were unclear or missing

- A thinner inside wall on a dented can came out through the outer one. The tool doesn't flag it: "never seen" stayed
  at 0. The rules could say: after cutting the inside of a dented shell, look at the dent for the inner wall.
- Removing an inside ring left as little as 3 mm between the walls near the top, and handle ends sunk 4 mm into the
  wall then showed inside. Fitted parts need checking from inside as well as outside.
- "Make the radius a little bigger" is easy to under-do when columns are uneven; the size printed by the tool is the
  check.
- "Under" doesn't say what to do when two candidates differ in kind (fewer sides, or one ring less) and it is a
  judgement which shows least.
