You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
Make a low-poly 3D model of a **bathtub water bladder**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: **300 to 1,500** triangles, and one texture of at most **1024** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.
---

This is a second take. The first take is in experiments/scout/bathtub-water-bladder/ (model.js and notes.md) and its
pictures are experiments/scout/models/bathtub-water-bladder-*.png. Look at them first. You may start from its code or
write new code. Leave the first take's files as they are.

The note on the first take, which the owner agreed to: "It reads as a blue slug, not a slumped bag: the shape is a smooth lump, high at one end, with the folds painted on as contour-like lines. The glued repair patch reads as a dark hole, and the print is still crisp and bright, so it looks new next to the rest of the set."

Real facts: the bladder is a big bag of thin, heavy plastic film, welded flat round its edge. Out of the tub and half full on flat ground, the water spreads and finds its level: the full part is a low, wide pillow, its top nearly flat, its sides bulging round and down to the welded edge, which lies flat on the ground like a flange. It is not higher at one end. The film over it is loose, so it wrinkles: a few big soft folds run across the top, and fine wrinkles gather towards the corners. The empty end has no water in it: it lies flat on the ground in creased film and is folded back over onto the full part in one or two big folds whose edges stand up in the outline. The fill spout is a short white plastic neck with a screw cap, welded to the top near the empty end; the pump tube comes out of it. Keep what works: the blue, the welded seam round the edge, the spout and cap, the pump tube cut short, a faded invented print.

Model the big folds and the fold-over as geometry, so they change the outline and catch the light. Paint the fine wrinkles as soft pairs of light and shadow, never as drawn lines. Age it to the bar: the blue film cloudy and sun-faded, dust and grime settled in every fold and along the seam, scuffs on the high points, the print faded and cracked, the patch a pale scuffed square of film glued on with a lifting corner, not a hole.

Fix what the note and the facts point at, and anything else you see. The object should be recognisable at
arm's length and true to the real thing's size.

Your object is the bathtub water bladder. It is one of a set of drums and tanks, all built at the same time by other builders,
and found together, so it should fit the others. The whole set, from experiments/scout/objects.md:

| Object | Class | Triangles | Texture | Build to | As found | Shape note |
|---|---|---|---|---|---|---|
| burn barrel | medium | 300 to 1,500 | 1024 | 585 mm across, 880 mm tall | A steel drum with its top cut out, burnt to black and brown scale from the middle up, a band of old blue paint left low down, rusted through in a few holes near the foot, a ring of air holes punched round the bottom, the cut top edge ragged and bent | The oil drum's body, open: a straight cylinder with two rolling hoops and a rolled chime at the foot; the top is a ragged cut edge with the wall's thickness showing; the air holes are punched inward in one ring near the bottom; the inside shows, black and flaking |
| plastic drum | medium | 300 to 1,500 | 1024 | 580 mm across, 900 mm tall | Blue plastic gone chalky and pale where the sun hit, scuffed white on the rolling rings, one bung missing, dirt and dead leaves in the top's dish, a hazard label torn and bleached | A closed drum whose two rolling rings bulge out of the wall as part of it; the top is dished inside a raised rim, with two screw bungs moulded in |
| rain barrel | medium | 300 to 1,500 | 1024 | 600 mm across, 920 mm tall | Dark green plastic faded grey-green on top, the mesh in its bowl torn, green-black algae streaks running from the overflow, the tap gone green and crusted, mud splashed up the bottom | A tall barrel whose top sinks into a wide shallow bowl with a mesh screen at its centre; an overflow fitting under the rim; a tap low on the front |
| wood barrel | medium | 300 to 1,500 | 1024 | 600 mm across at the middle, 900 mm tall | Oak gone grey and dry, the staves shrunk with dark gaps between, one hoop slipped down and loose, the hoops rusted black and brown, one stave of the head gone | Staves that bulge out from narrow ends to a wide middle, as one curved shell; iron hoops hug the bulge, two near each end; the head sits in a groove just inside the top |
| keg | medium | 300 to 1,500 | 1024 | 410 mm across, 590 mm tall | Steel dulled and scratched grey, dented at the bottom skirt, dried sticky stains run from the valve, grime in the ribs, the valve's coupler gone | A straight drum with two raised rolling ribs; at the top and bottom the wall rises into a deep skirt, the top one cut with two hand holes; the valve sits in the dished top |
| gas cylinder | medium | 300 to 1,500 | 1024 | 230 mm across, 1,400 mm tall with its cap | Faded maroon paint chipped down to rust in long scrapes where it was dragged, its painted shoulder band nearly gone, the valve cap dented, the foot rusted | A tall steel bottle with a round shoulder narrowing into a neck collar; a threaded cap covers the valve; a flat foot ring under a rounded base |
| compressed air tank | medium | 300 to 1,500 | 1024 | 600 mm long, 300 mm tall with its handle | Red paint chipped and rusted at the seams, the welds and the feet, the gauge's glass cracked, the hose cut short, dirt on the underside | A steel cylinder lying down with domed ends; a tube handle arches over it from end to end; the valve and gauge on one end; two small feet under it |
| water tank | medium | 300 to 1,500 | 1024 | 1,100 mm across, 950 mm tall | Green plastic gone chalky, sun-cracked on top, black algae at the outlet and in the ribs, the screw lid's edge chewed, a fitting snapped off | A squat cylinder whose wall is corrugated in horizontal ribs, rising into a domed top with a screw lid at its centre; an outlet at the foot |
| heating oil tank | large | 500 to 3,000 | 2048 | 1,520 mm long, 700 mm wide, 1,400 mm tall on its legs | Grey-green paint faded and peeling, rust bleeding from every seam and the feet of the legs, the gauge's dome gone cloudy, a black oil stain run down one end | A long tank whose ends are flat ovals: straight sides with rounded top and bottom; four steel pipe legs screwed into flanges under it; filler, vent and gauge on top |
| intermediate bulk tank | medium | 300 to 1,500 | 1024 | 1,200 mm long, 1,000 mm wide, 1,160 mm tall | The tank's milky white gone yellow-grey, green with algae low down, grimy; the cage's galvanised tubes with white and brown rust at the welds, one bar bent in; a corner of the pallet broken | A squarish plastic tank with soft corners, a screw lid on top and a tap at the foot of one side; a cage of tubes round it, welded where they cross, on a steel pallet |
| waste oil tank | medium | 300 to 1,500 | 1024 | 700 mm long, 450 mm wide, 1,300 mm tall to the funnel's rim | Black oil over the funnel and down its pipe, the tank's red paint chipped and rusted, one castor gone so it sits tilted, the drain hose cut short | A low tank on four castors with a push handle; from its top a pipe rises to a wide shallow funnel with a screen in it |
| septic tank lid | medium | 300 to 1,500 | 1024 | 600 mm across, 100 mm thick | Green plastic sun-faded, moss and dried mud in the ribs, cracked across one rib, one bolt missing from its hole | A round lid with a raised rim; ribs on top run out from the centre and round in a ring; bolt holes round the edge; a moulded finger grip |
| bathtub water bladder | medium | 300 to 1,500 | 1024 | 1,400 mm long, 600 mm wide, 250 mm tall, slumped | Out of the tub, half full and slumped, the blue plastic cloudy and creased, dusty in the folds, its fill cap on, the pump tube cut short | One long bag in the shape of a tub's inside, rounded at the ends; the water pools low and the empty end creases and folds over; the fill spout and cap at one end |

How they fit:

The drink can is 66 mm across and 122 mm tall, for scale. They are found together in one yard, one shed and one service bay, and they have stood out in the weather for years, so they share a look: steel under chipped paint in dull reds, blues, greens and maroon, rusted at every rim and foot; sun-chalked plastics in green, blue and white gone yellow; grey dry wood; black oil stains. No surface is clean.

- **Big.** The intermediate bulk tank and the heating oil tank, the largest, then the water tank, the gas cylinder and the waste oil tank.
- **Barrels.** The burn barrel, the plastic drum, the rain barrel and the wood barrel, all about 0.6 m across and 0.9 m tall: they must tell apart by colour, material and their details, not by size.
- **Smaller.** The keg, the compressed air tank and the septic tank lid.
- **Soft.** The bathtub water bladder, the one bendy shape.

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
- Round bodies: these barrels and tanks are the whole silhouette, so 16 to 24 sides is right here; still spend spare triangles on rims, hoops and ribs first.
- Hoses and tubes cut short: a hand's length, the cut end showing.

How to work. These are mechanics only:
- Write your module to experiments/scout/bathtub-water-bladder-take-2/model.js, from the repo root. Import three.js as `import * as THREE from "three"`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js". The stage's copy has only utils/ (BufferGeometryUtils, SkeletonUtils), loaders and exporters: no geometries/, so make rounded or convex shapes yourself.
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "bathtub water bladder take 2"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/bathtub-water-bladder-take-2-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model.
- When you're done, put your few lines, then the scout sheet, in experiments/scout/bathtub-water-bladder-take-2/notes.md, and give the same as your final answer.
- You may read the first take's folder, experiments/scout/bathtub-water-bladder/, and its pictures. Read and write nothing else. Not library/, not field-guide/, not experiments/spec-weight/, not any other folder in experiments/ (the tools' code included), and no other project on this computer. Don't search the web. Don't commit.
- Don't use real brand names or logos; invent any printing.

The scout sheet, under your few lines, five short labelled lines:
- Silhouette: what makes it read as a bathtub water bladder from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds of bathtub water bladder you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Change: what you would change with more time.
