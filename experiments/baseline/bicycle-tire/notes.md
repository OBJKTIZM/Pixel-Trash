# Bicycle tire: baseline

336 triangles (detailed 760, 44%). Six looks: no hidden or spare triangles; outline 3.9% of area differs, worst 6 px.

| Part | Triangles |
|---|---|
| casing: lower inner wall | 62 |
| casing: lower shoulder | 44 |
| casing: tread face | 62 |
| casing: upper shoulder | 62 |
| casing: upper inner wall | 62 |
| liner | 44 |

The upper shoulder (40 corners) goes in and out for the knobs. Bead edges keep 40, as 20 and 30 showed facets round the hole. Walls have 20, plus two at the crease.

Into the texture: the scalloped edge. The detailed model gets it from shading, not paint, so dark blocks are painted in.

Still different or wrong:
- Fixed by the reviewer: a thin dotted line along the upper inner wall, where the liner's edge lay exactly on the wall (`LINER_DY` 15.5 to 13.5).
- Dark knob bumps along the near top edge are mostly missing.
- Scallops look flatter and more regular.
- The pale patch at the crease, seen from behind, is gone.
