You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
Make a low-poly 3D model of a **watermelon rind**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: **100 to 300** triangles, and one texture of at most **512** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.
---

Your object is the watermelon rind. It is one of a set of food scraps, all built at the same time by other builders,
and found together, so it should fit the others. The whole set, from experiments/scout/objects.md:

| Object | Class | Triangles | Texture | Build to | As found | Shape note |
|---|---|---|---|---|---|---|
| apple core | small | 100 to 300 | 512 | 80 mm tall, 55 across the ends, 25 at the waist, lying on its side | Every bitten face browned to rust-brown, the flesh shrivelled and pulled in, the skin left at the ends wrinkled and dull, white mould fuzz in the seed cavity, grit on the side it lies on | One waisted form: the bitten faces scoop in from two caps of skin, their edges scalloped by teeth; the seed cavity opens on one side, dark seeds in it; the stalk at one end, the dried calyx at the other |
| banana peel | small | 100 to 300 | 512 | Lying, 190 long, its strips spread 150 across, 40 tall at the stalk | Nearly black, yellow-brown only in streaks along the ridges, the strips limp and curling at their tips, the inside grey-brown and stringy, wet-glossy where it touches the ground | One peel: three or four strips split from the stalk end and fall open, each a curved trough that flattens as it reaches the ground; outside and inside two surfaces a hair apart |
| pizza slice | small | 100 to 300 | 512 | 200 long, 140 across the crust, 25 mm tall | Half eaten from the point, the cheese dried leathery and cracked, one pepperoni curled up, the crust hard and pale, blue-green mould growing from the bitten end | One wedge that droops a little: the crust a rounded bead along the wide end, the topping a thin layer dripping over the edges, the bitten end ragged |
| bread loaf | small | 100 to 300 | 512 | The last half of a sliced loaf, 150 long, 110 wide, 110 tall | Stale, the crust dulled and cracked, the cut face dry and grey, round colonies of blue-green and white mould, one top corner gnawed | One loaf end: a domed top over straight sides, the heel's crust wrapping round the far end; the cut face flat, the slices' lines painted |
| chicken bone | small | 100 to 300 | 512 | A drumstick bone, 120 long, its knobs 25 across | Picked nearly clean, dried brown meat and gristle left at the big knob, the shaft greyed, the small knob gnawed open, grit stuck on | One shaft flaring into two knuckles, one bigger; the thin second bone lies along the shaft, joined at its ends |
| corn cob | small | 100 to 300 | 512 | 170 long, 35 across, lying | Eaten, the cob's rows of empty sockets, a few wrinkled kernels left at one end, browning and blotched with black mould, the stem snapped | One tapering cylinder: the grid of sockets painted, the ends modelled, the snapped stem fibrous |
| eggshell | tiny | 20 to 100 | 128 | Half a shell, 45 across, 40 tall, tipped on its side | Cracked to a jagged rim, brown-speckled and dirty, a dried yellow stain inside, crushed in on one side | One thin cup with a jagged rim; inside and outside two surfaces a hair apart |
| orange peel | small | 100 to 300 | 512 | A peel taken off in one spiral, 120 across, 50 tall, lying | Dried hard and curled tight, dull brown-orange, the pith yellowed, a patch of green mould, dirt in the creases | One long strip curling in a loose spiral; the outside dimpled (painted), the pith a thick pale inner side |
| watermelon rind | small | 100 to 300 | 512 | A wedge's rind, 260 along the arc, 90 from curve to cut, 50 thick, lying | Eaten to the white, the pink left as a faded line, the green skin dull and stained, the cut faces yellow-brown and soft, a few black seeds stuck on | One crescent: the striped skin round the curve, a thick pale band inside it, the eaten face scooped and ragged |
| french fries | small | 100 to 300 | 512 | A clump of eight to ten, 110 long, 60 wide, 30 tall | Cold and limp, stuck together, grey-yellow, two burnt brown, a dull skin of dried grease | One clump: the fries bend and lie over each other as one mass, square in section, not loose sticks |
| hamburger | small | 100 to 300 | 512 | 100 across, 60 tall | Half eaten, the bun dry and its top slid aside, the patty grey-brown, a limp lettuce leaf and a hardened cheese slice hanging over the edge, green mould on the bun's cut | One squeezed stack: the bun's two domes pressing the patty, the layers slid off true; the bite a ragged scallop through every layer |
| coffee grounds | small | 100 to 300 | 512 | A spent filter's load, 100 across, 60 tall, slumped | The paper filter torn and stained brown, the grounds packed in it drying paler and cracked on top, white-green mould on the crust | One cone of pleated filter paper, slumped and torn, holding a dark dome of grounds |
| potato | small | 100 to 300 | 512 | 110 long, 70 wide, 60 tall | Old and soft, wrinkled, green patches, long pale sprouts, a dark rotten patch underneath, dirt in the eyes | One lumpy oval with shallow eyes; four or five thin pale sprouts curl up out of the eyes |
| fish bones | small | 100 to 300 | 512 | A cooked fish's frame, 230 long, 70 tall at the head, lying | Head and tail left, the spine and ribs bare, dried and yellowed, skin and dark flesh stuck at the head, the eye gone | One spine from head to tail; ribs curve down from it in a comb, painted where thin, modelled where they make the outline; the head and tail flat solid forms |
| rotten fruit | small | 100 to 300 | 512 | A tomato, 70 across, collapsed to 45 tall | Collapsing on one side, the skin wrinkled and dull dark red going brown, split and weeping, grey fuzzy mould along the split, flattened where it rests | One sagging dome, lopsided, its base flattened; the split a dark crease; the dried green calyx on top |

How they fit:

The drink can is 66 mm across and 122 mm tall, for scale. They are found together on a tipped-over kitchen bin's floor, at the bottom of a dumpster, at the edge of a camp's fire, so they share a look: food colours gone dull and brown, nothing bright or fresh; bones and shells yellowed cream and grey; mould in white, grey-green, blue-green and black; dark wet stains where they lay. No surface is clean.

- Longest. The watermelon rind, then the fish bones, the pizza slice and the banana peel, all about 0.2 m.
- In the hand. The bread loaf, the potato, the corn cob, the chicken bone, the orange peel, the french fries, the coffee grounds.
- Round and small. The hamburger, the apple core and the rotten fruit, all under 0.1 m.
- Smallest. The eggshell, the one tiny object.

Standard answers to what builders usually have to settle:
- Size: build to the "Build to" size, in metres. Before you finish, check the size shoot.mjs prints against it;
  within about a tenth is right.
- State: build it as found, in the state the sheet gives. The sheet's sizes are for that state.
- One piece: the object alone. Nothing on the ground beside or under it (no spills, crumbs, puddles or pads):
  it will be picked up and thrown around in the game.
- Round parts: 12 sides is enough at arm's length. Spend spare triangles on rings that change the outline
  (a rim, a lip, a step), not on more sides.
- Thin parts, under about 2 mm: one surface drawn from both sides (side: THREE.DoubleSide) is fine. Give an
  edge real thickness only where it shows in the outline. If the two sides must look different, use two
  surfaces a hair apart.
- Print and words are invented: no real brand names or logos.
- Which way it stands: it rests the way the sheet's "as found" says; something lying down lies along X.
- The printed size is the box around the model. For something open, the box is not its closed size: build the
  real thing to size, then check the box is what that shape would give.
- Shape notes. Each object has one. Build what it describes as one form: a shared or lofted shape, a surface that bends from one part into the next. Two separate shapes pushed into each other is not what it means.
- Bitten, torn, open or crushed parts: build the whole object to size first, then open, tear or crush it. Never shrink or shorten the object to make an open part fit; the box grows instead.
- Many small repeated shapes (kernel sockets, pores, seeds, fine ribs): paint them with light and shadow;
  model only the ones that change the outline.
- Open containers: the inside shows. Give it its own surface, darker and grimier than the outside, and show the
  wall's thickness at the rim.
- Age and wear for food, the bar for this batch. The bar is still the library's rusty oil drum: as much going on in the surface. The pack's scraps are what it must not look like, one clean flat colour each. Paint every surface in layers, in this order:
  1. The base colour, past fresh: duller, browner, yellowed. Never the bright colour of new food.
  2. Fine grain all over: pores, fibres, seeds, specks, 1 to 4 px, so no area reads as flat colour.
  3. Browning and bruising: soft brown patches growing from every cut, bitten and touching face, darkest at the heart.
  4. Mould where it's damp: clusters of fuzzy spots in white, grey-green, blue-green and black, growing out from cuts and from where it touches the ground. Paint them with many small dabs, soft-edged. Make the biggest blooms real bumps.
  5. Drying: cut edges and thin parts darken, curl and shrivel. Make the big wrinkles in the mesh and paint the fine ones.
  6. Dirt: grit and dust stuck to the underside and low edges, and a dark wet line where it lay.
  7. Bites and gnawing: tooth scallops on bitten edges; on bones, gnaw scratches and tooth pits.
- Each material ages its own way. Fruit flesh: browns from the cut, goes soft, then wrinkles. Peel and skin: blackens (banana), leathers and curls (orange), dulls and wrinkles (apple, tomato). Bread: the crust dulls and cracks, mould grows in round colonies with pale rims. Cooked meat: grey-brown, fat yellowed, dried dark at the edges. Bone: gristle dried brown, the bone greyed, cracked ends. Shell: dirty, crazed, stained inside. Paper: brown-stained, soft and torn where wet.
- Wet and dry. Rot and grease are a little glossy, and dried parts are matte. Two materials are fine, a matte one and a wet one. Otherwise keep it matte and paint small highlights on the wet parts.
- Soft forms: no perfect spheres or cylinders. Food is lumpy and sags toward the ground, flattened where it rests.
- Layered food (hamburger, pizza): one squeezed form, the layers slid and drooping, not separate discs stacked.
- Cut and bitten faces: show the inside's own colour and grain, with a thin band of skin or crust at the edge.
- Damage in the mesh too: at least one bite, collapse, curl or crack that changes the outline, as the as-found line asks.
- Check it against the bar: in the near picture, any patch the size of a thumbnail that is one flat colour is not done.

How to work. These are mechanics only:
- Write your module to experiments/scout/watermelon-rind/model.js, from the repo root. Import three.js as `import * as THREE from "three"`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js". The stage's copy has only utils/ (BufferGeometryUtils, SkeletonUtils), loaders and exporters: no geometries/, so make rounded or convex shapes yourself.
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "watermelon rind"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/watermelon-rind-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model.
- When you're done, put your few lines, then the scout sheet, in experiments/scout/watermelon-rind/notes.md, and give the same as your final answer.
- Read and write nothing else. Not library/, not field-guide/, not experiments/spec-weight/, not any other folder in experiments/ (the tools' code included), and no other project on this computer. Don't search the web. Don't commit.
- Don't use real brand names or logos; invent any printing.

The scout sheet, under your few lines, five short labelled lines:
- Silhouette: what makes it read as a watermelon rind from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds of watermelon rind you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Change: what you would change with more time.
