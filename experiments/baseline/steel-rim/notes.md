# Steel rim: baseline

702 → 344 triangles (49%), 322 vertices, one mesh, 1024 map and normal map.

| Part | Triangles |
|---|---|
| Front flange: lip, step, bead seat (20 sides) | 114 |
| Back flange, the same | 114 |
| Barrel: flares and well (14 sides) | 84 |
| Disc: 10-sided hub 8, shallow cone 24 | 32 |

**Into the texture:** bore, lug holes and vent holes (cut out, `alphaTest`, edges painted), the hump, the lip's roll.

**Fault fixed:** the detailed barrel faces inwards, so its lighting is swapped. It now faces out, with the strip repainted towards the middle: ledges and lips duller, well a little lighter.

**Still different:**
- Because of that fix, the shaded side of the well is much darker than the detailed model's, the sunlit flange ledges lighter.
- The inner edges of the bead seats and the well are a touch more faceted.
- The holes are rounder and have a thin dark edge.

Outline at 2 m: 1.33% of its area differs, worst 3.4 px.
