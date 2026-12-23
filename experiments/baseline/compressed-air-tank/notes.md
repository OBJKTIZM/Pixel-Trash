# Compressed air tank: baseline notes

1,308 triangles down to **425**. "Under" is 393. One 1024 px texture, one material, eight named parts.
Size 626 x 299 x 232 mm against 629 x 299 x 230. Outline off by 3.1 px on an average view, 3.8 at worst.

12 sides round the tank. Its radius is a little bigger (under 1%) to keep the average width. Corners sit on the
detailed surface, dent included.

## What was kept

| Ring, part or group | Triangles | What looks wrong without it |
|---|---|---|
| Both domed ends: pole, two rings, the peak of the weld, its foot | 168 | The ends turn into cones or flat caps, and the raised weld goes |
| Wall, one long face per side | 24 | Holds the tank |
| Dent: three extra corners in one column, one in the front column | 8 | The dent leaves the outline, or spreads along the whole wall |
| Handle: one bent three-sided tube, six pieces | 36 | The arch and its lean toward the valve end go |
| Two saddles under the handle, no bottoms | 20 | The handle stands on nothing |
| Two feet, flared blocks, no tops | 20 | The tank stands on nothing |
| Stub (three-sided, mostly inside the nut and tee) and hex nut at the neck | 22 | The valve floats off the end |
| Tee block, four-sided, capped | 12 | The cross piece loses its thick middle |
| Pipe to the gauge and hand-wheel stem, three-sided | 12 | Gauge and wheel float |
| Hand wheel, eight sides, its top face only | 22 | The wheel goes |
| Gauge: one ten-sided drum with a back | 36 | The gauge goes, or shows corners on its face |
| Hose nipple and clamp | 26 | The hose starts from nothing |
| Cut hose, three-sided, two bends, closed end | 19 | The hose goes, or ends open |

## Moved into the texture, or dropped

- The gauge's raised rim, lens and face, each its own disc in the detailed model: painted on the drum's flat front.
- The nine rings along the straight wall: only the dent's corners remain.
- One row of each dome and one side of each weld bead.
- Six of the eighteen sides.
- Faces no one can see (ends of the fittings buried in each other, tops of the feet).
- The hand wheel's underside: the material is two-sided, so the top face shows from below as well.

No normal map. The painting is the detailed model's own code; the only new drawing is the gauge face and its rim
ring in one patch. Shading is read from the detailed model's smooth normals.

## The "under" version

10 sides round the tank (393). Seen end on and from behind, the domes turn into a polygon with plain corners, and
the outline is off by up to 6.7 px against 3.8.

Also looked at: 14 sides (32 more) was no visibly better than 12 at full size. In the valve, going from six sides to
four on the tee and to three on the stub, and dropping the wheel's underside, did not show (88 to 68 triangles).

## Fixed on the way

- A three-sided hose seen from above ended in a sharp point. It is turned so that a flat side faces outward.
- With one corner fewer beside the dent, the hollow ran on past the left foot.
- With 12 sides the dent needs corners in one column only; the next column lies past its edge.

## Rules that were unclear or missing

- "Three sides for thin tubes" needs a word about open ends: which way the triangle is turned decides whether the
  end looks cut off or sharpened.
- A two-sided material hides a face wound the wrong way: it shows as dark shading, not as a hole.
- A dent needs corners just outside it too. Without one on each side the hollow spreads to the next ring.
