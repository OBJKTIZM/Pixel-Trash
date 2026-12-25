# Hubcap take 2: baseline

210 triangles, from 684 (31%). One mesh, the same 1024 px map with cut-out vents, no normal map. `make("under")` returns null.

| Part of the shell | Triangles |
|---|---|
| Dome flat top, 10 corners | 8 |
| Dome shoulder and wall, 10 sides | 40 |
| Dish with the vents, 10 corners inside, 20 outside | 30 |
| Raised ring, 20 sides | 40 |
| Rim top, 20 sides | 40 |
| Rim roll to the ground, 20 sides | 40 |
| Six clips, one flat tab each | 12 |

Into the texture only: the rim's nearly straight middle rings, the curl under the lip, and the ribs in the dish (each still rises to its outer end).

Changed on purpose: the lip is lifted 6 to 9 mm at three corners by the bend, to keep the detailed rim's hump.

Still different:
- The ribs look flatter.
- The dome's top is a little flatter.
- Through the far vents, the underside of the rim is less striped.
- The clips are bent flat.
- Height is 79 mm against 81.

Outline: worst 5 px, 0.07% of the area more than 2 px off. Triangles never seen: none.
