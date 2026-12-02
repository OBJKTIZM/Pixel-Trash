# Field Guide demos

Every demo on the site, and every idea for one. The list started from 112 original concepts.

<!-- counts: made by tools/build-docs.mjs -->
| | Demos |
|---|---|
| Built | 98 |
| Concept cards, no demo | 2 |
| To build | 85 (85 idea, 0 ready, 0 building) |
| **All** | **185** |

| Group | Built | Concept | To build | All |
|---|---|---|---|---|
| Texturing | 11 | 0 | 17 | 28 |
| Variants and weathering | 6 | 0 | 13 | 19 |
| Geometry technique | 9 | 0 | 12 | 21 |
| Performance | 6 | 0 | 13 | 19 |
| Shading and materials | 3 | 0 | 13 | 16 |
| Style contract | 7 | 0 | 6 | 13 |
| Game readiness | 9 | 0 | 2 | 11 |
| Rendering and exports | 6 | 0 | 3 | 9 |
| Generation | 12 | 0 | 3 | 15 |
| Reference and sourcing | 4 | 0 | 0 | 4 |
| QA and pipeline | 13 | 0 | 3 | 16 |
| Library and site | 7 | 1 | 0 | 8 |
| Growth and markets | 5 | 1 | 0 | 6 |
<!-- /counts -->

## To build

Edit this table by hand, then run `node tools/build-docs.mjs`: the title, line and "What the demo could show" go on the site's Ideas page. The title and line become the card. This is an inventory of possible demos, not a schedule. Layout and the closest demo are Claude's notes until the owner agrees. Rows follow the group order below. **From** says where each idea came from: the original list (demo descriptions by Claude), the owner (added 2026-12-01), or Claude (added 2026-12-01: 12 from a check of which objects and stages had few demos, 22 for the groups with the most demo potential), or the research in `research/tips.csv` (added 2026-12-02: 21 picked from 1,021 tips, combined and reworked for trash; the tips behind each are in its `idea` column and in `research/curated.md`).

Status: **idea** (not agreed), **ready** (agreed, can be built), **building**.

| Demo | Line | Group | What the demo could show | Layout | Closest demo, and what is new | From | Status |
|---|---|---|---|---|---|---|---|
| Factory-clean base textures | Labels and color stay clean; all dirt lives in a separate weathering layer. | Texturing | One item with dirt painted in and one with a clean base, both aged: the painted one gets dirty twice and can't be made new | Rows | Decals adds layers to a clean crate. New: why the base stays clean | Original list | idea |
| UV padding | Texture color must spread slightly past each UV island's edge, or seams show up at a distance as the texture shrinks. | Texturing | An atlas with and without padding, zooming out until seams appear | Views and maps | Trim sheets and atlases, Mipmap-safe detail. New: what happens at island edges | Owner | idea |
| Macro variation | A large, faint variation layer breaks up visible repetition on big tiling surfaces like ground and walls. | Texturing | A gravel field with and without the variation layer, seen from above | Rows | Companion ground kit shows the repeating pattern as a fault. New: the fix | Owner | idea |
| Mirrored UVs | Matching parts like wheels and legs can share one texture area, but any text on them reads backwards. | Texturing | A cart's wheels with their own UVs vs sharing one, and the texture space saved | Views and maps | Shared UV layout per family shares a layout across items. New: sharing within one item, and the catch | Claude | idea |
| Folds in the normal map | Creases on cardboard and crumpled paper come from the normal map, not extra triangles. | Texturing | A cardboard box with folds modeled vs in the normal map, with triangle counts | Views and maps | Normal maps from high poly bakes detail on a hard item. New: folds on sheets | Claude | idea |
| Unwrap before you crumple | UV the sheet while it is flat, then crush it, so the print bends with it instead of stretching. | Texturing | A crumpled chip bag unwrapped flat first vs unwrapped after crushing | Views and maps | Deformable variant crushes a can. New: what happens to the print on a sheet | Claude | idea |
| UV stretching check | A checker pattern shows where the print stretches or squashes across the UVs. | Texturing | A dented can wearing a checker, its stretched spots lit up, then relaxed UVs | Views and maps | Texel density standard compares checker size between items. New: stretch inside one item | Claude | idea |
| Fill the UV square | Every empty part of a texture is memory spent on nothing. Tight packing gives each item more pixels. | Texturing | One item with loose vs tight UV packing, the wasted area shaded, and the detail gained | Views and maps | Trim sheets and atlases shares space between items. New: space wasted inside one | Claude | idea |
| Straight UV islands | Straightened islands keep print lines straight and pack with less waste. | Texturing | A label and a trim strip unwrapped curved vs straightened, with the print on top | Views and maps | UV seams on hard edges places seams. New: the shape of the islands | Claude | idea |
| Photo textures need delighting | Shadows and highlights baked into a photo fight the game's own lighting. | Texturing | A photo texture before and after delighting, under a light that moves around the item | Views and maps | Photo match test compares a render to a photo. New: using the photo as the texture | Claude | idea |
| Bake cage problems | A cage that is too tight or too loose loses or skews detail when baking a normal map. | Texturing | A bake with a cage slider, from missing detail to skewed detail to clean | Views and maps | Normal maps from high poly shows a clean bake. New: how bakes go wrong | Claude | idea |
| Bake with parts pulled apart | Parts that sit close together bake shadows and detail onto each other. Move them apart before baking, then put them back. | Texturing | A crate of bottles baked packed together vs pulled apart, with the smudges marked | Views and maps | Normal maps from high poly bakes one part. New: parts that touch | Research | idea |
| Enough sides for a clean bake | A normal map can't fix a low poly that is too far from the high poly's curve. Too few sides leaves the bake wavy. | Texturing | A can at 6, 12 and 24 sides with the same baked normal map, under a moving light | Views | Segment counts sets sides for the outline. New: sides for the bake | Research | idea |
| Normal map banding | Smooth curves in an 8-bit normal map show steps in the light. Baking at 16 bits, or adding slight noise, hides them. | Texturing | A bottle shoulder with an 8-bit, 16-bit and dithered normal map, under a low light | Views | Normal maps from high poly shows a clean bake. New: steps in smooth curves | Research | idea |
| Spend pixels where players look | Some faces deserve more texture than an even density gives them, like a label. Bottoms and insides can have less. | Texturing | A cereal box and a soda can with even texel density vs more on the label and less underneath | Views and maps | Texel density standard keeps it even. New: when to break it on purpose. The card should say how far | Research | idea |
| Planks share one tiling texture | Planks can share one tiling wood texture. Shifting each plank's UVs stops the grain repeating. | Texturing | A pallet with every plank on the same UVs vs each shifted and turned | Views and maps | Trim sheets and atlases shares strips. New: hiding the repeat on one item | Research | idea |
| Vertex colors, sharp or soft | Vertex colors blend between corners unless each face gets its own. Stripes stay crisp only when the edges are split. | Texturing | A barrel with painted hazard stripes, blended vs split, and the memory next to a texture | Views | Weathering masks in vertex colors uses them as masks. New: using them as paint | Research | idea |
| Weathering masks in vertex colors | Red = edge wear, green = crevice dirt, blue = up-facing dust, baked automatically from the shape. | Variants and weathering | One item, its three masks, and the result, with a slider for each | Views | Curvature-based edge wear bakes one mask in a texture. New: three, stored in the mesh | Original list | idea |
| Shared weathering library | 6 to 10 tiling materials (rust, mud, dust, water stains, sun fade, soot) reused by every asset. | Variants and weathering | The same tiles on five different items, with the texture memory shared and unshared | Views and maps | PBR material library covers clean materials. New: the dirt, reused | Original list | idea |
| Environment-driven aging | Wetness, sun exposure and how buried an item is change how it ages. | Variants and weathering | One item with sliders for age, wetness, sun and burial | Views | Decay axis has one age value. New: the place changes the result | Original list | idea |
| Morph targets for states | Crush, dent or squash as a blend shape on one mesh instead of separate models. | Variants and weathering | A slider crushing a can smoothly from intact to flat | Views | **Overlap:** Deformable variant also crushes a can with a slider, by formula. New: stored shapes blended on one mesh | Owner | idea |
| Wear where hands touch | Handles, seats and buttons get smoother and shinier from use, not from age. | Variants and weathering | A cart handle and a chair seat with and without use wear | Views | Curvature-based edge wear and Damage where it happens come from shape and weather. New: wear from people | Claude | idea |
| Each material ages its own way | Cardboard goes soft and dark, plastic fades and chalks, metal rusts, glass frosts. | Variants and weathering | Four items on one age slider, each aging by its material | Rows | Material-based damage covers how materials break. New: how they age | Claude | idea |
| Sun-faded prints | Colors fade at different rates. Reds go first, so a faded label shifts color, not just brightness. | Variants and weathering | A label on a sun slider, faded evenly vs by color | Views | Damage where it happens fades the sun side. New: fading by color | Claude | idea |
| Streaks follow gravity | Rain and rust run down from rivets, seams and edges. | Variants and weathering | A barrel with streaks running down vs dirt spread evenly, and the item tipped over | Views | Damage where it happens places wear by zone. New: wear that flows downward | Claude | idea |
| When damage needs geometry | Painted dents work until the outline should change. Past that, the mesh has to change too. | Variants and weathering | A dent slider on a can, painted vs modeled, with the silhouette shown | Views | Damage post-pass dents the mesh, Normal map strength fakes it. New: where one stops working | Claude | idea |
| No two copies alike | Small random tint and wear shifts stop a pile of copies looking cloned. | Variants and weathering | 50 copies of one can, identical vs shifted per copy | Views | Seeded and deterministic makes new versions. New: cheap variety on one version | Claude | idea |
| Grime from the cavity map | The baked cavity map can darken creases in the base color, so dirt sits where it gathers. | Variants and weathering | A crushed can with and without a cavity overlay, and the map | Views and maps | Baked ambient occlusion shades contact. Curvature-based edge wear lightens edges. New: dirt in creases | Research | idea |
| Chipped corners | Beveling and moving a single corner makes a convincing chip for a few triangles. | Variants and weathering | A cinder block and a crate corner, sharp vs chipped, with triangle counts | Views | Damage post-pass dents and tears. New: a chip for a few triangles | Research | idea |
| Nothing used is straight | Worn junk is never perfectly straight. Small tilts and bends make it look used. | Variants and weathering | A crate and a shelf with a wobble slider that bends edges and skews planks | Views | Decay axis ages the surface. New: the shape sagging | Research | idea |
| Why not auto-decimate | Purpose-built low poly beats an automatically reduced high-poly model at the same count. | Geometry technique | High poly, reduced by meshopt's simplifier (already in `site/vendor/`), and purpose-built, at one count | Views | LODs and billboards simplifies for distance. New: a fair test of the claim, which may not hold for every item | Original list | idea |
| Weighted normals | Pointing normals toward the big flat faces makes low-poly bevels look smooth and solid with no extra geometry. | Geometry technique | A crate with standard vs weighted normals under a moving light | Views | **Overlap:** Single-chamfer bevels already has a weighted normals window. New: shown by itself, under a moving light | Owner | idea |
| Triangulation direction | Every quad splits into two triangles, and which diagonal it splits on changes the shading on bent surfaces. | Geometry technique | A dented panel with a button that flips its diagonals | Views | No sliver triangles joins the same vertices two ways. New: diagonals only, no slivers | Owner | idea |
| Visible normals | Shading follows the vertex normals. Seeing them makes smoothing problems obvious. | Geometry technique | A can with a toggle that draws each normal as a short line | Views | Hard and soft edges shows the shading. New: the normals themselves. Could be a switch there instead | Owner | idea |
| Joined vs floating parts | Parts that only touch leak light and leave shadow gaps. Sinking them slightly into each other hides the joint. | Geometry technique | A chair with parts that just touch vs parts sunk into each other, under a moving light | Views | Grounding details sinks an item into the ground. New: the parts of one item meeting each other | Claude | idea |
| Fake thickness on thin walls | A single rim strip makes a thin wall read as thick. | Geometry technique | A bucket rim and a can lip: paper-thin, modeled solid, and one rim strip, with triangle counts | Views | No hidden faces finishes surfaces. New: the edge of a thin wall | Claude | idea |
| Openings with a dark plug | A short dark tube inside a bottle neck reads as depth. The inside doesn't need modeling. | Geometry technique | A bottle neck hollow, empty, and plugged, from a few angles | Views | Containers models a real inside. New: faking one | Claude | idea |
| Rings where it curves | Put profile rings where the outline bends, not evenly along it. | Geometry technique | A bottle with even rings vs rings on the shoulder and neck, at the same count | Views | Segment counts sets the sides around. New: rings along the profile | Claude | idea |
| Cut edges show the material | Torn cardboard shows corrugation and broken plastic shows thickness. | Geometry technique | A torn box and a broken crate with plain edges vs edges that show the material | Views | States and pieces makes broken pieces. New: what the break looks like | Claude | idea |
| Build in three passes | Big shapes first, then medium, then fine. Most of the budget goes to the big shapes. | Geometry technique | A crate built up in three steps, with how the triangles split between them | Rows | Silhouette first and Detail split rule cover where detail goes. New: the order and the split | Research | idea |
| Fewer sides where it narrows | A bottle neck doesn't need as many sides as its body. Drop sides where the radius gets small. | Geometry technique | A bottle with even sides vs fewer on the neck, at game distance, with triangle counts | Views | Segment counts and Rings where it curves set sides by size and rings along the profile. New: changing sides along one item | Research | idea |
| Snap to a grid | Fence panels, shelving and stacked crates line up when their sizes and pivots follow one grid. | Geometry technique | Pieces snapping together on a 50 cm grid vs pieces that leave gaps | Views | Units and orientation sets one pivot. New: pieces that fit together | Research | idea |
| Instancing | One mesh drawn many times in a single GPU call. | Performance | One can drawn 10 to 10,000 times, separate and instanced, with draw calls and frame time | Views | Shared materials and Showcase scene each use it as one option. New: shown by itself | Original list | idea |
| Alpha overdraw | Cutout planes have a hidden rendering cost; keep them where they pay off. | Performance | A heat map of how often each pixel is drawn, for stacked planes and for trimmed shapes | Views | Cutout planes shows what they save. New: what they cost | Original list | idea |
| Texture resolution by size class | Match texture size to object size and viewing distance. | Performance | A cap, a can and a crate at several texture sizes, at their usual distance | Rows | Texel density standard keeps pixels per meter equal. New: when to choose differently. The two must not contradict each other | Original list | idea |
| Shadows only where they count | Tiny litter doesn't need to cast real-time shadows. Contact shading is enough, and it saves a lot of rendering time. | Performance | A litter field with shadows toggled, FPS shown | Views | Grounding details shows contact shadows on one tire. New: the cost across a field. FPS stops at the screen's refresh rate, so show draw calls and frame time too | Owner | idea |
| One mesh or many parts | Merging an item's parts saves draw calls, but it can no longer come apart. | Performance | A cart as one mesh vs 30 parts, with draw calls and a button that breaks it | Views | Shared materials counts draw calls across items. New: the parts inside one item | Claude | idea |
| Drop small parts first | At a distance, remove screws and handles before simplifying the main body. | Performance | A toolbox losing small parts first vs reducing everything evenly, the camera pulling back | Rows | LODs and billboards simplifies a tire. New: removing parts, not reducing them | Claude | idea |
| Tiny triangles cost the most | Triangles smaller than a pixel take the most work per pixel on screen. | Performance | A heat map of triangle size on screen as a detailed item moves away | Views | LODs and billboards swaps models by distance. New: why it matters | Claude | idea |
| LOD popping | A hard switch between detail levels is easy to see. A short fade hides it. | Performance | A tire moving away, switching hard vs fading | Rows | LODs and billboards shows the levels. New: the switch between them | Claude | idea |
| Off-screen culling | Items outside the view are skipped. Loose bounding boxes waste that. | Performance | A top-down view of the camera's view, with items drawn and skipped, and loose vs tight boxes | Views | Litter clusters merges items, which changes what can be skipped. New: skipping itself | Claude | idea |
| Texture memory per scene | Every texture set adds up. Shared textures keep a whole scene small. | Performance | A memory bar filling as items are added, shared textures vs one set per item | Views | GPU texture compression shrinks one texture. New: the whole scene | Claude | idea |
| Cull litter by size | Small litter can disappear sooner than large items. Players don't miss a bottle cap 40 m away. | Performance | A street of cans and wrappers with a cull distance by size, and draw calls | Views | Off-screen culling skips what's outside the view. New: skipping by size and distance | Research | idea |
| One picture for a far heap | A whole heap far away can be one baked picture that turns with the camera. | Performance | A heap of tires and crates as meshes vs one impostor, orbiting, with draw calls | Views | LODs and billboards swaps one item. New: a whole heap at once | Research | idea |
| Normal map or more triangles | A normal map isn't free. On some hardware a few more triangles cost less than a large normal map. | Performance | A crate with modeled bevels vs baked bevels, with triangles, texture memory and frame time | Views | Detail split rule says where detail goes. New: what each choice costs | Research | idea |
| Normal map strength | Overly strong normal maps look fake and plasticky. Subtle usually reads as more real. | Shading and materials | A strength slider on a dented can, from 0 to 3× | Views | Normal maps from high poly has no strength control. New: how much is too much | Owner | idea |
| Parallax for depth | A height map fakes depth on flat surfaces like grates, vents and tread, with no geometry. | Shading and materials | A vent texture with parallax toggled as the camera moves | Views | Normal maps from high poly changes shading only. New: depth that shifts with the view | Owner | idea |
| Specular shimmer | Thin, shiny details flicker at a distance. Rougher distant versions or filtered normals calm them. | Shading and materials | A chain-link fence shimmering vs fixed, the camera slowly pulling back | Rows | Mipmap-safe detail shows shimmer in label color. New: shimmer in highlights | Owner | idea |
| Color space per map | Color textures are sRGB; normal, roughness and AO maps are linear. Mixing them up quietly breaks shading. | Shading and materials | A toggle that loads the normal map in the wrong color space | Views and maps | Engine import check has a color map read as linear among its mistakes. New: the normal, roughness and AO maps | Owner | idea |
| Albedo value range | Real materials are never pure black or pure white. Keeping color values in a realistic range makes lighting look right. | Shading and materials | A checker that highlights out-of-range pixels on a texture in red | Views and maps | PBR material library lists values in use. New: a check for bad ones | Owner | idea |
| Anisotropic filtering | Textures on surfaces seen at a low angle (ground, tabletops) blur without it. | Shading and materials | An asphalt plane at a low camera angle with filtering on and off | Rows | Mipmap-safe detail covers distance. New: low angles | Owner | idea |
| Emissive details | Glowing parts (LEDs, neon, a TV screen) come from an emissive map, not extra lights. | Shading and materials | A neon sign switching between day and night | Views | Lighting rigs switches noon, dusk and night. New: parts that glow. An emissive map doesn't light what is around it, so the card should say so | Owner | idea |
| Glass without sorting pain | Overlapping transparent objects draw in the wrong order. Mostly-opaque glass tricks avoid it. | Shading and materials | A pile of bottles showing sorting errors vs the fixed version | Rows | PBR material library has a glass material. New: what happens when glass overlaps | Owner | idea |
| Thin plastic lets light through | Bags and bottles glow when lit from behind. An opaque material makes them look like painted metal. | Shading and materials | A plastic bag lit from behind, opaque vs translucent | Views | Double-sided planes shows both sides of a bag. New: light passing through | Claude | idea |
| Cutout edges at a distance | Cutout planes thin out and vanish as the texture shrinks. Keeping their coverage fixes it. | Shading and materials | A chain-link fence pulling back, edges fading vs kept | Rows | Cutout planes and Alpha overdraw cover saving and cost. New: what happens far away. Specular shimmer uses the same fence, so the two should not repeat each other | Claude | idea |
| Reflections need surroundings | Metal and glass look flat and dead with nothing around them to reflect. | Shading and materials | A spray can and a bottle with no environment, a plain one, and a junkyard one | Views | PBR material library shows the materials. New: what they reflect | Claude | idea |
| Wet trash | Wet surfaces get slightly darker and much shinier. | Shading and materials | The same item dry and wet, with a wetness slider | Views | **Overlap:** Environment-driven aging has a wetness slider. Could be part of it instead. New: wetness by itself | Claude | idea |
| Flipped green channel | Normal maps come in two conventions. Load the wrong one and dents become bumps. | Shading and materials | A dented can with the green channel flipped and correct, lit from above | Views | Standard tangent space covers tangent mismatch. New: the green channel | Research | idea |
| One color palette | Items share a muted color range so they look like one collection. | Style contract | A set in a shared range with one oversaturated item, then fixed | Rows | Grayscale value check compares light and dark. New: hue and saturation | Claude | idea |
| Even detail density | A cap shouldn't be more detailed per meter than a fridge. | Style contract | Three items colored by triangles per meter, uneven vs even | Rows | Texel density standard does this for texture. New: for triangles | Claude | idea |
| Exaggerate what matters | Tabs, caps and handles slightly oversized read better at game distance. | Style contract | A can with true-size vs enlarged key features, at 2, 10 and 30 m | Rows | Identifying features picks them out. New: sizing them up. Should note it bends real-world dimensions | Claude | idea |
| Bevel size by scale | Bevel width follows the item's size, so a cap and a crate catch light alike. | Style contract | A cap and a crate with one fixed bevel vs bevels scaled to size | Views | Single-chamfer bevels adds a bevel. New: how big it should be | Claude | idea |
| Detail nobody sees | Fine detail that disappears at game distance costs triangles and texture for nothing. | Style contract | An embossed can and a plain can at close-up and at game distance | Rows | Readable labels sizes print to read. New: detail that won't read at all | Research | idea |
| How low can a barrel go | The same barrel from 68 to 380 triangles looks almost the same at game distance. | Style contract | An oil drum at four budgets, close and at game distance, with the research's measured medians | Rows | Triangle budgets by size sets ranges. New: where more stops showing | Research | idea |
| Hinge pivots | Doors, lids and flaps need their pivot on the hinge, not the center, so they open correctly in-game. | Game readiness | A fridge door swinging from its center vs from its hinge | Views | Units and orientation sets one pivot per item. New: a pivot for each moving part | Owner | idea |
| Lightmap UVs | A second, non-overlapping UV layout so static lighting can be baked onto the asset. | Game readiness | A crate showing both UV layouts side by side, with a baked lightmap applied | Views and maps | Baked ambient occlusion already uses a second UV set behind the scenes. New: showing it, with a full lightmap | Owner | idea |
| Tone mapping and exposure | How the camera squeezes light into the screen changes every color. Bright parts clip to white without it. | Rendering and exports | One scene under no tone mapping, two kinds of tone mapping, and an exposure slider | Views | Lighting rigs changes the light. New: what the camera does with it | Claude | idea |
| Lighting in layers | Sun, then sky fill, then bounce light. Each layer has a job. | Rendering and exports | A junk pile lit one layer at a time | Views | Lighting rigs switches times of day. New: what each light does | Research | idea |
| Fog and grading for depth | Fog quiets far junk and a color grade ties the scene together, so near items read first. | Rendering and exports | A junk yard with fog and grading on and off | Views | Tone mapping and exposure handles brightness. New: depth and mood | Research | idea |
| Four variation patterns | Singletons, families, label-driven and modular items multiply differently. | Generation | One item per pattern, and how many versions each makes | Rows | Families by construction sorts by how items are made. New: sorts by how they multiply | Original list | idea |
| Archetypes × variation axes | Store rules, not rows: 5 can shapes × 2,000 labels × 6 crush states = 60,000 cans. | Generation | Shape, label and crush sliders, the running total, and a sample of cans drawn from it | Views | Generators as the product makes cans from seeds. New: counting a whole catalog | Original list | idea |
| Scattering litter | Pure random scatter clumps. Keeping a minimum distance, and checking the slope, looks like litter landed there. | Generation | Litter scattered randomly, with spacing, and with a slope limit | Views | Pile generation settles a heap. New: spreading it across ground | Research | idea |
| Clay review mode | Gray, material-free renders judge form without textures hiding weak shapes. | QA and pipeline | Strong and weak items, textured, then gray | Rows | Normal maps from high poly has a plain gray switch. New: a check across items | Original list | idea |
| Review at player eye height | Judge assets from a game camera, not a close-up orbit. | QA and pipeline | The same items in an orbit view and from 1.6 m, with a distance slider | Views | Showcase scene can be walked through. New: judging one item both ways | Original list | idea |
| Reads from every angle | Trash is seen from above, sideways and upside down, so check all views, not just the hero angle. | QA and pipeline | A six-view contact sheet of one item (front, back, sides, top, bottom) | Views | Hero angle finds the best view, Silhouette test scores outlines. New: checks every view | Owner | idea |

## Group changes

How this list groups cards differently from the site, agreed on 2026-12-01 for this list only. The site still has its 11 groups. Edit by hand, and delete a row once `site/strategies.js` matches it. `build-docs` says when. Where a whole group is renamed, the card is **All**.

| Card | Site group | Group here |
|---|---|---|
| **All** | Texturing and materials | Texturing |
| PBR material library | Texturing and materials | Shading and materials |
| Roughness carries the material | Texturing and materials | Shading and materials |
| Standard tangent space | Texturing and materials | Shading and materials |
| Count vertices, not triangles | Geometry technique | Performance |
| Shared materials | Game readiness | Performance |
| LODs and billboards | Game readiness | Performance |
| Litter clusters | Variants and weathering | Performance |
| GPU texture compression | Rendering and exports | Performance |
| Compressed meshes | Rendering and exports | Performance |

## Group order

The order of groups in this list, agreed on 2026-12-01: the most room for Field Guide demos first, then how much a group helps the library's specs. Edit by hand; `build-docs` sorts the counts and the built list to match. The site keeps its own order.

| Group | Field Guide demos | Library | Why |
|---|---|---|---|
| Texturing | High | High | Spec fields like label area and tint zones, and many visual comparisons |
| Variants and weathering | High | High | The library's adjustable settings, and wear and damage show well |
| Geometry technique | High | Medium | The core of low-poly modeling, easy to show before and after |
| Performance | High | Medium | Serves the library's budget goal, and every demo moves a number |
| Shading and materials | High | Low | Strong teaching, but mostly engine settings |
| Style contract | Medium | High | Sets the rules every spec follows |
| Game readiness | Medium | Medium | States, hinges and pivots show well; much of it is gameplay data |
| Rendering and exports | Medium | Low | Mostly presentation |
| Generation | Low | High | Specs and process more than pictures |
| Reference and sourcing | Low | High | Spec fields, little to show |
| QA and pipeline | Low | Low | Review tools fit; the rest is pipeline |
| Library and site | Low | Low | Outside the demo scope |
| Growth and markets | Low | Low | Outside the demo scope |

## When a demo is built

1. Move its title, line, group and example to `site/strategies.js` (under the site's own group, until the site is regrouped), and its layout to `site/app/layouts.js` (Views needs no entry).
2. Write `site/demos/<id>/demo.js`. See `building-examples.md`.
3. Delete its row above, then run `node tools/build-docs.mjs` and `node tools/build-pages.mjs`. It moves to the list below. `build-docs` names any row left behind.
4. Run `make-pictures` and `check` as usual.

A new idea is a new row. Keep it out of `strategies.js` until the demo exists, or the gallery gets a card that leads nowhere.

<!-- built: made by tools/build-docs.mjs -->

## Built (98)

Filled in from `site/strategies.js`, with the group changes above. Don't edit here. What each demo simplifies is in `demo-notes.md`.

### Texturing (11)

| Demo | Line | Layout |
|---|---|---|
| [Texel density standard](../site/demos/texel-density-standard/demo.js) | Same texture resolution per meter on every asset. | Rows |
| [Trim sheets and atlases](../site/demos/trim-sheets-and-atlases/demo.js) | Shared texture strips cover many items efficiently. | Views and maps |
| [Normal maps from high poly](../site/demos/normal-maps-from-high-poly/demo.js) | Fine detail comes from the bake, not triangles. | Views and maps |
| [Detail split rule](../site/demos/detail-split-rule/demo.js) | Outline in the mesh, bumps in normals, print in color. | Views |
| [Decals](../site/demos/decals/demo.js) | Labels, grime and stains layered on base materials. | Views |
| [Mipmap-safe detail](../site/demos/mipmap-safe-detail/demo.js) | Details stay readable as textures shrink. | Rows |
| [Channel-packed textures](../site/demos/channel-packed-textures/demo.js) | AO, roughness and metal in one RGB map. | Views and maps |
| [Curvature-based edge wear](../site/demos/curvature-based-edge-wear/demo.js) | Wear lands on rims and corners automatically. | Views and maps |
| [Shared UV layout per family](../site/demos/shared-uv-layout-per-family/demo.js) | A new brand is just a new label texture. | Views and maps |
| [Tint masks](../site/demos/tint-masks/demo.js) | One texture set, many colorways. | Views and maps |
| [UV seams on hard edges](../site/demos/uv-seams-on-hard-edges/demo.js) | Clean bakes and no extra vertices. | Rows |

### Variants and weathering (6)

| Demo | Line | Layout |
|---|---|---|
| [Damage post-pass](../site/demos/damage-post-pass/demo.js) | Seeded crush, dent, tear and rust after the base model. | Views |
| [Material-based damage](../site/demos/material-based-damage/demo.js) | Cardboard folds, metal crumples, glass shatters. | Views |
| [Damage where it happens](../site/demos/damage-where-it-happens/demo.js) | Rims dent, bottoms rust, the sun side fades. | Views |
| [Decay axis](../site/demos/decay-axis/demo.js) | An age value from new to ruined. | Rows |
| [States and pieces](../site/demos/states-and-pieces/demo.js) | Open and closed versions, pre-broken pieces. | Views |
| [Era as a parameter](../site/demos/era-as-a-parameter/demo.js) | Same generator, different decade. | Views |

### Geometry technique (9)

| Demo | Line | Layout |
|---|---|---|
| [Silhouette first](../site/demos/silhouette-first/demo.js) | Spend triangles on the outline, not flat faces. | Views |
| [No sliver triangles](../site/demos/no-sliver-triangles/demo.js) | Long thin triangles shade badly and render slowly. | Views |
| [Cutout planes](../site/demos/cutout-planes/demo.js) | Rings, wire and chain-link as alpha planes. | Views |
| [Double-sided planes](../site/demos/double-sided-planes/demo.js) | Paper and bags render from both sides. | Views |
| [No hidden faces](../site/demos/no-hidden-faces/demo.js) | Trash gets flipped, so bottoms are finished. | Views |
| [Baked ambient occlusion](../site/demos/baked-ambient-occlusion/demo.js) | Contact shading baked into the texture. | Views |
| [Wind mask](../site/demos/wind-mask/demo.js) | Vertex colors drive shader flutter on tarps and bags. | Views |
| [Deformable variant](../site/demos/deformable-variant/demo.js) | Even topology for items that crush in-game. | Views |
| [Grounding details](../site/demos/grounding-details/demo.js) | Contact shadow, slight sink, dirt ring. | Views |

### Performance (6)

| Demo | Line | Layout |
|---|---|---|
| [Count vertices, not triangles](../site/demos/count-vertices-not-triangles/demo.js) | Seams and hard edges split vertices; that's the real cost. | Views |
| [Litter clusters](../site/demos/litter-clusters/demo.js) | Tiny items merged into scatter patches. | Rows |
| [Shared materials](../site/demos/shared-materials/demo.js) | Fewer materials means fewer draw calls. | Views |
| [LODs and billboards](../site/demos/lods-and-billboards/demo.js) | Lighter stand-ins at a distance. | Rows |
| [GPU texture compression](../site/demos/gpu-texture-compression/demo.js) | KTX2 textures load faster and use less memory. | Views and maps |
| [Compressed meshes](../site/demos/compressed-meshes/demo.js) | Meshopt or Draco for the web. | Views |

### Shading and materials (3)

| Demo | Line | Layout |
|---|---|---|
| [PBR material library](../site/demos/pbr-material-library/demo.js) | Standard metal, plastic, cardboard and glass setups. | Views |
| [Roughness carries the material](../site/demos/roughness-carries-the-material/demo.js) | Roughness, more than color, sells what it's made of. | Rows |
| [Standard tangent space](../site/demos/standard-tangent-space/demo.js) | MikkTSpace so normal maps match in every engine. | Rows |

### Style contract (7)

| Demo | Line | Layout |
|---|---|---|
| [Triangle budgets by size](../site/demos/triangle-budgets-by-size/demo.js) | Tiny 50–150, small 150–500, medium 500–1,500. | Views |
| [Units and orientation](../site/demos/units-and-orientation/demo.js) | 1 unit = 1 m, Y-up, pivot at bottom center. | Rows |
| [Segment counts](../site/demos/segment-counts/demo.js) | 6 to 8 sides for small round things, 10 to 12 for medium. | Views |
| [Material budget per item](../site/demos/material-budget-per-item/demo.js) | One texture set, two or three material zones. | Views |
| [Hard and soft edges](../site/demos/hard-and-soft-edges/demo.js) | Split normals: round sides, crisp rims. | Views |
| [Single-chamfer bevels](../site/demos/single-chamfer-bevels/demo.js) | One small bevel catches a highlight. | Views |
| [Readable labels](../site/demos/readable-labels/demo.js) | Labels sized and contrasted to read at game distance. | Rows |

### Game readiness (9)

| Demo | Line | Layout |
|---|---|---|
| [Collision proxies](../site/demos/collision-proxies/demo.js) | A simple collision shape with every model. | Views |
| [Gameplay metadata](../site/demos/gameplay-metadata/demo.js) | Material, mass, flammable, breakable, sound. | Rows |
| [Weight distribution](../site/demos/weight-distribution/demo.js) | Real center of mass for tipping and rolling. | Views |
| [Rest poses](../site/demos/rest-poses/demo.js) | Stable lying orientations per item. | Views |
| [Salvage graph](../site/demos/salvage-graph/demo.js) | What each item scraps into, ready for crafting. | Views |
| [Containers](../site/demos/containers/demo.js) | Bins and boxes get an interior volume and opening. | Views |
| [Pile generation](../site/demos/pile-generation/demo.js) | Physics-settled heaps saved as new assets. | Scene |
| [Attach points](../site/demos/attach-points/demo.js) | Sockets: lid to bucket, bag to hook. | Views |
| [Companion ground kit](../site/demos/companion-ground-kit/demo.js) | Matching dirt, gravel, asphalt and sand. | Views and maps |

### Rendering and exports (6)

| Demo | Line | Layout |
|---|---|---|
| [Turntable thumbnails](../site/demos/turntable-thumbnails/demo.js) | Fixed camera and lights for every asset. | Views |
| [Hero angle](../site/demos/hero-angle/demo.js) | Each spec stores the angle it reads best from. | Views and maps |
| [GLB master export](../site/demos/glb-master-export/demo.js) | GLB alongside spec JSON and thumbnail. | View and spec |
| [Engine import check](../site/demos/engine-import-check/demo.js) | Auto-import into Godot, Unity, Unreal and Three.js. | Picker |
| [2D sprite renders](../site/demos/2d-sprite-renders/demo.js) | Optional angle renders for 2D games. | Views and maps |
| [Isometric presets](../site/demos/isometric-presets/demo.js) | Standard iso camera angles. | Rows |

### Generation (12)

| Demo | Line | Layout |
|---|---|---|
| [Generators, not one-offs](../site/demos/generators-not-one-offs/demo.js) | 30 to 50 parametric builders; the catalog is parameters plus variants. | Views |
| [Families by construction](../site/demos/families-by-construction/demo.js) | Lathe, extrude, sheet and assembly cover most trash. | Rows |
| [Spec as a recipe](../site/demos/spec-as-a-recipe/demo.js) | Specs read like `lathe(profile, 8) + crush(0.3)`. | View and spec |
| [Spec inheritance](../site/demos/spec-inheritance/demo.js) | Child specs override only what differs. | View and spec |
| [Shared parts library](../site/demos/shared-parts-library/demo.js) | Caps, nozzles, handles and tabs reused everywhere. | Rows |
| [Identifying features](../site/demos/identifying-features/demo.js) | The 2 to 3 features that make it recognizable. | Rows |
| [Seeded and deterministic](../site/demos/seeded-and-deterministic/demo.js) | Same seed, same model, every time. | Views |
| [Spec is the source of truth](../site/demos/spec-is-the-source-of-truth/demo.js) | GLB is just an export; regenerate anytime. | View and spec |
| [Golden set](../site/demos/golden-set/demo.js) | One approved exemplar per family. | Views |
| [Allowed operations only](../site/demos/allowed-operations-only/demo.js) | Extrude, inset, bevel, lathe, mirror. No booleans. | Rows |
| [Easiest families first](../site/demos/easiest-families-first/demo.js) | Lathe, then box, then sheet, then assembly. | Views |
| [Spec evolution](../site/demos/spec-evolution/demo.js) | Mutate a spec, score the results, keep the best. | Views |

### Reference and sourcing (4)

| Demo | Line | Layout |
|---|---|---|
| [Photo-to-spec](../site/demos/photo-to-spec/demo.js) | Photograph real trash; Claude writes the spec. | Page |
| [Real-world dimensions](../site/demos/real-world-dimensions/demo.js) | True sizes and their sources in every spec. | Views |
| [Field collection sets](../site/demos/field-collection-sets/demo.js) | Sets built from local reference photos. | Scene |
| [Era-accurate details](../site/demos/era-accurate-details/demo.js) | Period-correct can tops and closures. | Views |

### QA and pipeline (13)

| Demo | Line | Layout |
|---|---|---|
| [Automated gates](../site/demos/automated-gates/demo.js) | Budget, normals, pivot and size checked on build. | Picker |
| [Silhouette test](../site/demos/silhouette-test/demo.js) | An unrecognizable silhouette fails. | Rows |
| [Blind ID test](../site/demos/blind-id-test/demo.js) | Claude names the object without seeing the spec. | Steps |
| [Photo match test](../site/demos/photo-match-test/demo.js) | Render beside its reference photo, same angle. | Views |
| [Grayscale value check](../site/demos/grayscale-value-check/demo.js) | Items read by light and dark, not hue alone. | Rows |
| [Lighting rigs](../site/demos/lighting-rigs/demo.js) | Check under noon, dusk and night. | Views |
| [Lineup scene](../site/demos/lineup-scene/demo.js) | Everything in a row next to a human for scale. | Views and maps |
| [Golden-set regression](../site/demos/golden-set-regression/demo.js) | Re-render and diff after generator changes. | Rows |
| [Near-duplicate detection](../site/demos/near-duplicate-detection/demo.js) | Flag items that look too alike. | Picker |
| [Coverage tracking](../site/demos/coverage-tracking/demo.js) | Kitchen 40/120, yard 12/90. | Views |
| [Phone triage](../site/demos/phone-triage/demo.js) | Swipe to approve or reject batches. | Page |
| [Cost tracking](../site/demos/cost-tracking/demo.js) | Tokens spent per asset and family. | Data |
| [CI builds](../site/demos/ci-builds/demo.js) | Each commit rebuilds the library and site. | Steps |

### Library and site (7)

| Demo | Line | Layout |
|---|---|---|
| [Invented brands](../site/demos/invented-brands/demo.js) | Parody brands; no real trademarks. | Views and maps |
| [Catalog cards](../site/demos/catalog-cards/demo.js) | Era, where found, flavor text, rarity. | Page |
| [Per-asset versions](../site/demos/per-asset-versions/demo.js) | A version and changelog for every asset. | View and spec |
| [Themed sets](../site/demos/themed-sets/demo.js) | Gas station, motel room, beach cleanup. | Scene |
| [Viewer, search and API](../site/demos/viewer-search-and-api/demo.js) | 3D viewer, search, downloads, JSON endpoint. | Page |
| [One page per asset](../site/demos/one-page-per-asset/demo.js) | A description and alt text per asset, for search. | Page |
| [Trash builder](../site/demos/trash-builder/demo.js) | Drag sliders on a generator, download the result. | Views |

### Growth and markets (5)

| Demo | Line | Layout |
|---|---|---|
| [Generators as the product](../site/demos/generators-as-the-product/demo.js) | Games make trash at load time from seeds. | View and spec |
| [Synthetic AI training data](../site/demos/synthetic-ai-training-data/demo.js) | Labeled renders for litter-detection research. | Scene |
| [Spec pull requests](../site/demos/spec-pull-requests/demo.js) | Community specs, built and rendered by CI. | Steps |
| [Showcase scene](../site/demos/showcase-scene/demo.js) | A playable junkyard built from the library. | Scene |
| [Trash of the day](../site/demos/trash-of-the-day/demo.js) | One asset posted daily. | Page |

## Concept cards, no demo (2)

| Card | Line | Group |
|---|---|---|
| CC0 from day one | Public domain is what gets asset libraries adopted. | Library and site |
| Distribution beyond the site | itch.io, Godot Asset Library, Sketchfab. | Growth and markets |

<!-- /built -->
