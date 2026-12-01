# Shared Test Assets

A small fixed set of models used by every Field Guide example, so each card compares one variable at a time on familiar objects. Chosen from the owner's own models.

## Criteria (aim for 5–6 models)
- **One per construction family:** round/lathe (can, bottle), boxy/extrude (carton, crate), soft/sheet (bag, tarp), multi-part assembly (chair, cart).
- **Range of sizes:** something tiny (bottle cap scale) up to something medium (appliance or crate).
- **Range of materials:** metal, plastic, cardboard, glass.
- **At least one with label or print detail**, to test readable details and decals.
- Clean source available (ideally .blend or GLB with the high poly if one exists, for baking examples).

## Slots
| Slot | Family | Size | Material | Model | File | Triangles / vertices | Notes |
|---|---|---|---|---|---|---|---|
| A | Lathe | 12 cm tall | aluminium | Drinks can | `a-drinks-can.glb` | 80 / 84 | 20 sides |
| A (pair) | Lathe, damaged | 5 cm tall | aluminium | Crushed drinks can | `a-drinks-can-crushed.glb` | 192 / 168 | Different color from the intact can |
| B | Extrude / box | 36 cm wide | cardboard | Parcel | `b-parcel.glb` | 588 / 384 | 5 materials; 144 slivers, mostly in the rounded edges |
| C | Sheet / soft | 20 cm long | foil | Crisp packet | `c-crisp-packet.glb` | 276 / 194 | Closed mesh, 1 material |
| D | Assembly, soft | 24 cm long | fabric, glass | Teddy bear | `d-teddy-bear.glb` | 1,434 / 1,309 | 34 separate mesh pieces. Chosen over the shopping trolley, so no thin wire or medium-size assembly |
| E | Labeled item | 20 cm tall | painted steel, tinplate, plastic | Aerosol can | `e-aerosol-can.glb` | 416 / 525 | 3 materials; other label variants exist in the pack |
| F | Wildcard | 12 cm tall | glass, paper, painted steel | Jam jar | `f-jam-jar.glb` | 1,424 / 1,221 | Glass is opaque, not see-through |

Source: the owner's Trailer Park Simulator model pack (`trailer-park-models.zip`), copied unchanged and renamed on 2026-11-30. Dimensions are approximate.

Known gaps: no normal maps or high poly sources, nothing as small as a bottle cap, and no appliance-size model.

## Conventions for files in `assets/test/`
- GLB, 1 unit = 1 m, Y-up, pivot at bottom center.
- Name as `<slot>-<item>.glb`, e.g. `a-soda-can.glb`. Keep source files beside them (`a-soda-can.blend`).
- Record triangle and vertex counts in the table once imported.
