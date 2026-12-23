# Burn barrel: baseline notes

1,200 triangles down to **386**. "Under" is 354. One 1024 px texture, one material, one part (`burn barrel`). Size
586 x 880 x 586 mm against 584 x 880 x 585.

The mouth keeps all 24 of its columns, with their heights, notches and bent-in tabs. The wall has 12 columns, one on the
dent, and the rolled foot 20. The inside is one band from the mouth to the floor.

## For the reviewer: two faults not copied

The detailed model's inner wall comes out through its outer wall in two places. Both are fixed, so the baseline looks
different there:

- **At the dent** it shows as a large dark patch on the front left. The baseline shows a dented, painted wall.
- **At the bent tabs** it shows as dark panes with pale edges just under the rim (clearest from behind). The baseline
  shows the plain bent steel.

The detailed inner wall is also wound inside out, seen only because the material has two sides. It is wound inward
here, with its shading unchanged.

## What was kept

| Ring, part or group | Triangles | What looks wrong without it |
|---|---|---|
| Rolled foot: ground edge, bead, neck (20, 20 and 12 sides) | 72 | The foot is the widest line. On 12 it is visibly faceted |
| Wall, foot to lower hoop | 24 | Holds the drum |
| Lower hoop, three rings | 48 | The hoop stands proud of the outline |
| Wall between the hoops, with one corner for the dent | 26 | Without the corner there is no dent |
| Upper hoop, three rings | 48 | As the lower one |
| Wall, upper hoop to the mouth | 36 | Holds the drum |
| Outer faces of the bent tabs, from the bend at 780 mm | 8 | The tabs lean in from the hoop instead of being bent over |
| Cut edge: the thickness of the steel, 24 sides | 48 | The mouth turns into paper, and this is the line the eye follows |
| Inner faces of the bent tabs | 8 | As the outer ones, seen from inside |
| Inner wall, mouth to floor in one band | 36 | Needed to look in |
| Floor, a shallow 12-sided fan | 12 | Open bottom inside |
| Underside, a 20-sided fan | 20 | A hole when knocked over |

## Moved into the texture, or dropped

- The wall's rings at 140, 420, 550, 700 and 780 mm, and two of the foot's five. Only the dent's corner and the bends of
  the tabs stay.
- Each hoop's flat crown: one crown ring instead of two.
- The inner wall's rings at 780, 600, 400 and 200 mm. The floor is drawn in to 254 mm (and further under the dent) so
  the one band can't come through the wall.
- The detailed picture squeezes its whole lower half into the top few centimetres inside the mouth. With no ring at
  780 mm any more, the same squeeze is painted into the inner wall's own rows, so it looks as before. No new texture.
- Floor and underside keep a centre point, because their old round pictures run to it.

No normal map. The painting is the detailed model's own. Smooth shading is read from the detailed shell, with its
back seam joined.

## The "under" version

10 wall columns (354 triangles): the dent becomes a sharp kink in the side and the hoops turn into flats.

14 columns (418) and 12 could not be told apart, so 12 is the baseline. 11 looked like 12 but let the inner wall
through near the mouth.

## Rules that were unclear or missing

- "Fixed, not copied" is hard to apply when the fault is the most striking thing on the model. A brief could say which
  dark patches are meant.
- A thin wall inside another needs the same columns as the outer one, or must be drawn in by the outer chord's sag. A
  rule of thumb would help: inside radius under outer radius x cos(180 / sides).
- After cutting a two-walled shell, cast rays from the middle: the first face met must be an inner one. The tool does
  not catch a wall coming through a wall.
