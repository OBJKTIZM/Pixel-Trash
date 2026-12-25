# Alloy rim: notes

914 triangles before, 463 after (51%). One 1024 px map, one material.

| Part | Triangles | Why |
|---|---|---|
| Barrel, outside | 180 | Flanges 20 sides, waist 15. Six rings instead of ten |
| Barrel, inside | 110 | The lower waist ring keeps 20 sides: it draws the edge of the gaps |
| Spokes | 124 | Five: top, two leaning sides, underside, in three lengths. The cracked one is really split; 4 triangles close the break |
| Hub face | 13 | One flat plate, holes cut out in the texture |
| Hub wall | 20 | Only between the spokes |
| Bore wall | 16 | 8 sides, behind the round cut-out |

**Moved into the texture:** the bead seat steps, the bevel inside the front lip, the outlines of the bore and lug holes (alpha cut-off 0.5).

**Still different:** each spoke side is one leaning face, not a bevel and a wall, so spokes are thinner from below, and some edges sit up to 4 pixels off from above. The waist meets the flares a little more sharply.
