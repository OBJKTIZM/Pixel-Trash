You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
Make a low-poly 3D model of a **ice bag**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: **60 to 120** triangles, and one texture of at most **1024** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.
---

Your object is the ice bag. It is one of a set of bags and wraps, all built at the same time by other builders,
and found together, so it should fit the others. The set is also a test, and your model has a job in it.

The test, from experiments/scout/objects.md. Bags blow in the wind, shift and crinkle; they are paper, plastic or see-through; and round, bulky bags cost a lot of triangles. What makes them differ:

| What changes | From | To |
|---|---|---|
| Material and light | Solid (paper) | Milky, clear, shiny (foil), full of holes (net) |
| Stiffness | Keeps sharp folds (paper) | Crinkles all over (film), crumples to facets (foil), stretches (net) |
| Pose | Flat | Crumpled, slumped, full, puffed with air, snagged |
| Motion | Lies still | Shifts when kicked, flutters in place, blows away |

Motion is the one that changes the mesh: what flaps needs points along it. What only gets kicked can be a solid lump.

Five ways to get the look without the triangles:

1. Crinkles in the bump map. The mesh carries only the outline and the big folds. The fine creases are a normal map (a second texture that tells the light where small bumps are), painted on a canvas like the colour. The field guide's detail split: outline in the mesh, bumps in normals, print in colour.
2. Flat shading for crumples. A few big flat-lit facets are the crumples.
3. Smooth shading for puff. A rough lump of few triangles, smooth-lit, reads round. Only the outline needs more.
4. Cutouts. Holes and ragged edges are transparent pixels, not mesh.
5. Motion kept with the model. A wind mask in the vertex colours says which parts are pinned and which flap. A second shape on the same mesh (a morph target) lets the game blend between two states. The game brings the wind; the model only carries the data.

And one question of light: clear film can draw in the wrong order where it overlaps, so a milky film that is mostly solid may be the safer choice.

Your model's job:

| Test | Objects | Target | What it shows |
|---|---|---|---|
| Crinkles in the bump map | produce bag, ice bag, resealable bag | 60 to 120 | How low a film bag goes before it stops reading |
| Two shapes | vacuum storage bag (flat, puffed), ice bag (flat, half-filled with air) | 100 to 200 | The game blending between states |
| Milky or clear | resealable bag (clear), ice bag (milky) | | Which film reads, and which draws wrong |

Your triangle target is below the usual range on purpose: it is the test. Meet it if you can; if you can't, say why in your notes. Spend triangles where the outline or the motion needs them, and let the textures do the rest.

The whole set:

| Object | Class | Target | Texture | Build to | As found | Shape note |
|---|---|---|---|---|---|---|
| paper shopping bag | medium | under 100 | 1024 | Standing, 305 wide, 180 deep, 430 mm tall | Slumped on one side where it got wet and dried, a split down one corner, the kraft darkened in a tide-marked stain, the store print faded, the top rolled over once | An open box of paper with a flat bottom; the sides crease in as a V. Hard edges at every fold, the panels between them flat or gently bowed. The split is a cutout |
| paper lunch bag | small | under 100 | 512 | Standing, 140 wide, 85 deep, 230 mm tall with its top rolled down | Top rolled down twice, crumpled, grease spots soaked through, a water stain up from the bottom, one side torn | A narrow paper box, V-creased sides, the top a thick rolled band. The crumples are big bent panels, not crinkle |
| produce bag | small | 60 to 120 | 512 | Lying, a loose lump about 250 long and 120 across, knotted at the neck | Empty, crumpled, milky and scuffed, dirt caught in the folds, torn where it came off the roll | A puffed body narrowing to a twisted neck and a small knot with two ears. The big folds in the mesh, every crinkle in the normal map. Wind mask: the knot pinned, the body free |
| produce bag take 2 | small | about 250 | 512 | As take 1 | As take 1 | As take 1, but its crinkles in the mesh, with no normal map. Same colour, same mask |
| resealable bag | small | 60 to 120 | 512 | Lying flat, 180 wide, 200 long | The zip half open, the film fogged and creased, a dried brown smear inside along the bottom, one corner torn | A flat pouch puffing a little in the middle; the zip a raised double ridge under the top edge. Clear film, see-through by alpha; creases in the normal map |
| ice bag | medium | 60 to 120 | 1024 | Lying, 330 wide, 550 long | Empty, torn open across the top, crumpled flat, the blue print faded, water spots and grit inside | A flat bag with a few big creases, the torn mouth ragged. Milky film, mostly solid. Second shape: the same mesh half-filled with air, rounded and lifting. The print on the near side only |
| snagged plastic shopping bag | small | 100 to 200 | 512 | Hanging, about 400 long from its snag, 300 across, the snag point at the top | Caught by one handle on a wire, the body hanging and half full of air, shredded into ribbons at the bottom, grey-white, sun-brittled, the print faded | One handle a loop round the snag; the body hangs from it, puffed. Ribbons at the bottom as cutouts on a few strips. Wind mask: the snag 0, rising to 1 at the ribbons' tips |
| shrink wrap | medium | 150 to 300 | 1024 | A tangle about 900 long, 400 wide, 150 mm tall | Cut off a pallet and dropped, grey with dirt, torn in strips, twisted to rope in places, leaves and grit caught in its folds | A long twisted rope opening into crumpled sheets at both ends and in the middle; layers painted where they overlap, torn edges as cutouts. Wind mask: the rope pinned, the sheets free |
| foil ball | small | 40 to 80 | 512 | A crumpled ball 65 mm across | Squashed flatter on one side, dull grey, dark grease and burn marks, a torn flap sticking out | A lumpy ball of big flat facets meeting at sharp creases, flat-shaded; no crinkle texture needed for the shape |
| foil tray | small | 80 to 150 | 512 | A takeout container, 220 long, 160 wide, 50 mm tall, no lid | One side crushed in, the rim bent up at a corner, the inside crusted with burnt dark food, dull and spotted grey | A shallow open pan with sloped sides and a flat rolled rim; the crushed side a few flat-shaded facets, the walls' ribs in the normal map |
| six-pack ring | small | 2 to 20 | 512 | Lying flat, 200 long, 130 wide | Two rings snapped open, one stretched, the plastic yellowed and dirty, scratched dull | One flat sheet with six rounded holes in two rows, the holes and the snapped gaps all cutouts. A few more triangles only if a snapped end curls up |
| mesh fruit bag | small | 40 to 80 | 512 | Lying, about 280 long, 120 across | Empty and stretched, tangled on itself, the label band at the top faded and torn, the clip still on, a dried leaf caught in the net | A limp, flattened, twisted sleeve of net, closed at the clip end; the net is cutouts, the label band and clip solid |
| vacuum storage bag | medium | 100 to 200 | 1024 | Lying, 800 long, 600 wide, 120 mm thick | Flat over a squashed duvet going mildewed, the film scuffed milky, the valve cap gone, the zip track split at one corner | A soft slab, the duvet's big folds in the mesh, the fine creases of film in the normal map; the valve a low disc, the zip a ridge along one end. Second shape: breathed back, puffed to about 220 mm |
| plastic wrap roll | small | under 100 | 512 | A box 300 long, 50 square at the ends | The lid flap torn half off, the box crushed in at one end and water-stained, the cutting strip rusted, the roll nearly used up, a crumpled tail of film hanging over the edge | One long box with a hinged lid along its length, hard edges; the roll shows through the open lid; the tail a short wrinkled ribbon of film |

How they fit:

The drink can is 66 mm across and 122 mm tall, for scale. They are found together blown against a fence, in a kitchen drawer, in a car's back seat, so they share a look: milky and greyed films, kraft gone dark and tide-marked, foil dulled to grey, print faded but each bag's colour still readable. Wear is sun-brittling, dirt in the creases, water stains and tears; rust only on metal (the wrap box's cutting strip).

- Biggest. The vacuum storage bag, then the shrink wrap's tangle and the ice bag, all over half a metre.
- Standing or hanging. The paper shopping bag and the snagged bag, both about 0.4 m, and the paper lunch bag.
- Lying flat. The resealable bag, the six-pack ring, the mesh fruit bag.
- In the hand. The plastic wrap roll, the foil tray, the produce bag. The foil ball is the smallest.

Standard answers to what builders usually have to settle:
- Size: build to the "Build to" size, in metres. Before you finish, check the size shoot.mjs prints against it;
  within about a tenth is right.
- State: build it as found, in the state the sheet gives. The sheet's sizes are for that state.
- One piece: the object alone. Nothing on the ground beside or under it (no spills, crumbs, puddles or pads):
  it will be picked up and thrown around in the game.
- Round parts: 12 sides is enough at arm's length. Spend spare triangles on rings that change the outline
  (a rim, a lip, a step), not on more sides.
- Print and words are invented: no real brand names or logos.
- Which way it stands: it rests the way the sheet's "as found" says; something lying down lies along X.
- The printed size is the box around the model. For something open, the box is not its closed size: build the
  real thing to size, then check the box is what that shape would give.
- Shape notes. Each object has one. Build what it describes as one form: a shared or lofted shape, a surface that bends from one part into the next. Two separate shapes pushed into each other is not what it means.
- Open, torn or crushed parts: build the whole object to size first, then open, tear or crush it. Never shrink or shorten the object to make an open part fit; the box grows instead.
- Many small repeated shapes (ribs, a grid of holes you can't see through, moulded print): paint them with
  light and shadow; model only the ones that change the outline.
- See-through grids (a crate's sides, a tray's floor): one surface whose texture has the holes as transparent
  pixels. A MeshStandardMaterial with alphaTest: 0.5 and side: THREE.DoubleSide, not transparent. Model the solid
  parts round it (posts, bands, rims) as geometry; the grid's bars are painted. Where you can't see through (a
  closed floor), paint the holes.
- Open containers: the inside shows. Give it its own surface, darker and grimier than the outside, and show the
  wall's thickness at the rim.
- Normal map on a canvas. Paint a grey height canvas (light is raised, dark is sunk), turn it into a normal map in code by comparing each pixel with its neighbours, and set it as the material's `normalMap` with `colorSpace` left as `THREE.NoColorSpace`. Crinkles are many short, sharp creases at every angle; folds are longer and softer. Set `normalScale` so they read at the near picture without looking like hammered metal.
- Hard and soft edges. Flat shading: `flatShading: true`, or each face its own points. Smooth: shared points and `computeVertexNormals()`. Both in one object (a paper bag's sharp folds between bowed panels): split the points along the folds only.
- Thin film and paper. One surface, `side: THREE.DoubleSide`, no thickness.
- Cutouts. The texture's alpha, `alphaTest: 0.5`, not `transparent`.
- See-through film. Clear: `transparent: true` with the alpha in the texture, about 0.3 to 0.5 in the open film and more where it's creased or dirty, and `depthWrite: false`. Milky: mostly solid, alpha 0.8 to 0.9 or none. Say in the notes if any part draws wrong from some angle.
- Wind mask. A `color` attribute on the geometry, its red channel from 0 (pinned) to 1 (flaps most), and the material without `vertexColors`, so it ships hidden, as the field guide's wind-mask demo does. The parts that flap need enough points along them to bend: put the triangles there.
- Second shape. `geometry.morphAttributes.position = [ ... ]`, the same points moved; the model loads in its first shape (influence 0).
- Paper that was wet. Tide-marked stains with darker rims, wrinkled where it dried, softened and torn at the wet edge, never flat clean kraft.
- Foil. Dull grey, not chrome: metalness about 0.6 to 0.8 and roughness about 0.5, smoother only in small streaks along creases; dark spots, white bloom, burnt food.
- Age and wear, the bar for this batch. The rusty oil drum is still the bar. Wear sits on each object's own colour, never a grey wash: the produce bag faintly green-white, the ice bag's print blue, the six-pack ring yellowed.
- Say what you did. The scout sheet adds a line: which of the five ways the model uses, where its triangles went, and whether it met its target.
- Age and wear, the bar for this batch. Everything here has lain outdoors for years. The bar is the library's rusty oil drum: no palm-sized area of it is one flat colour. But wear sits on the object's own colour, never a grey wash: its colour stays readable at a glance. Paint every surface in layers, in this order:
  1. The base colour, faded: paler where the sun hits, darker low down and inside, with broad soft blotches of fade and dirt.
  2. Fine grain all over: specks and fibres, 1 to 4 px, a little lighter and darker than the base, so no area reads as flat colour.
  3. Dirt where it collects: packed into creases and folds, along the lower edge and the side it lies on, inside.
  4. Broken edges: film sun-brittled and shredding into ragged edges, paper softened and fraying, foil torn.
  5. Stains: tide marks on paper with darker rims, grease spots soaked through, water spots on film, burnt food on foil.
  6. Scuffs and scratches: film scuffed milky in patches, foil scratched, paper rubbed pale at corners.
  7. Print faded, cracked and flaking all through, not only at one corner.
- Each material ages its own way. Film: chalky, brittle, crazed, shredding, dirt caught in its folds. Paper and card: wet and dried hard again, wrinkled, tide-marked, soft and torn at the wet edge. Foil: dull grey, dark spots, white bloom, burnt food. Steel (a cutting strip): rust from the teeth, by the usual rust answer.
- Damage in the mesh too: at least one tear, fold, crush or slump that changes the outline, as the as-found line asks.
- Check it against the bar: in the near picture, any palm-sized area that is one flat colour is not done.

How to work. These are mechanics only:
- Write your module to experiments/scout/ice-bag/model.js, from the repo root. Import three.js as `import * as THREE from "three"`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js". The stage's copy has only utils/ (BufferGeometryUtils, SkeletonUtils), loaders and exporters: no geometries/, so make rounded or convex shapes yourself.
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "ice bag"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/ice-bag-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model. If it has a wind mask or a second shape, it also saves -wind.png (six frames of a preview wind; with a second shape, blending to it) and -mask.png (red flaps, black stays put), and prints whether the GLB keeps them.
- When you're done, put your few lines, then the scout sheet, in experiments/scout/ice-bag/notes.md, and give the same as your final answer.
- Read and write nothing else. Not library/, not field-guide/, not experiments/spec-weight/, not any other folder in experiments/ (the tools' code included), and no other project on this computer. Don't search the web. Don't commit.
- Don't use real brand names or logos; invent any printing.

The scout sheet, under your few lines, six short labelled lines:
- Silhouette: what makes it read as a ice bag from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds of ice bag you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Ways: which of the five ways it uses, where its triangles went, and whether it met its target.
- Change: what you would change with more time.
