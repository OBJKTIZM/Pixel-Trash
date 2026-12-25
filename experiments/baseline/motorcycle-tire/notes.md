# Motorcycle tire baseline: notes

**768 → 480 triangles** (62.5%, above the brief's 40 to 55%). One mesh, same textures, same size. No "under" version.

| Part | Triangles |
|---|---|
| Worn flat of the crown | 48 |
| Crown, four bands (both halves) | 192 |
| Sidewalls, lip to resting ring, four bands | 192 |
| Wall of the hole | 48 |

Each half went from 8 rings to 5, all at 24 sides. Normals come from the detailed shape. The resting and shoulder rings were moved to hold the outline.

**Into the texture:** nothing new. The painting code is unchanged.

**Still different:** the section's outline is slightly more angular at the ends, seen from the side (outline off 3 px at worst).

**Tried and put back:** 12 sides on either sidewall ring (436 and 456). Each draws part of the hole's edge, which turned into a polygon. Dropping the lower sidewall ring (432) was not tried: it would leave the underside a flat cone, about 4 px off.
