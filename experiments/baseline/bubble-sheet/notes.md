# Bubble sheet: notes

230 triangles, from 1,344 (17%). One two-sided sheet, one material, one 1024 x 512 texture as before.

| Stretch | Triangles | Why |
|---|---|---|
| Bottom layer | 34 | waves of its two edges |
| First fold | 28 | round from the side, uneven across |
| Second layer | 40 | waves |
| Second fold | 27 | as the first |
| Third layer | 29 | waves |
| Third fold | 30 | round, and the tear starts here |
| Top layer | 42 | torn edge, curled end |

**Into the texture:** nothing new but a pale lip along the tear. Corners keep the detailed sheet's normals. A 512 x 128 normal map was tried: no visible difference at 2 m, so left out.

**Fixed, so it looks different:**
- The detailed top layer sinks up to 24 mm through the third, hiding its free end. It now lies clear, and its end curls up. The end stands up to 16 px off the old outline; the whole is 4 mm taller.
- Bubbles were squeezed along the tear. Now the tear cuts through them.
- The popped patch runs a little further, to show on the lifted layer. The stain shows whole.

**Without that fix** the same method gave 219 triangles, with the long edges within about 1 mm of the detailed ones.
