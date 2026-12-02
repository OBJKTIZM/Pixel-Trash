# Ideas picked from the research

21 demo ideas picked from the 1,021 tips in `tips.csv`, sorted 2026-12-02. They are in the To build table of `../docs/demos.md` (From: Research) and on the site's Ideas page. Nothing is built.

Each idea is reworked for trash and may combine several tips. Check a number against its source before a demo relies on it.

## How the tips were sorted

Every tip got a Field Guide group and these columns in `tips.csv` (the research's own groups are kept in `old_grouping`):

| Column | Values |
|---|---|
| `fit` | in scope, adapt (written for stylized art, works if reworked), stylized only, out of scope |
| `use` | new idea, adds to (refines a demo we have or plan), library (a fact for specs), note (not visual), drop |
| `matches` | the demo it overlaps |
| `idea` | the idea it feeds, new or already planned |
| `trash` | how a demo of it would look with trash |

| Use | Tips |
|---|---|
| drop | 371 |
| adds to | 300 |
| note | 181 |
| library | 135 |
| new idea | 34 |

Out of scope (371) is mostly characters, animation, foliage, terrain, level design and toon or pixel-art looks. The 135 library tips include triangle counts measured from free model packs; those packs are stylized, so treat them as a lower bound.

Already-planned ideas that the research adds to most: Why not auto-decimate (11), Weighted normals (8), Triangulation direction (7), LOD popping (7), Alpha overdraw (6), One mesh or many parts (6), Mirrored UVs (5), Weathering masks in vertex colors (5).

## Texturing

**Bake with parts pulled apart.** Parts that sit close together bake shadows and detail onto each other. Move them apart before baking, then put them back.

- Could show: A crate of bottles baked packed together vs pulled apart, with the smudges marked
- Closest demo: Normal maps from high poly bakes one part. New: parts that touch
- Tips: [LP-103](https://developer.android.com/games/optimize/textures) (Android Developers)

**Enough sides for a clean bake.** A normal map can't fix a low poly that is too far from the high poly's curve. Too few sides leaves the bake wavy.

- Could show: A can at 6, 12 and 24 sides with the same baked normal map, under a moving light
- Closest demo: Segment counts sets sides for the outline. New: sides for the bake
- Tips: [LP-632](https://polycount.com/discussion/81154/understanding-averaged-normals-and-ray-projection-who-put-waviness-in-my-normal-map), [LP-467](https://polycount.com/discussion/81154/understanding-averaged-normals-and-ray-projection-who-put-waviness-in-my-normal-map/p6) (Polycount; Polycount Forum)

**Normal map banding.** Smooth curves in an 8-bit normal map show steps in the light. Baking at 16 bits, or adding slight noise, hides them.

- Could show: A bottle shoulder with an 8-bit, 16-bit and dithered normal map, under a low light
- Closest demo: Normal maps from high poly shows a clean bake. New: steps in smooth curves
- Tips: [LP-110](https://docs.marmoset.co/docs/tips-tricks/) (Marmoset Toolbag Docs)

**Spend pixels where players look.** Some faces deserve more texture than an even density gives them, like a label. Bottoms and insides can have less.

- Could show: A cereal box and a soda can with even texel density vs more on the label and less underneath
- Closest demo: Texel density standard keeps it even. New: when to break it on purpose. The card should say how far
- Tips: [LP-215](https://doc.babylonjs.com/preparingArtForBabylon/planningMeshUVs/) (Babylon.js Docs)

**Planks share one tiling texture.** Planks can share one tiling wood texture. Shifting each plank's UVs stops the grain repeating.

- Could show: A pallet with every plank on the same UVs vs each shifted and turned
- Closest demo: Trim sheets and atlases shares strips. New: hiding the repeat on one item
- Tips: [LP-552](https://80.lv/articles/using-blender-substance-3d-designer-to-make-a-stylized-diorama-in-unreal-engine-5) (80 Level)

**Vertex colors, sharp or soft.** Vertex colors blend between corners unless each face gets its own. Stripes stay crisp only when the edges are split.

- Could show: A barrel with painted hazard stripes, blended vs split, and the memory next to a texture
- Closest demo: Weathering masks in vertex colors uses them as masks. New: using them as paint
- Tips: [LP-151](https://quickpoly.com/blog/vertex-colors-in-blender-paint-game-ready-assets-without-textures), [LP-231](https://polylusion.com/blog/low-poly-textures), [LP-1011](https://docs.godotengine.org/en/stable/tutorials/assets_pipeline/importing_images.html), [LP-150](https://quickpoly.com/blog/vertex-colors-in-blender-paint-game-ready-assets-without-textures) (QuickPoly; Polylusion Games; Godot Engine docs)

## Variants and weathering

**Grime from the cavity map.** The baked cavity map can darken creases in the base color, so dirt sits where it gathers.

- Could show: A crushed can with and without a cavity overlay, and the map
- Closest demo: Baked ambient occlusion shades contact. Curvature-based edge wear lightens edges. New: dirt in creases
- Tips: [LP-502](https://prepublish.ai/youtube-transcript/LvFilHJfinU) (YouTube)

**Chipped corners.** Beveling and moving a single corner makes a convincing chip for a few triangles.

- Could show: A cinder block and a crate corner, sharp vs chipped, with triangle counts
- Closest demo: Damage post-pass dents and tears. New: a chip for a few triangles
- Tips: [LP-239](https://www.youtube.com/watch?v=mvE_TykzJQU) (YouTube)

**Nothing used is straight.** Worn junk is never perfectly straight. Small tilts and bends make it look used.

- Could show: A crate and a shelf with a wobble slider that bends edges and skews planks
- Closest demo: Decay axis ages the surface. New: the shape sagging
- Tips: [LP-078](https://www.youtube.com/watch?v=M_cGaqzAIAc), [LP-177](https://geturna.com/en/guides/low-poly-blender) (Imphenzia; TURNA)

## Geometry technique

**Build in three passes.** Big shapes first, then medium, then fine. Most of the budget goes to the big shapes.

- Could show: A crate built up in three steps, with how the triangles split between them
- Closest demo: Silhouette first and Detail split rule cover where detail goes. New: the order and the split
- Tips: [LP-238](https://www.youtube.com/watch?v=mvE_TykzJQU), [LP-390](https://80.lv/articles/using-hand-painting-techniques-to-texture-a-d-d-inspired-tavern) (YouTube; 80 Level)

**Fewer sides where it narrows.** A bottle neck doesn't need as many sides as its body. Drop sides where the radius gets small.

- Could show: A bottle with even sides vs fewer on the neck, at game distance, with triangle counts
- Closest demo: Segment counts and Rings where it curves set sides by size and rings along the profile. New: changing sides along one item
- Tips: [LP-835](https://render.ru/ru/Kaino/post/22681) (Render.ru)

**Snap to a grid.** Fence panels, shelving and stacked crates line up when their sizes and pivots follow one grid.

- Could show: Pieces snapping together on a 50 cm grid vs pieces that leave gaps
- Closest demo: Units and orientation sets one pivot. New: pieces that fit together
- Tips: [LP-120](https://www.intel.com/content/dam/develop/external/us/en/documents/modularityforgames.pdf) (Intel)

## Performance

**Cull litter by size.** Small litter can disappear sooner than large items. Players don't miss a bottle cap 40 m away.

- Could show: A street of cans and wrappers with a cull distance by size, and draw calls
- Closest demo: Off-screen culling skips what's outside the view. New: skipping by size and distance
- Tips: [LP-011](https://docs.unity3d.com/Manual/OptimizingGraphicsPerformance.html) (Unity Manual)

**One picture for a far heap.** A whole heap far away can be one baked picture that turns with the camera.

- Could show: A heap of tires and crates as meshes vs one impostor, orbiting, with draw calls
- Closest demo: LODs and billboards swaps one item. New: a whole heap at once
- Tips: [LP-025](https://docs.godotengine.org/en/stable/tutorials/performance/optimizing_3d_performance.html), [LP-373](https://danielilett.com/2022-12-05-tut6-2-six-grass-techniques/) (Godot Docs; Daniel Ilett)

**Normal map or more triangles.** A normal map isn't free. On some hardware a few more triangles cost less than a large normal map.

- Could show: A crate with modeled bevels vs baked bevels, with triangles, texture memory and frame time
- Closest demo: Detail split rule says where detail goes. New: what each choice costs
- Tips: [LP-365](https://dev.epicgames.com/documentation/unreal-engine/optimization-and-development-best-practices-for-mobile-projects-in-unreal-engine) (Unreal Engine 5.9 Docs)

## Shading and materials

**Flipped green channel.** Normal maps come in two conventions. Load the wrong one and dents become bumps.

- Could show: A dented can with the green channel flipped and correct, lit from above
- Closest demo: Standard tangent space covers tangent mismatch. New: the green channel
- Tips: [LP-653](https://learn.sharebox.app/3d-modelling/2-3/) (ShareBox Learn 3D Modelling 2.3)

## Style contract

**Detail nobody sees.** Fine detail that disappears at game distance costs triangles and texture for nothing.

- Could show: An embossed can and a plain can at close-up and at game distance
- Closest demo: Readable labels sizes print to read. New: detail that won't read at all
- Tips: [LP-953](https://www.tripo3d.ai/blog/text-to-3d-props-game-camera-readability), [LP-042](https://polycount.com/discussion/78372/low-poly-environment-assets) (Tripo AI blog; Polycount Forum)

**How low can a barrel go.** The same barrel from 68 to 380 triangles looks almost the same at game distance.

- Could show: An oil drum at four budgets, close and at game distance, with the research's measured medians
- Closest demo: Triangle budgets by size sets ranges. New: where more stops showing
- Tips: [LP-935](https://kenney.nl/assets/survival-kit), [LP-905](https://github.com/Touhid-HZ/shooter-asset-library), [LP-960](https://kenney.nl/assets/nature-kit) (Kenney Survival Kit; Per-prop-type measurement of CC0 models from Kenney, Quaternius, KayKit and Tiny Treats packs; Kenney Nature Kit)

## Rendering and exports

**Lighting in layers.** Sun, then sky fill, then bounce light. Each layer has a job.

- Could show: A junk pile lit one layer at a time
- Closest demo: Lighting rigs switches times of day. New: what each light does
- Tips: [LP-950](https://sundaysundae.co/how-to-make-low-poly-look-good/), [LP-180](https://geturna.com/en/guides/low-poly-blender) (Sunday Sundae; TURNA)

**Fog and grading for depth.** Fog quiets far junk and a color grade ties the scene together, so near items read first.

- Could show: A junk yard with fog and grading on and off
- Closest demo: Tone mapping and exposure handles brightness. New: depth and mood
- Tips: [LP-404](https://www.youtube.com/watch?v=ZW8gWgpptI8), [LP-460](https://gameindustrylibrary.com/documents/the-rendering-of-below) (GDC 2020; GDC 2017)

## Generation

**Scattering litter.** Pure random scatter clumps. Keeping a minimum distance, and checking the slope, looks like litter landed there.

- Could show: Litter scattered randomly, with spacing, and with a slope limit
- Closest demo: Pile generation settles a heap. New: spreading it across ground
- Tips: [LP-582](https://mekaigames.com/devlog/blender-geometry-nodes-scatter-props), [LP-581](https://mekaigames.com/devlog/blender-geometry-nodes-scatter-props) (MEKAI Games)
