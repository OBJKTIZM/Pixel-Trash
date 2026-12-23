# Refrigerator: baseline notes

916 triangles detailed, **154** baseline, 150 "under". Same 2048 px texture and layout, same 2 materials, same size (756 x 1673 x 797 mm).

| Outline against the detailed model (24 views, 3 m) | Area differs | By more than 2 px | Farthest, average | Worst |
|---|---|---|---|---|
| Baseline | 0.25% | 0.03% | 3.48 px | 5.2 px |
| Under | 0.26% | 0.03% | 3.48 px | 5.2 px |

The worst view looks to be the grille, now painted 10 mm further back, at its foot against the floor.

## What was kept

| Part or group | Triangles | What looks wrong without it |
|---|---|---|
| Cabinet: front face | 2 | Nothing closes the cabinet; the seams and grille have no surface |
| Cabinet: two sides and back | 6 | No box |
| Cabinet: bevels on the two back upright edges | 4 | Hard back corners, no highlight down them |
| Cabinet: top face | 2 | Open top |
| Cabinet: bevel round the top | 10 | A hard-edged box; the soft lit edge above the freezer door goes |
| Cabinet: bottom | 4 | Open when knocked over |
| Each door: four side walls (with the gasket) | 8 + 8 | No dark seam; see-through gaps |
| Each door: four corner pieces of the side wall | 8 + 8 | Square door corners: the notch at the seam and the soft corners go |
| Each door: bevel on the front edge | 12 + 12 | No lit edge or dark gap line; the door reads as a flat card |
| Each door: front face | 2 + 2 | No door |
| Each handle: front and two ends | 6 + 6 | No bar |
| Each handle: back of the bar and inner faces of the standoffs | 6 + 6 | Open when seen from the side |
| Each handle: side outline (bar and both standoffs) | 12 + 12 | No sides; with sloped standoffs (8 per side) they read as spikes |
| Hinge covers: two boxes without their hidden faces | 8 + 8 | The grey caps at the hinge corners go |
| Condenser coil: one cut-out face, 15 mm off the back | 2 | No coil, and the depth falls 15 mm short |

## Moved into the texture, or gone

- **Toe grille:** slots and rails painted on the cabinet's front (was its own see-through face).
- **Door gaskets:** the back 10 mm of each door's side wall, which now runs back to the cabinet.
- **Gone:** the doors' back faces, the cabinet's two front upright bevels (the doors stand in front of them; nothing showed at full size), the hidden faces of handles and hinge covers, and all the rings of the 15 mm rounds but one bevel.
- **Shading:** the detailed model's flat faces lean about 6 degrees at their edges, which gives their soft gradient. The same normals are used.

## The "under" version

It drops the two side walls that face each other across the 4 mm seam (the freezer door's bottom, the main door's top; 4 triangles), with the dark paint behind widened to cover for them. What shows: a see-through slot at one end of the seam, a few pixels high.

Also tried and judged too far: square door corners (130, sharp corners and no notch at the seam) and sloped standoffs (146, they read as spikes).

## Faults fixed

- The top hinge cover had an open slot behind it over the cabinet's rounded edge. It now reaches back to the flat of the top.

## Rules that were wrong, unclear or missing

- **Rounded slabs** asks for two pieces round each corner. At a 7 px radius one was enough.
- **Open shapes can leak light into shadows** and the rules don't mention it. With the cabinet's front bevels in, the doors' missing backs let a thin bright line into the floor shadow. Check the shadow after deleting hidden faces.
- **"Never seen" is not "safe to delete".** The tool flags the seam walls (about 0.6% shows), yet removing them leaves a visible hole.
- **A bevel between two faces** can take its texture places from two patches and draw a dark line from the gap between them. Keep all its corners in one patch, and spill the paint a few pixels past each patch.
- **"Take normals from the detailed shape"** matters on big flat faces too, not only round ones: without it the whole fridge looked flatter.
- **The tool has no face-on or other-light picture.** I turned the model for a while to check, then turned it back.
