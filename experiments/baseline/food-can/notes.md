# Food can: baseline notes

| Version | Triangles | Outline: area that differs | Over 2 px | Farthest, average | Worst views |
|---|---|---|---|---|---|
| Detailed | 288 | | | | |
| **Baseline** | **183** | 2.67% | 0.58% | 6.6 px | 9.5, 8.5, 8.1 px |
| One step too far | 143 | 2.89% | 0.80% | 6.72 px | 9.5, 8.5, 8.1 px |

One mesh, `food-can`, one material. The baseline has the same 512 px texture, painted by the same code, and no normal map. The worst views are all the lid seen nearly edge-on. Nothing is hidden or spare.

## What was kept (10 sides)

| Part | Triangles | What looks wrong without it |
|---|---|---|
| Foot to bottom bead | 20 | The bottom rim stops reading as rolled and turns into a sharp flat flange |
| Bottom bead to lower rib | 20 | No lower rim standing out |
| Lower rib to label | 20 | No notch above the bottom rim: the rim and label run into one flare |
| Label | 20 | It is the body |
| Label to upper rib | 20 | No notch under the top rim |
| Upper rib to top bead | 20 | No top rim |
| Top bead to lip | 20 | No rim edge to see over |
| Inner wall | 20 | The food sits flush, so the can looks shut |
| Bottom, flat | 8 | A hole when the can lies on its side |
| Food, flat | 8 | No food |
| Lid, 8 corners, one cut into a hinge edge | 7 | Fewer corners change its shape |

## What changed
- **Sides 14 → 10.** The radius grows 1.2% and the corners are turned 9 degrees, so the width stays within about 1 mm.
- **Top rim: two rings → one.** The seam line was already painted.
- **Domed bottom → flat.** Its rings were already painted.
- **Fans with a centre point → flat faces** of n - 2 triangles.
- **Lid dome (8 triangles) → one side corner lifted 3.5 mm.** A flat lid disappears when seen edge-on (130 px off in one view). The lifted corner costs no triangle.
- **Floating lid fixed.** Its lowest corner is now a 10 mm edge lying on the rim's inner edge. The angle is unchanged.

## The ribs: kept in the mesh
Tested three ways at the judging distance. Painted, with or without a normal map, the label looks the same, and the grooves still show as dark lines. But the notch between each rim and the label goes (2 to 3 mm, about 6 px), and each rim becomes a smooth flare. It is a close call at full scale and clear when enlarged. If 40 triangles matter more than the notch, take `make("under")`.

## The "under" version
Both ribs painted and in an 8 x 512 normal map, with the label at a 36.4 mm radius: 143 triangles. What shows: no notches.

Other cuts tried, also too far:
- **8 sides** (115, ribs painted): the open top is plainly an octagon.
- **9 sides** (165): the top is angular and a fold runs through the front print.
- **No foot ring** (163): the bottom edge turns into a sharp flange.
- **Top rib only** (163): the two ends no longer match.

## Rules that were wrong, unclear or missing
- **Thin sheets** are not covered. Moving a corner out of plane kept the lid's thickness for no triangle. A rule could say: try moving a corner before adding one.
- **The farthest-off number** jumps for any thin part seen edge-on. Read it with the outline picture.
- **"Shows at the judging distance"** needs a method. At full scale the rib change was hard to call; cropping and enlarging the near picture settled it. Say whether enlarged differences count.
- **The 2 px ring rule** kept the ribs, although the near picture alone was nearly a tie.
- **Size with fewer sides** needs a rule: grow the radius to keep the average, then turn the corners to balance width and depth.
- **"The cheapest further cut"** is unclear: fewest triangles saved, or least visible damage? I took the least visible damage per triangle.
