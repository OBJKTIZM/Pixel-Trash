# Plastic drum: baseline notes

1,032 triangles down to **484**. "Under" is 468. One 1024 px texture, one material instead of seven, three parts
(`drum`, `bung with plug`, `open bung`; the detailed model's parts have no names). Size 577 x 901 x 573 mm against
578 x 901 x 578: the missing 5 mm is the polygon turning, not a smaller drum.

The wall has 13 columns instead of 20, one of them on the deepest point of the dent, with the radius 0.6% bigger. The
bottom edge, the rim and the dish keep the detailed model's own 20, so the crushed rim is the detailed one corner for
corner.

## What was kept

| Ring, part or group | Triangles | What looks wrong without it |
|---|---|---|
| Bottom edge and the chime above it, 20 sides | 40 | With 13 the drum stands on visible flat cuts |
| Join from the 20-sided chime to the 13-sided wall, up to the lower rib | 33 | Holds the drum |
| Lower rolling rib, four rings | 78 | The rib is the shape. Three rings lose its flat crown |
| Wall between the ribs, with three extra corners on the dent | 32 | Without the three the dent is a shallow, narrow nick |
| Upper rolling rib, four rings | 78 | As the lower one |
| Join from the wall to the 20-sided rim | 33 | Holds the drum |
| Rim: up and over the top edge | 40 | The rim loses its thickness and its crushed line |
| Rim: inner face down to the dish | 40 | The dish would float inside the wall |
| Dish, a shallow 20-sided fan | 20 | Open top. The centre point lets the old round picture stay as it was |
| Underside, one flat 20-sided face | 18 | A hole when knocked over |
| Plugged bung: nine-sided collar and its top, eight-sided plug and its top | 47 | With seven sides the bungs read as hexagons from above |
| Open bung: nine-sided collar and its top | 25 | As above |

## Moved into the texture, or dropped

- The four dead leaves (16 triangles): painted into the dish through the very triangles that show it, so their shapes
  are exact.
- The black hole and the grit in it (20 triangles): painted on the open bung's top.
- The bar on the plug (12 triangles, 3 px proud): painted as a light line with a darker one under it.
- The buried bottoms of the collars and plug.
- Rings at 100, 780, 860 mm and on the inner rim: under 2 px off a straight line. The ring at 450 mm is only the three
  dent corners.
- The 16 mm hollow under the drum, and the underside's centre point.
- The bung and leaf materials. Their colours are small patches in the strip of texture that the old underside picture
  left free, which also holds the new flat underside's grime.

No normal map. The painting is the detailed model's own. Smooth shading is read from the detailed shell's normals.

## The "under" version

12 columns (468 triangles): the two ribs turn into visible flats in the near view.

Also tried: 14 columns (500, no visible gain over 13); the bottom edge at the wall's count (28 fewer, clear flat cuts at
the lower corners); seven-sided bungs (12 fewer, hexagons from above).

## Rules that were unclear or missing

- "Give the rim more sides than the body" is just as true of the edge the thing stands on. It shows from the usual high
  view as much as an open rim does.
- "No centre points" should allow one where a round picture already runs to the centre: two triangles against
  repainting the whole face.
- Flat litter lying on a face (leaves, grit) isn't in the list of parts that can go. It is the cheapest cut here.
