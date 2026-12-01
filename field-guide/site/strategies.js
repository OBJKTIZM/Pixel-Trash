/* Pixel Trash strategy list: the single source of truth.
   Each group: {k: id, n: name, items: [[title, one-line description, kind, example to build], ...]}
   kind: model | texture | render | spec | diagram | page | data | note
   Card ids are slugs of the titles, so renaming a title changes its id.
   After editing, run: node tools/build-docs.mjs */
window.STRATEGIES = [
 {k:"gen", n:"Generation", items:[
  ["Generators, not one-offs","30 to 50 parametric builders; the catalog is parameters plus variants.","model","One can generator, three parameter sets"],
  ["Families by construction","Lathe, extrude, sheet and assembly cover most trash.","model","One item per family"],
  ["Spec as a recipe","Specs read like `lathe(profile, 8) + crush(0.3)`.","spec","Recipe text beside its model"],
  ["Spec inheritance","Child specs override only what differs.","spec","Soda can parent, energy drink child"],
  ["Shared parts library","Caps, nozzles, handles and tabs reused everywhere.","model","A labeled parts tray"],
  ["Identifying features","The 2 to 3 features that make it recognizable.","render","Spray can with key features called out"],
  ["Seeded and deterministic","Same seed, same model, every time.","model","Seed slider with repeatable variants"],
  ["Spec is the source of truth","GLB is just an export; regenerate anytime.","spec","Edit a field, the model rebuilds"],
  ["Golden set","One approved exemplar per family.","render","A shelf of exemplars"],
  ["Allowed operations only","Extrude, inset, bevel, lathe, mirror. No booleans.","model","Boolean hole vs inset, wireframes"],
  ["Easiest families first","Lathe, then box, then sheet, then assembly.","diagram","Build-order ladder"],
  ["Spec evolution","Mutate a spec, score the results, keep the best.","render","Six mutations with scores"]
 ]},
 {k:"style", n:"Style contract", items:[
  ["Triangle budgets by size","Tiny 50–150, small 150–500, medium 500–1,500.","model","Cap, bottle and crate at budget"],
  ["Units and orientation","1 unit = 1 m, Y-up, pivot at bottom center.","model","Can on a 1 m grid with pivot"],
  ["Segment counts","6 to 8 sides for small round things, 10 to 12 for medium.","model","One can at 5 to 24 segments"],
  ["Material budget per item","One texture set, two or three material zones.","render","Lean vs over-split materials"],
  ["Hard and soft edges","Split normals: round sides, crisp rims.","model","Smooth vs flat vs split normals"],
  ["Single-chamfer bevels","One small bevel catches a highlight.","model","Crate with and without a bevel"],
  ["Readable labels","Labels sized and contrasted to read at game distance.","render","One label at 2, 10 and 30 m"]
 ]},
 {k:"tex", n:"Texturing and materials", items:[
  ["Texel density standard","Same texture resolution per meter on every asset.","texture","Checker map across three assets"],
  ["PBR material library","Standard metal, plastic, cardboard and glass setups.","render","Material spheres per type"],
  ["Trim sheets and atlases","Shared texture strips cover many items efficiently.","texture","One trim sheet on five items"],
  ["Normal maps from high poly","Fine detail comes from the bake, not triangles.","model","High poly, low poly, baked result"],
  ["Detail split rule","Outline in the mesh, bumps in normals, print in color.","model","Can color-coded by where detail lives"],
  ["Decals","Labels, grime and stains layered on base materials.","render","Clean crate, then decals added"],
  ["Mipmap-safe detail","Details stay readable as textures shrink.","texture","One label across mip levels"],
  ["Channel-packed textures","AO, roughness and metal in one RGB map.","texture","Three maps and the packed result"],
  ["Roughness carries the material","Roughness, more than color, sells what it's made of.","render","One object, only roughness changes"],
  ["Curvature-based edge wear","Wear lands on rims and corners automatically.","texture","Curvature map and resulting wear"],
  ["Shared UV layout per family","A new brand is just a new label texture.","model","One can wearing five labels"],
  ["Tint masks","One texture set, many colorways.","model","A bucket in six colors"],
  ["UV seams on hard edges","Clean bakes and no extra vertices.","model","Aligned vs random seams"],
  ["Standard tangent space","MikkTSpace so normal maps match in every engine.","render","Correct vs mismatched tangents"]
 ]},
 {k:"geo", n:"Geometry technique", items:[
  ["Silhouette first","Spend triangles on the outline, not flat faces.","model","Detail on outline vs on faces"],
  ["Count vertices, not triangles","Seams and hard edges split vertices; that's the real cost.","model","Same crate, two vertex counts"],
  ["No sliver triangles","Long thin triangles shade badly and render slowly.","model","Slivers in red, then fixed"],
  ["Cutout planes","Rings, wire and chain-link as alpha planes.","model","Six-pack rings: plane vs mesh"],
  ["Double-sided planes","Paper and bags render from both sides.","model","Newspaper seen from behind"],
  ["No hidden faces","Trash gets flipped, so bottoms are finished.","model","Flipped box with and without bottom"],
  ["Baked ambient occlusion","Contact shading baked into the texture.","model","Crate pile with and without AO"],
  ["Wind mask","Vertex colors drive shader flutter on tarps and bags.","model","Tarp flapping, mask shown"],
  ["Deformable variant","Even topology for items that crush in-game.","model","Sparse vs even can, crushed"],
  ["Grounding details","Contact shadow, slight sink, dirt ring.","render","Floating vs grounded tire"]
 ]},
 {k:"var", n:"Variants and weathering", items:[
  ["Damage post-pass","Seeded crush, dent, tear and rust after the base model.","model","One can, five damage states"],
  ["Material-based damage","Cardboard folds, metal crumples, glass shatters.","model","One damage per material"],
  ["Damage where it happens","Rims dent, bottoms rust, the sun side fades.","render","Bucket damage heat map"],
  ["Decay axis","An age value from new to ruined.","model","Chip bag with an age slider"],
  ["States and pieces","Open and closed versions, pre-broken pieces.","model","Bottle to shards"],
  ["Era as a parameter","Same generator, different decade.","model","One can across four decades"],
  ["Litter clusters","Tiny items merged into scatter patches.","model","A litter patch as one mesh"]
 ]},
 {k:"game", n:"Game readiness", items:[
  ["Collision proxies","A simple collision shape with every model.","model","Cart with its hull overlaid"],
  ["Gameplay metadata","Material, mass, flammable, breakable, sound.","spec","Microwave metadata block"],
  ["Weight distribution","Real center of mass for tipping and rolling.","model","Spray can tipping"],
  ["Rest poses","Stable lying orientations per item.","model","Bottle in three rest poses"],
  ["Salvage graph","What each item scraps into, ready for crafting.","diagram","Microwave to metal, glass, wire"],
  ["Containers","Bins and boxes get an interior volume and opening.","model","Bin with items inside"],
  ["Pile generation","Physics-settled heaps saved as new assets.","model","Forty items settle into a heap"],
  ["Attach points","Sockets: lid to bucket, bag to hook.","model","Lid snapping onto a bucket"],
  ["Shared materials","Fewer materials means fewer draw calls.","data","Draw calls: shared vs unique"],
  ["LODs and billboards","Lighter stand-ins at a distance.","model","Tire LODs by camera distance"],
  ["Companion ground kit","Matching dirt, gravel, asphalt and sand.","texture","Four tiling ground materials"]
 ]},
 {k:"qa", n:"QA and pipeline", items:[
  ["Automated gates","Budget, normals, pivot and size checked on build.","data","Gate report for one asset"],
  ["Silhouette test","An unrecognizable silhouette fails.","render","32 px silhouettes, pass and fail"],
  ["Blind ID test","Claude names the object without seeing the spec.","render","Render, blind guess and score"],
  ["Photo match test","Render beside its reference photo, same angle.","render","Spray can vs its photo"],
  ["Grayscale value check","Items read by light and dark, not hue alone.","render","A set in color and in gray"],
  ["Lighting rigs","Check under noon, dusk and night.","render","One item, three rigs"],
  ["Lineup scene","Everything in a row next to a human for scale.","render","Twenty items lined up"],
  ["Golden-set regression","Re-render and diff after generator changes.","render","Before/after diff"],
  ["Near-duplicate detection","Flag items that look too alike.","data","Two items and their similarity"],
  ["Coverage tracking","Kitchen 40/120, yard 12/90.","data","Coverage bars per category"],
  ["Phone triage","Swipe to approve or reject batches.","page","Swipe review mock"],
  ["Cost tracking","Tokens spent per asset and family.","data","Cost per family"],
  ["CI builds","Each commit rebuilds the library and site.","diagram","Commit to publish flow"]
 ]},
 {k:"out", n:"Rendering and exports", items:[
  ["Turntable thumbnails","Fixed camera and lights for every asset.","render","A looping turntable"],
  ["Hero angle","Each spec stores the angle it reads best from.","render","Default vs hero angle"],
  ["GLB master export","GLB alongside spec JSON and thumbnail.","spec","One asset's file set"],
  ["GPU texture compression","KTX2 textures load faster and use less memory.","data","PNG vs KTX2 size and memory"],
  ["Engine import check","Auto-import into Godot, Unity, Unreal and Three.js.","render","One asset in four engines"],
  ["2D sprite renders","Optional angle renders for 2D games.","texture","An 8-angle sheet"],
  ["Isometric presets","Standard iso camera angles.","render","An item at 2:1 iso"],
  ["Compressed meshes","Meshopt or Draco for the web.","data","Raw vs meshopt vs Draco"]
 ]},
 {k:"ref", n:"Reference and sourcing", items:[
  ["Photo-to-spec","Photograph real trash; Claude writes the spec.","page","Photo in, spec out"],
  ["Real-world dimensions","True sizes and their sources in every spec.","spec","12 oz can with its source"],
  ["Field collection sets","Sets built from local reference photos.","render","Beach junk lineup"],
  ["Era-accurate details","Period-correct can tops and closures.","model","Can tops across eras"]
 ]},
 {k:"lib", n:"Library and site", items:[
  ["CC0 from day one","Public domain is what gets asset libraries adopted.","note",""],
  ["Invented brands","Parody brands; no real trademarks.","texture","Three parody labels"],
  ["Catalog cards","Era, where found, flavor text, rarity.","page","One catalog card"],
  ["Per-asset versions","A version and changelog for every asset.","spec","One changelog"],
  ["Themed sets","Gas station, motel room, beach cleanup.","render","A themed set cover"],
  ["Viewer, search and API","3D viewer, search, downloads, JSON endpoint.","page","Item page mock"],
  ["One page per asset","A description and alt text per asset, for search.","page","Asset page mock"],
  ["Trash builder","Drag sliders on a generator, download the result.","page","Sliders driving a can"]
 ]},
 {k:"grow", n:"Growth and markets", items:[
  ["Generators as the product","Games make trash at load time from seeds.","spec","`pixeltrash.can({seed, era})`"],
  ["Synthetic AI training data","Labeled renders for litter-detection research.","render","Render with labeled boxes"],
  ["Distribution beyond the site","itch.io, Godot Asset Library, Sketchfab.","note",""],
  ["Spec pull requests","Community specs, built and rendered by CI.","diagram","PR to rendered preview"],
  ["Showcase scene","A playable junkyard built from the library.","page","Showcase mock"],
  ["Trash of the day","One asset posted daily.","page","Daily post mock"]
 ]}
];
