You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
Make a low-poly 3D model of a **metal trash can**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: **300 to 800** triangles, and one texture of at most **1024** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.
---

Your object is the metal trash can take 2. It is one of a set of trash cans and bins, all built at the same time by other builders,
and found together, so it should fit the others. The whole set, from experiments/scout/objects.md:

| Object | Class | Triangles | Texture | Build to | As found | Shape note |
|---|---|---|---|---|---|---|
| dumpster | large | 500 to 1,500 | 2048 | A front-load bin, 1,830 wide, 1,300 deep, 1,500 tall at the back, sloping to 1,100 at the front | Painted dark green, chipped and rusted through at the foot and seams, graffiti faded on the front, one plastic lid flipped back and cracked, the other gone, the fork pockets bent | A steel box with a sloping front, flat sides with a rolled top rail; the fork pockets are hollow channels down each side; the lids are their own meshes hinged at the back rail |
| metal trash can take 2 | medium | 300 to 800 | 1024 | A galvanised can, 500 across the top, 450 at the foot, 650 tall, no lid | Dull grey mottled with white rust, brown rust at the foot ring and seams, dented in on one side, one side handle bent | A tapered drum with two or three raised corrugation rings round it and a rolled rim; the foot a pressed ring; the handles two bent bails riveted on |
| plastic trash can | medium | 300 to 800 | 1024 | A round can, 560 across, 690 tall, no lid | Grey, sun-chalked on top, cracked at one handle, scuffed and stained low, its venting channels choked with dirt | A tapered round body with four vertical ribs down the sides and two moulded handles near the rim; the rim a thick lip |
| wheeled trash bin | medium | 300 to 800 | 1024 | A wheeled cart, 640 wide, 860 deep, 1,080 tall | Faded green body, the lid half open and its hinge cracked, one wheel gone so it leans, a painted house number flaking | A tall tapered box with a lip all round its top, a handle bar along the back over the axle, two wheels at the back; the lid its own mesh on the back hinge |
| recycling bin | medium | 300 to 800 | 1024 | An open curbside tub, 580 long, 400 wide, 380 tall | Faded blue, a corner split, the moulded loop-of-arrows mark worn, rainwater dirt in the bottom | A tapered open tub with a thick rolled rim, hand grips moulded into the ends; the inside shows, darker and grimier |
| wastebasket | medium | 300 to 800 | 1024 | A small office bin, 280 across the top, 230 at the foot, 330 tall | Black plastic faded grey, a crack down one side, a torn liner bag hanging over the rim | A tapered round bin with a plain rim; the liner one thin film draped over the rim and down into the bin, torn |
| step trash can | medium | 300 to 800 | 1024 | A pedal bin, 300 across, 450 tall | Brushed steel gone dull and scratched, rust at the foot, the pedal bent, the lid stuck half open, a torn liner showing | A round can with a flat domed lid hinged at the back, a pedal at the front foot; the lid its own mesh |
| street litter bin | medium | 300 to 800 | 1024 | A round steel bin, 600 across, 900 tall with its hood | Black paint chipped to rust, its base torn from the pavement so it tilts, the hood dented, a liner hanging out of the slot | A round perforated drum (the holes are cutouts) under a domed rain hood on short posts, the opening a slot between them; a base plate at the foot |
| skip bin | large | 500 to 1,500 | 2048 | A builder's skip, 3,660 long at the top, 2,600 at the floor, 1,680 wide, 1,220 tall | Yellow paint chipped and rusted, dented everywhere, the chain lugs rusted, the hire firm's name faded off | An open steel box whose ends slope out from a short floor; heavy ribs down the sides and four lugs at the corners; the inside shows |
| trash can lid | medium | 300 to 800 | 1024 | A galvanised lid, 520 across, 90 tall with its handle, lying upside down | Dented in, white rust and brown rust in the creases, the handle bent | A shallow dome with raised rings and a rolled edge; the handle a bent strap riveted to the top |
| compost bin | medium | 300 to 800 | 1024 | A black plastic cone, 800 across at the foot, 600 at the top, 900 tall | Sun-faded grey-black, the lid gone, the access hatch at the foot hanging open, green algae low down | A tapered round body with vertical ribs, a rim at the top; the hatch its own small mesh on its hinge |
| ash can | medium | 300 to 800 | 1024 | A smokers' urn, 300 across, 650 tall | Painted steel chipped to rust, the sand bowl full of grey sand and stubs, dented, rusted at the foot | A plain cylinder with a shallow bowl set in its top and a heavier foot ring; the stubs painted on the sand, a few real |

How they fit:

The drink can is 66 mm across and 122 mm tall, for scale. They are found together behind one row of shops and up its back alley, so they share a look: dull green, grey, blue and black plastics gone chalky; galvanised steel grey and mottled; painted steel chipped to rust; grime, stains and graffiti. No surface is clean.

- Huge. The skip bin and the dumpster, by far the largest.
- Tall. The wheeled trash bin and the compost bin, about a metre; the street litter bin just under.
- Cans. The metal and plastic trash cans, about 0.65 m.
- Small. The ash can, the step can, the recycling bin and the wastebasket.
- Flat. The trash can lid, lying on its own.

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
- Which way it stands: it stands upright on its base, unless the sheet's "as found" lays it down.
- The printed size is the box around the model. For something open, the box is not its closed size: build the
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
- Round bodies: a can or bin is most of its silhouette, so 16 to 20 sides is right; still spend spare triangles on rims, lids, handles and ribs first.

- Not a grey wash: wear sits on each object's own colour, so its colour (dumpster green, recycling blue, skip yellow) stays readable at a glance.
- Lids: a loose lid is off and is its own object: the trash can lid is the metal can's, dented and lying upside down. The plastic trash can's lid is gone. A hinged lid (the wheeled bin, the dumpster, the step can, the compost bin's hatch) is part of the model, but its own mesh named "lid", with its origin on the hinge line, so the game can swing it. As found, each is part open.
- Perforations: cutouts, as the see-through grids answer says; make the holes big enough to survive at a distance, since thin bars vanish in the texture's smaller copies.
- Liners: one thin surface, both sides drawn (side: THREE.DoubleSide), milky and mostly solid, torn, draped over the rim.
- Empty: nothing inside but dark grime, stains and a little loose dirt; the game fills them.

How to work. These are mechanics only:
- Write your module to experiments/scout/metal-trash-can-take-2/model.js, from the repo root. Import three.js as `import * as THREE from "three"`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js". The stage's copy has only utils/ (BufferGeometryUtils, SkeletonUtils), loaders and exporters: no geometries/, so make rounded or convex shapes yourself.
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "metal trash can take 2"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/metal-trash-can-take-2-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model.
- When you're done, put your few lines, then the scout sheet, in experiments/scout/metal-trash-can-take-2/notes.md, and give the same as your final answer.
- Read and write nothing else. Not library/, not field-guide/, not experiments/spec-weight/, not any other folder in experiments/ (the tools' code included), and no other project on this computer. Don't search the web. Don't commit.
- Don't use real brand names or logos; invent any printing.

The scout sheet, under your few lines, six short labelled lines:
- Silhouette: what makes it read as a metal trash can from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds of metal trash can you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Triangles: where the triangles went, and why there.
- Change: what you would change with more time.
