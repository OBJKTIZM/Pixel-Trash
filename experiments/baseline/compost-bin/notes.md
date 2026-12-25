# Compost bin: baseline notes

658 triangles down to **348**. "Under" is 310. One 1024 px texture, one material, the detailed model's two parts:
`body` (302) and `lid` (46), the hatch, on the same hinge line. Size 785 x 905 x 1026 mm, the same as the detailed
model.

The wall has 15 columns instead of 18: one on each of the six ribs, the hatch's two edges and the middle, the split,
the dent, and one more wherever a wider gap let the inside come through. The rim has 15, three of them at the split
exactly as before. The foot has 16, with a corner under every rib.

## What was kept

| Ring, part or group | Triangles | What looks wrong without it |
|---|---|---|
| Foot: ground edge, bead, step in, 16 sides | 64 | The widest line, and the uneven foot |
| Step from the foot to the top of the opening (16 to 15) | 27 | Holds the wall; the opening's sides |
| Upper wall, opening to rim, with three corners for the dent and the split | 36 | The dent, and the bulge under the split |
| Underside of the lip | 28 | The lip loses its overhang |
| Lip: face and top, 15 sides | 60 | The thick wavy rim and the V |
| Inside, rim to the opening's height, two corners on the dent | 34 | Needed to look in |
| Inside, down to the soil | 26 | As above |
| Cut edge round the opening | 12 | The wall turns into paper |
| Soil, a flat fan | 15 | Nothing to see inside |
| Lid: both faces and four edges | 20 | The bent door with its thickness |
| Handle: a box without its hidden back | 10 | The handle |
| Two hinge barrels, three-sided | 16 | The hinge it hangs from |

## Moved into the texture, or dropped

- Wall rings at 170, 480 and 660 mm: only the corners on the dent and under the split stay.
- The inside rings at 872, 540, 170 and 56 mm. The sill now slopes from the outer wall straight down to the soil.
- The handle's back face, and two sides of each barrel.

No normal map. The painting is the detailed model's own. Smooth shading is read from the detailed shell, hard up each
rib as before. Nothing closes the bottom: the soil is one face that shows from above only, as before.

## Moved a little

- The inside wall stands 3 to 4.5% further in, so it can't come through the outer wall's wider flats. The rim's top
  face is about 7 mm wider for it.
- The top of the outer wall stands 4 to 5 mm further out.
- At the bottom of the split the wall meets the lip itself, 5 mm down, which drops a sliver no one could see.

## For the reviewer

- The soil is a fan with a centre point (2 triangles "spare" in the tool's count), because its picture is round.
- Outline is at its worst 14 px off, looking down from behind through the gap by the lid.
- Look at the dent from the side and back: it is three corners.

## The "under" version

Foot and rim on 12 sides (310): flat facets at the foot and a polygon rim; the outline is up to 19 px off.

## Rules that were unclear or missing

- A thin wall inside another, with the two built on different column counts, comes through in wedges. Check with rays
  from the middle, not by eye: the tool doesn't catch it.
- Put corners of a lower ring under the ribs of the ring above, or each rib edge bends off at the bottom.
- After an extra corner for a dent, check the diagonals next to it: the wrong one bridges the dent.
