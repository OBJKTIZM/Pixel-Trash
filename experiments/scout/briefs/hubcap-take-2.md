You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
Make a low-poly 3D model of a **hubcap**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: **300 to 800** triangles, and one texture of at most **1024** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.
---

This is a second take. The first take is in experiments/scout/hubcap/ (model.js and notes.md) and its
pictures are experiments/scout/models/hubcap-*.png. Look at them first. You may start from its code or
write new code. Leave the first take's files as they are.

The owner's note on the first take: "It was built before the set's shape notes and the wear bar. Build it again to fit the wheels set: the 15 inch steel rim's cover, aged as the bar asks."

Your object is the hubcap take 2. It is one of a set of wheels, tires and their parts, all built at the same time by other builders,
and found together, so it should fit the others. The whole set, from experiments/scout/objects.md:

| Object | Class | Triangles | Texture | Build to | As found | Shape note |
|---|---|---|---|---|---|---|
| car tire | medium | 300 to 800 | 1024 | A passenger tire, 205/55R16: 632 across, 205 tall lying flat, the hole 406 | Lying flat, dusty and sun-chalked, the sidewalls crazed with fine cracks, the tread worn bald on one side, a bubble bulging from the upper sidewall, a cut showing the cords | One spun ring: the tread band with rounded shoulders, sidewalls that bulge out then curl in to the beads at the hole; the tread pattern in the normal map |
| truck tire | medium | 300 to 800 | 1024 | A semi's drive tire, 295/75R22.5: 1,014 across, 298 tall lying flat, the hole 572 | Lying flat, a retread cap half peeled off and curling away from the casing, deep blocky drive tread worn low, cracked, mud packed in the grooves | A tall square-shouldered ring, the sidewalls nearly straight; the shoulder blocks step the outline; the peeled cap its own thick strip lifting off the tread |
| tractor tire | large | 500 to 1,500 | 2048 | A rear tractor tire, 18.4-38: 1,750 across, 470 tall lying flat, the hole 965 | Lying flat, sun-cracked deep, the lugs worn round at their tips, dried dirt and grass packed between them, one sidewall split showing the cords | A round-crowned ring carrying big chevron lugs that stand 40 mm proud, angled in a V, each wrapping onto the shoulder; the lugs are mesh, they make the outline |
| motorcycle tire | medium | 300 to 800 | 1024 | A street rear, 130/90-16: 640 across, 130 tall lying flat, the hole 406 | Lying flat, the crown worn flat down the middle, the sidewalls cracked and faded, grit in the grooves | A narrow ring whose tread is a round crown, almost a half circle in section, running down into short sidewalls; slanted grooves in the normal map |
| bicycle tire | medium | 300 to 800 | 1024 | A mountain bike tire, 26 by 2.1: 667 across, 54 tall lying flat, the hole 550 | Lying flat but kinked: off its rim it has gone out of round, one side folded into a wave; tan sidewalls stained grey, the knobs worn off on top | A thin round-section ring, a tube more than a tire, with small knobs; floppy, so the ring wanders up and down |
| steel rim | medium | 300 to 800 | 1024 | A 15 by 6 inch steel wheel: 415 across the flanges, 180 tall lying flat | Lying flat, face up, black paint chipped and blistered, rust heavy on the bead seats and round the lug holes, one flange bent | A pressed steel barrel with a flange each end, a dished centre disc welded inside, five lug holes round a centre bore and round vent holes between; the holes go through |
| alloy rim | medium | 400 to 1,000 | 1024 | A 17 by 7 inch five-spoke alloy wheel: 470 across the flanges, 205 tall lying flat | Lying face up, the clear coat peeling into milky patches, white powdery corrosion, curb rash along the flange, brake dust baked brown-black at the centre, one spoke cracked | A cast barrel whose front flange flows into five spokes that run down into the hub; the spokes are mesh, the gaps open |
| hubcap take 2 | medium | 300 to 800 | 1024 | A 15 inch pressed steel wheel cover: 388 across, 80 tall, lying face up | Its chrome gone dull and hazed, rust at the rim and in the vents, dented, the rim bent up where it was struck, the retaining clips rusted | A shallow spun dish, its rim rolled, a raised ring, vents between ribs, a dome at the centre |
| wheel with tire | medium | 400 to 1,000 | 1024 | A car wheel, a 195/65R15 tire on the 15 inch steel rim: 634 across, 195 wide, standing on its tread | Standing up, the tire flat: squashed 40 mm at the bottom, its sidewalls bulging out there; the rim rusty black, the tire cracked and dusty | The tire and rim as one wheel: the tire's beads seat on the rim's flanges; the flat spot is the tire's ring pushed up from the ground, the rim untouched |
| trailer wheel | medium | 400 to 1,000 | 1024 | A utility trailer wheel, 4.80-12 on a 12 inch rim: 525 across, 122 tall lying flat | Lying flat, the tire dry-rotted, cracks all over its sidewalls, its plain rib tread barely used; the rim painted white, flaking to rust | A small fat bias tire on a small pressed rim with four lug holes; the rim's centre sits proud of the tire's face |
| inner tube | medium | 300 to 800 | 1024 | A car's inner tube, for a 15 inch tire: about 620 across, 90 tall half flat | Half flat and slumped, wrinkled where it sags, two red patches glued on, a valve stem sticking up from the inside of the ring | A soft torus gone limp: its section a flattened oval, lower on one side; the valve stem a short rubber stalk |
| tire chain | medium | 300 to 800 | 1024 | A car's snow chain, heaped on the ground: about 650 by 500, 80 tall | Rusted solid, lying in a loose tangle, the two side chains looping round, the cross chains between them, a hook at one end | A ladder of chain: two side chains with cross chains between them, laid in loose loops and overlapping; the links are cutouts on thin strips, the strips follow the loops |
| wheel chock | small | 100 to 300 | 512 | A rubber wheel chock, 250 long, 150 wide, 130 tall | Black rubber gone grey, a chewed corner, its yellow stripe worn, a frayed rope tied through its eyelet | A wedge whose sloped face is curved to fit a tire, ribbed underneath, a cast eyelet at the tall end |

How they fit:

The drink can is 66 mm across and 122 mm tall, for scale. They are found together in the yard of a dead tire shop: tires heaped by the fence, rims stacked by the wall, everything years out in sun and rain. They share a look: rubber black to charcoal, chalky where the sun hit, dust caught in every groove; steel painted black or white, chipped and rusting from every edge; alloy grey gone milky and white with corrosion. No surface is clean, and nothing is a flat grey.

- What fits what. The car tire's hole (406) is a 16 inch rim's. The steel rim, the hubcap and the wheel with tire are 15 inch and fit each other: the hubcap covers that rim's face. The alloy rim is 17 inch. The inner tube fits a 15 inch tire. The tire chain fits a car tire.
- Huge. The tractor tire, 1.75 m across, by far the largest.
- Big. The truck tire, a metre across.
- Car size. The car, motorcycle and bicycle tires, the wheel with tire and the inner tube, about 0.6 to 0.67 m.
- Small. The rims, the hubcap, the trailer wheel and the tire chain, 0.4 to 0.65 m.
- Tiny. The wheel chock.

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
- Print on a round band: lay it out as a straight strip, and draw the art at the band's real proportions so it
  isn't stretched.
- Clear plastic and glass: prefer opaque white, black or pale colours. If it must be clear, use one surface,
  transparent, with depthWrite off. Print on a see-through or open surface gets a plain back, so it doesn't
  show backwards from behind.
- Print and words are invented: no real brand names or logos.
- Which way it lies: a loose tire, rim, tube or chain lies flat on the ground, its axle upright (Y), as the sheet's "as found" says. The wheel with tire stands on its tread, its axle along Z, the outer face toward +Z.
- The printed size is the box around the model. For something open, slumped or squashed, the box is not its first size: build the
  real thing to size, then check the box is what that shape would give.
- Shape notes. Each object has one. Build what it describes as one form: a shared or lofted shape, a surface that bends from one part into the next. Two separate shapes pushed into each other is not what it means.
- Open, torn or crushed parts: build the whole object to size first, then open, tear or crush it. Never shrink or shorten the object to make an open part fit; the box grows instead.
- Rust is not spots scattered over a surface. It starts where water sits and where the finish is broken:
  along bottom edges and feet, in seams and corners, round screws, hinges and handles, at chips and scratches.
  From there it runs down in streaks and fades out into worn, grimy finish. Paint ragged patches that grow from
  those places, dark brown at the heart and orange at the edge, with pitting. On paint, rust shows where the paint has chipped. On chrome, it is fine pitting and a brown haze
  gathered near edges and seams, not blotches.
- How to paint rust: build each patch from many small, low-opacity dabs or a noise mask, never a polygon or
  circle outline; mostly dull browns and umber, with orange only as broken flecks; on paint, an irregular chip
  with a thin pale lifted edge and the rust inside it; thin streaks below, wider at the top and fading out.
- Many small repeated shapes (ribs, a grid of holes you can't see through, moulded print): paint them with
  light and shadow; model only the ones that change the outline.
- See-through grids (a crate's sides, a tray's floor): one surface whose texture has the holes as transparent
  pixels. A MeshStandardMaterial with alphaTest: 0.5 and side: THREE.DoubleSide, not transparent. Model the solid
  parts round it (posts, bands, rims) as geometry; the grid's bars are painted. Where you can't see through (a
  closed floor), paint the holes.
- Open containers: the inside shows. Give it its own surface, darker and grimier than the outside, and show the
  wall's thickness at the rim.
- Age and wear, the bar for this batch. Everything here has stood outdoors for years. The bar is the library's rusty oil drum: no palm-sized area of it is one flat colour. Paint every surface in layers, in this order:
  1. The base colour, faded: paler where the sun hits the top and the front, darker low down, with broad soft blotches of fade and dirt.
  2. Fine grain all over: thousands of specks, 1 to 4 px, a little lighter and darker than the base, so no area reads as flat colour.
  3. Grime where water and dirt collect: the lower third, under rims and hoops, in seams, ribs and grooves, round every fitting.
  4. Worn edges: every rim, hoop, chime, corner and handle is worn through to what is under the finish (bare steel, rust, pale plastic, raw wood) in a broken band, not a line of dots.
  5. Rust on steel, by the rust answer, but far along: the foot and the top rim mostly rust; runs streaking down from every rim, hoop, seam and fitting, dozens of them, thin, some long.
  6. Scratches and scuffs: a hundred or more short thin strokes, pale on paint, dark on bare metal, most of them low down and on the side it was dragged on.
  7. Print and labels chipped all through, not only at one corner; labels torn, bleached and peeling at their edges.
- Each material ages its own way. Painted steel: chips, rust in the chips and at the edges, runs. Bare or stainless steel: dull grey, fine scratches, dark grime in the creases, dents. Galvanised steel: a dull mottled grey with white rust at the welds and joins, brown rust where the zinc is gone. Plastic: chalky and pale where the sun hits, grubby and stained low down, crazed or cracked, algae or moss where water stood. Wood: grey, the end grain dark, split along the grain, black stains round iron. Burnt steel: black soot and brown-grey scale flaking off, the paint gone except where the fire did not reach. Oil: black, glossy at the heart, running down and pooling at the low edges.
- Damage in the mesh too: at least one dent, crushed rim, bent part or slump that changes the outline, as the as-found line asks.
- Check it against the bar: in the near picture, any palm-sized area that is one flat colour is not done.
- Rings and sides: a tire, rim or tube is one round ring that is most of its outline. Give it 20 to 24 sides: at 16 the corners show at 2 m, above all on the hole's rim. Spend the rest on rings across the section (shoulders, bulges, beads, flanges), not on more sides.
- Tread: paint the tread pattern into a normal map from the same canvas (a grey height canvas, light raised and dark sunk, turned into a normal map in code by comparing each pixel with its neighbours, set as normalMap with its colorSpace left as THREE.NoColorSpace), unless the lugs stand proud enough to change the outline, like the tractor's lugs or the truck's shoulder blocks; those are mesh.
- Lettering on a tire: moulded, raised about 1 mm, the rubber's own colour. It reads by light and by dust caught at its edges, not by paint. The letters' tops face the tread. Lying flat, the brand sits on the upper sidewall at the back (-Z), so it reads upright from the front across the hole; the size code a quarter turn round. Check in the pictures that it isn't upside down or mirrored. Brands are invented.
- Rubber ages its own way: dull, with a grey-brown chalky bloom where the sun hits; fine crazing cracks running round the sidewall; cracks in the bottom of the grooves; dust in every groove and on the top face; mud low down; bald patches worn smoother; cords (steel wire or fabric) showing where it is cut or worn through. Rubber stays nearly black, charcoal at most: the wear is marks on it, not a grey wash.
- Wheels: painted steel chips and rusts, heaviest on the bead seats, round the lug holes and on the flanges. Alloy doesn't rust: its clear coat peels into milky patches, it grows white powdery corrosion, the flange is scraped bright by kerbs, and brake dust bakes brown-black round the centre.
- Wear that changes the shape: at least one, as the as-found line says: a slump, a bulge, a peel, a kink, a bent flange, a chewed corner.
- Holes: a hole you can see through (a rim's lug holes and vents, the gaps between spokes) is real, or a cutout as the see-through grids answer says; make it big enough to survive at a distance.

How to work. These are mechanics only:
- Write your module to experiments/scout/hubcap-take-2/model.js, from the repo root. Import three.js as `import * as THREE from "three"`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js". The stage's copy has only utils/ (BufferGeometryUtils, SkeletonUtils), loaders and exporters: no geometries/, so make rounded or convex shapes yourself.
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "hubcap take 2"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/hubcap-take-2-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model.
- When you're done, put your few lines, then the scout sheet, in experiments/scout/hubcap-take-2/notes.md, and give the same as your final answer.
- Read and write nothing else. Not library/, not field-guide/, not experiments/spec-weight/, not any other folder in experiments/ (the tools' code included), and no other project on this computer. Don't search the web. Don't commit.
- Don't use real brand names or logos; invent any printing.

The scout sheet, under your few lines, six short labelled lines:
- Silhouette: what makes it read as a hubcap from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds of hubcap you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Triangles: where the triangles went, and why there.
- Change: what you would change with more time.
