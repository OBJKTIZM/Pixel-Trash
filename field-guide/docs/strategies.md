# Low-Poly Strategies

Generated from `site/strategies.js` by `node tools/build-docs.mjs`. Do not edit by hand.

100 strategies in 11 groups. Kind = the type of example the card will hold.

## Generation (12)

- **Generators, not one-offs** — 30 to 50 parametric builders; the catalog is parameters plus variants. _model: One can generator, three parameter sets_
- **Families by construction** — Lathe, extrude, sheet and assembly cover most trash. _model: One item per family_
- **Spec as a recipe** — Specs read like `lathe(profile, 8) + crush(0.3)`. _spec: Recipe text beside its model_
- **Spec inheritance** — Child specs override only what differs. _spec: Soda can parent, energy drink child_
- **Shared parts library** — Caps, nozzles, handles and tabs reused everywhere. _model: A labeled parts tray_
- **Identifying features** — The 2 to 3 features that make it recognizable. _render: Spray can with key features called out_
- **Seeded and deterministic** — Same seed, same model, every time. _model: Seed slider with repeatable variants_
- **Spec is the source of truth** — GLB is just an export; regenerate anytime. _spec: Edit a field, the model rebuilds_
- **Golden set** — One approved exemplar per family. _render: A shelf of exemplars_
- **Allowed operations only** — Extrude, inset, bevel, lathe, mirror. No booleans. _model: Boolean hole vs inset, wireframes_
- **Easiest families first** — Lathe, then box, then sheet, then assembly. _diagram: Build-order ladder_
- **Spec evolution** — Mutate a spec, score the results, keep the best. _render: Six mutations with scores_

## Style contract (7)

- **Triangle budgets by size** — Tiny 50–150, small 150–500, medium 500–1,500. _model: Cap, bottle and crate at budget_
- **Units and orientation** — 1 unit = 1 m, Y-up, pivot at bottom center. _model: Can on a 1 m grid with pivot_
- **Segment counts** — 6 to 8 sides for small round things, 10 to 12 for medium. _model: One can at 5 to 24 segments_
- **Material budget per item** — One texture set, two or three material zones. _render: Lean vs over-split materials_
- **Hard and soft edges** — Split normals: round sides, crisp rims. _model: Smooth vs flat vs split normals_
- **Single-chamfer bevels** — One small bevel catches a highlight. _model: Crate with and without a bevel_
- **Readable labels** — Labels sized and contrasted to read at game distance. _render: One label at 2, 10 and 30 m_

## Texturing and materials (14)

- **Texel density standard** — Same texture resolution per meter on every asset. _texture: Checker map across three assets_
- **PBR material library** — Standard metal, plastic, cardboard and glass setups. _render: Material spheres per type_
- **Trim sheets and atlases** — Shared texture strips cover many items efficiently. _texture: One trim sheet on five items_
- **Normal maps from high poly** — Fine detail comes from the bake, not triangles. _model: High poly, low poly, baked result_
- **Detail split rule** — Outline in the mesh, bumps in normals, print in color. _model: Can color-coded by where detail lives_
- **Decals** — Labels, grime and stains layered on base materials. _render: Clean crate, then decals added_
- **Mipmap-safe detail** — Details stay readable as textures shrink. _texture: One label across mip levels_
- **Channel-packed textures** — AO, roughness and metal in one RGB map. _texture: Three maps and the packed result_
- **Roughness carries the material** — Roughness, more than color, sells what it's made of. _render: One object, only roughness changes_
- **Curvature-based edge wear** — Wear lands on rims and corners automatically. _texture: Curvature map and resulting wear_
- **Shared UV layout per family** — A new brand is just a new label texture. _model: One can wearing five labels_
- **Tint masks** — One texture set, many colorways. _model: A bucket in six colors_
- **UV seams on hard edges** — Clean bakes and no extra vertices. _model: Aligned vs random seams_
- **Standard tangent space** — MikkTSpace so normal maps match in every engine. _render: Correct vs mismatched tangents_

## Geometry technique (10)

- **Silhouette first** — Spend triangles on the outline, not flat faces. _model: Detail on outline vs on faces_
- **Count vertices, not triangles** — Seams and hard edges split vertices; that's the real cost. _model: Same crate, two vertex counts_
- **No sliver triangles** — Long thin triangles shade badly and render slowly. _model: Slivers in red, then fixed_
- **Cutout planes** — Rings, wire and chain-link as alpha planes. _model: Six-pack rings: plane vs mesh_
- **Double-sided planes** — Paper and bags render from both sides. _model: Newspaper seen from behind_
- **No hidden faces** — Trash gets flipped, so bottoms are finished. _model: Flipped box with and without bottom_
- **Baked ambient occlusion** — Contact shading baked into the texture. _model: Crate pile with and without AO_
- **Wind mask** — Vertex colors drive shader flutter on tarps and bags. _model: Tarp flapping, mask shown_
- **Deformable variant** — Even topology for items that crush in-game. _model: Sparse vs even can, crushed_
- **Grounding details** — Contact shadow, slight sink, dirt ring. _render: Floating vs grounded tire_

## Variants and weathering (7)

- **Damage post-pass** — Seeded crush, dent, tear and rust after the base model. _model: One can, five damage states_
- **Material-based damage** — Cardboard folds, metal crumples, glass shatters. _model: One damage per material_
- **Damage where it happens** — Rims dent, bottoms rust, the sun side fades. _render: Bucket damage heat map_
- **Decay axis** — An age value from new to ruined. _model: Chip bag with an age slider_
- **States and pieces** — Open and closed versions, pre-broken pieces. _model: Bottle to shards_
- **Era as a parameter** — Same generator, different decade. _model: One can across four decades_
- **Litter clusters** — Tiny items merged into scatter patches. _model: A litter patch as one mesh_

## Game readiness (11)

- **Collision proxies** — A simple collision shape with every model. _model: Cart with its hull overlaid_
- **Gameplay metadata** — Material, mass, flammable, breakable, sound. _spec: Microwave metadata block_
- **Weight distribution** — Real center of mass for tipping and rolling. _model: Spray can tipping_
- **Rest poses** — Stable lying orientations per item. _model: Bottle in three rest poses_
- **Salvage graph** — What each item scraps into, ready for crafting. _diagram: Microwave to metal, glass, wire_
- **Containers** — Bins and boxes get an interior volume and opening. _model: Bin with items inside_
- **Pile generation** — Physics-settled heaps saved as new assets. _model: Forty items settle into a heap_
- **Attach points** — Sockets: lid to bucket, bag to hook. _model: Lid snapping onto a bucket_
- **Shared materials** — Fewer materials means fewer draw calls. _data: Draw calls: shared vs unique_
- **LODs and billboards** — Lighter stand-ins at a distance. _model: Tire LODs by camera distance_
- **Companion ground kit** — Matching dirt, gravel, asphalt and sand. _texture: Four tiling ground materials_

## QA and pipeline (13)

- **Automated gates** — Budget, normals, pivot and size checked on build. _data: Gate report for one asset_
- **Silhouette test** — An unrecognizable silhouette fails. _render: 32 px silhouettes, pass and fail_
- **Blind ID test** — Claude names the object without seeing the spec. _render: Render, blind guess and score_
- **Photo match test** — Render beside its reference photo, same angle. _render: Spray can vs its photo_
- **Grayscale value check** — Items read by light and dark, not hue alone. _render: A set in color and in gray_
- **Lighting rigs** — Check under noon, dusk and night. _render: One item, three rigs_
- **Lineup scene** — Everything in a row next to a human for scale. _render: Twenty items lined up_
- **Golden-set regression** — Re-render and diff after generator changes. _render: Before/after diff_
- **Near-duplicate detection** — Flag items that look too alike. _data: Two items and their similarity_
- **Coverage tracking** — Kitchen 40/120, yard 12/90. _data: Coverage bars per category_
- **Phone triage** — Swipe to approve or reject batches. _page: Swipe review mock_
- **Cost tracking** — Tokens spent per asset and family. _data: Cost per family_
- **CI builds** — Each commit rebuilds the library and site. _diagram: Commit to publish flow_

## Rendering and exports (8)

- **Turntable thumbnails** — Fixed camera and lights for every asset. _render: A looping turntable_
- **Hero angle** — Each spec stores the angle it reads best from. _render: Default vs hero angle_
- **GLB master export** — GLB alongside spec JSON and thumbnail. _spec: One asset's file set_
- **GPU texture compression** — KTX2 textures load faster and use less memory. _data: PNG vs KTX2 size and memory_
- **Engine import check** — Auto-import into Godot, Unity, Unreal and Three.js. _render: One asset in four engines_
- **2D sprite renders** — Optional angle renders for 2D games. _texture: An 8-angle sheet_
- **Isometric presets** — Standard iso camera angles. _render: An item at 2:1 iso_
- **Compressed meshes** — Meshopt or Draco for the web. _data: Raw vs meshopt vs Draco_

## Reference and sourcing (4)

- **Photo-to-spec** — Photograph real trash; Claude writes the spec. _page: Photo in, spec out_
- **Real-world dimensions** — True sizes and their sources in every spec. _spec: 12 oz can with its source_
- **Field collection sets** — Sets built from local reference photos. _render: Beach junk lineup_
- **Era-accurate details** — Period-correct can tops and closures. _model: Can tops across eras_

## Library and site (8)

- **CC0 from day one** — Public domain is what gets asset libraries adopted. _(concept, no example)_
- **Invented brands** — Parody brands; no real trademarks. _texture: Three parody labels_
- **Catalog cards** — Era, where found, flavor text, rarity. _page: One catalog card_
- **Per-asset versions** — A version and changelog for every asset. _spec: One changelog_
- **Themed sets** — Gas station, motel room, beach cleanup. _render: A themed set cover_
- **Viewer, search and API** — 3D viewer, search, downloads, JSON endpoint. _page: Item page mock_
- **One page per asset** — A description and alt text per asset, for search. _page: Asset page mock_
- **Trash builder** — Drag sliders on a generator, download the result. _page: Sliders driving a can_

## Growth and markets (6)

- **Generators as the product** — Games make trash at load time from seeds. _spec: `pixeltrash.can({seed, era})`_
- **Synthetic AI training data** — Labeled renders for litter-detection research. _render: Render with labeled boxes_
- **Distribution beyond the site** — itch.io, Godot Asset Library, Sketchfab. _(concept, no example)_
- **Spec pull requests** — Community specs, built and rendered by CI. _diagram: PR to rendered preview_
- **Showcase scene** — A playable junkyard built from the library. _page: Showcase mock_
- **Trash of the day** — One asset posted daily. _page: Daily post mock_
