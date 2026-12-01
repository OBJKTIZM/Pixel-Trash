# Field Guide cards sorted into the map

Draft for review, 2026-11-30. Nothing here is decided, and no card was changed. The cards live in `field-guide/site/strategies.js`.

- **Use:** helps define the library now, without models.
- **Maybe:** depends on a decision, or could be adapted to work on specs.
- **Parked:** needs models or engine work, is an export detail, or belongs to a later stage.
- **Style:** the answer depends on the style discussion (21 cards).

| Part | Use | Maybe | Parked | Total |
|---|---|---|---|---|
| 1. Catalog | 1 | 0 | 1 | 2 |
| 2. Collections | 1 | 2 | 0 | 3 |
| 3. Asset specs | 11 | 5 | 0 | 16 |
| 4. Shared lists | 9 | 0 | 0 | 9 |
| 5. Build methods | 9 | 13 | 7 | 29 |
| 6. Presentation | 3 | 2 | 5 | 10 |
| Checking (not on the map yet) | 2 | 3 | 11 | 16 |
| Simulation specs (parked on the map) | 0 | 0 | 8 | 8 |
| Publishing and growth (not on the map yet) | 0 | 2 | 5 | 7 |
| **Total** | **36** | **27** | **37** | **100** |

## 1. Catalog

| Card | Verdict | Style | Spec fields or reason |
|---|---|---|---|
| Coverage tracking | use |  | target count; status |
| Companion ground kit | parked |  | textures, not objects |

## 2. Collections

| Card | Verdict | Style | Spec fields or reason |
|---|---|---|---|
| Themed sets | use |  | collection membership |
| Litter clusters | maybe |  | cluster membership |
| Field collection sets | maybe |  | place; photo set |

## 3. Asset specs

| Card | Verdict | Style | Spec fields or reason |
|---|---|---|---|
| Spec inheritance | use |  | parent spec; overrides only |
| Identifying features | use |  | must-haves (2 to 3) |
| Spec is the source of truth | use |  | no field; a working rule |
| Material budget per item | use | yes | material zones |
| Readable labels | use |  | label area; smallest text; reading distance |
| Detail split rule | use | yes | modeled / surface / printed / left out |
| Tint masks | use |  | colorways; tintable zones |
| Damage where it happens | use |  | wear zones |
| States and pieces | use |  | states; pieces |
| Era as a parameter | use |  | eras; what changes per era |
| Real-world dimensions | use |  | dimensions; source |
| Containers | maybe |  | opening; inside volume |
| Attach points | maybe |  | connects to |
| Hero angle | maybe |  | best viewing angle |
| Photo-to-spec | maybe |  | reference photos |
| Per-asset versions | maybe |  | version; changes |

## 4. Shared lists

| Card | Verdict | Style | Spec fields or reason |
|---|---|---|---|
| Shared parts library | use |  | parts used |
| Triangle budgets by size | use | yes | size class; triangle budget |
| PBR material library | use | yes | material |
| Decals | use | yes | decals and where they go |
| Roughness carries the material | use | yes | roughness range, per material |
| Material-based damage | use |  | damage types, per material |
| Decay axis | use | yes | condition scale; age range |
| Era-accurate details | use |  | part types by era |
| Invented brands | use |  | brand |

## 5. Build methods

| Card | Verdict | Style | Spec fields or reason |
|---|---|---|---|
| Generators, not one-offs | use |  | build method; parameters with ranges |
| Families by construction | use |  | construction type |
| Allowed operations only | use | yes | allowed operations, per method |
| Units and orientation | use |  | no field; a rule for every build |
| Segment counts | use | yes | segments per round part |
| Shared UV layout per family | use |  | label template |
| Silhouette first | use |  | silhouette notes |
| No hidden faces | use |  | finished sides |
| Damage post-pass | use |  | allowed damage types |
| Spec as a recipe | maybe |  | build steps in order |
| Seeded and deterministic | maybe |  | seed |
| Easiest families first | maybe |  | difficulty; sets the order of work |
| Hard and soft edges | maybe | yes | edge type per part |
| Single-chamfer bevels | maybe | yes | beveled edges |
| Texel density standard | maybe | yes | texture resolution, per size class |
| Trim sheets and atlases | maybe | yes | texture source |
| Normal maps from high poly | maybe | yes | texture source; needs a high poly per model |
| Curvature-based edge wear | maybe | yes | wear method |
| Cutout planes | maybe | yes | parts made as planes |
| Double-sided planes | maybe | yes | thin-sheet parts |
| Baked ambient occlusion | maybe | yes | shading source |
| Shared materials | maybe | yes | no field; follows from the material list |
| Channel-packed textures | parked |  | export detail |
| UV seams on hard edges | parked |  | modeling detail |
| Standard tangent space | parked | yes | export detail |
| LODs and billboards | parked |  | needs models |
| GLB master export | parked |  | export detail |
| GPU texture compression | parked |  | export detail |
| Compressed meshes | parked |  | export detail |

## 6. Presentation

| Card | Verdict | Style | Spec fields or reason |
|---|---|---|---|
| Lineup scene | use |  | real dimensions; drawable now as outlines |
| Catalog cards | use |  | where found; rarity; flavor text |
| One page per asset | use |  | description |
| Phone triage | maybe |  | review status |
| Viewer, search and API | maybe |  | search tags |
| Grounding details | parked |  | needs a scene |
| Turntable thumbnails | parked |  | needs models |
| 2D sprite renders | parked |  | needs models |
| Isometric presets | parked |  | needs models |
| Trash builder | parked |  | needs generators |

## Checking (not on the map yet)

| Card | Verdict | Style | Spec fields or reason |
|---|---|---|---|
| Automated gates | use |  | limits to check |
| Near-duplicate detection | use |  | works on spec data now |
| Golden set | maybe |  | exemplar flag; could start as golden specs |
| Blind ID test | maybe |  | could test specs: guess the object from its spec |
| CI builds | maybe |  | could start by checking the data |
| Spec evolution | parked |  | needs models to score |
| Mipmap-safe detail | parked |  | needs textures; overlaps Readable labels |
| Count vertices, not triangles | parked |  | needs models |
| No sliver triangles | parked |  | needs models |
| Silhouette test | parked |  | needs models |
| Photo match test | parked |  | needs models |
| Grayscale value check | parked | yes | needs renders |
| Lighting rigs | parked |  | needs models |
| Golden-set regression | parked |  | needs models |
| Cost tracking | parked |  | needs builds |
| Engine import check | parked |  | needs models |

## Simulation specs (parked on the map)

| Card | Verdict | Style | Spec fields or reason |
|---|---|---|---|
| Wind mask | parked |  | movement |
| Deformable variant | parked |  | how it crushes |
| Collision proxies | parked |  | collision shape |
| Gameplay metadata | parked |  | mass, flammable, breakable, sound |
| Weight distribution | parked |  | center of mass |
| Rest poses | parked |  | resting orientations |
| Salvage graph | parked |  | what it breaks down into |
| Pile generation | parked |  | how it stacks |

## Publishing and growth (not on the map yet)

| Card | Verdict | Style | Spec fields or reason |
|---|---|---|---|
| CC0 from day one | maybe |  | license; a decision more than a field |
| Spec pull requests | maybe |  | contributor; review status |
| Generators as the product | parked |  | a product choice |
| Synthetic AI training data | parked |  | a product choice |
| Distribution beyond the site | parked |  | needs a library |
| Showcase scene | parked |  | needs models |
| Trash of the day | parked |  | needs a library |
