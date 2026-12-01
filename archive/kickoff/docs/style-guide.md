# Global style guide (draft)

Every generation prompt includes this file. Values marked "starting point" should be tuned against the first test assets (egg carton, chip bag, spray can).

## Units and orientation

- Meters, Y-up, front faces +Z.
- Pivot at the bottom center, so objects sit on the ground at y = 0.
- Real-world scale. Family `proportions` and model `dimensions` are in cm.

## Look

- Low-poly, flat-shaded facets. No bevels.
- Allow a small, deliberate irregularity so objects read as junk, not catalog-new: dents, bends, uneven crushes.
- Base color textures are **factory-clean**. All dirt, rust and wear comes from the weathering layer (see below).

## Triangle budgets by size class (starting points)

| Size class | Examples | Triangles |
|---|---|---|
| pocket | bottle cap, pull-tab, lighter | 20–150 |
| handheld | cup, can, chip bag | 150–600 |
| two-hand | TV, tire, crate | 400–1,500 |
| furniture | couch, fridge, car door | 1,000–3,000 |

Anything that one or two people can't move belongs to the separate Large and landmark library.

## Detail hierarchy

Every family decides, in this order:

1. **Modeled** (`geometry`): what the silhouette needs.
2. **Painted only** (`texture_only`): readable detail carried by the texture.
3. **Left out** (`drop`): detail skipped entirely.

## Labels and brands

- Labels are generated as SVG.
- Every brand is fictional (e.g. "Cruncho"). Never ship a real trademark or logo.

## Weathering layer (applied in engine, not baked)

- **Mask (where):** baked per asset into vertex colors. R = edge wear (convex curvature), G = cavity/AO, B = up-facing.
- **Materials (what):** a shared set of 6–10 tileable surfaces: rust, mud, dust, water stain, sun-fade, soot.
- **Per-instance values:** `age` (0–1, only increases), `wetness`, `sun`, `buried`.
- **The `material` field picks the decay behavior:** metal rusts at seams and rims; paper and cardboard stain and darken; plastic fades and chalks; glass gets a dusty film.

## To decide

- Texel density and atlas size
- Palette
- Export format (glTF/GLB recommended) and naming convention
