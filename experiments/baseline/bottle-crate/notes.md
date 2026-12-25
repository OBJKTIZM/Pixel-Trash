# Bottle crate baseline

115 triangles (detailed 532). One material and one 1024 px atlas, as before.

| Part | Triangles |
|---|---|
| Walls and lip: foot band, ledge, wall, lip, rim top, inside, all four sides | 56 |
| Slot edges | 16 |
| Floor top and underside | 4 |
| Dividers: 7 two-sided faces and their 3 mm tops | 28 |
| Snapped divider | 11 |

**Moved into the texture:** the mid rib, the slot frames, the underside stiffeners. The hand slots are cut-outs (alpha test) in both skins of each end, so the material is now two-sided with a cut-out. The inside of the ends has its own atlas region, taken from half of the floor's.

**Still differs:**
- The mid rib (2 mm) and slot frames no longer step out, and read a little softer.
- Face on to an end, the painted slot frame shows where the detailed one nearly vanishes.
- The underside is flat, not recessed.
- Five named meshes (the detailed one is a single mesh): merge on export.

Outline: 0.11% of the area differs, worst 3 px.
