You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
Make a low-poly 3D model of a **parts bin**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: **100 to 300** triangles, and one texture of at most **512** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.
---

This is a second take. The first take is in experiments/scout/parts-bin/ (model.js and notes.md) and its
pictures are experiments/scout/models/parts-bin-*.png. Look at them first. You may start from its code or
write new code. Leave the first take's files as they are.

The note on the first take, which the owner agreed to: "It lies the wrong way. The sheet said 280 long without saying which way, and the length ran side to side, so the scoop faces the long side and it reads as a trough. A real parts bin is long from front to back. The brown grime inside also reads like rust spots."

Real facts: a parts bin is 280 mm deep from front to back, 150 mm wide and 130 mm tall at its back. Its two
long sides slope down from the tall back to the low front; the front is a short wall whose top sweeps out into
the scoop lip, with the label holder on it. The hanging hook is on top of the back. Built this way, shoot.mjs
should print about 150 x 130 x 280 mm. Grime is dust and grit settled in the bottom and the corners, grey-brown
and soft-edged, not spots. Keep what works: the faded blue, the scoop lip, the empty label holder, the crack in
the lip, the grimy inside.

Fix what the note and the facts point at, and anything else you see. The object should be recognisable at
arm's length and true to the real thing's size.

Your object is the parts bin. It is one of a set of crates, all built at the same time by other builders,
and found together, so it should fit the others. The whole set, from experiments/scout/objects.md:

| Object | Class | Triangles | Texture | Build to | As found | Shape note |
|---|---|---|---|---|---|---|
| milk crate | medium | 300 to 1,500 | 1024 | 330 square, 280 mm tall | Faded red, one top corner split, scuffed white at the edges, an invented dairy's name moulded on the side | An open box whose four sides and floor are a see-through grid; a solid band rings the top with a hand slot in each side; the corners are thick posts that run from the floor to the band |
| bottle crate | medium | 300 to 1,500 | 1024 | 400 long, 300 wide, 290 mm tall | Empty, faded blue, grimy in the cells, one divider snapped | An open box divided inside into four rows of six square cells for bottles; the dividers rise from the floor as one moulded grid, lower than the walls; a hand slot in each short end |
| wood crate | medium | 300 to 1,500 | 1024 | 600 long, 400 wide, 400 mm tall, closed | Its lid levered half off and resting crooked, one side board split, the wood weathered grey, stencilled print faded | A box of nailed boards with a cleat round each end; the lid is boards on two battens, levered off at one end and resting on the rim at the other |
| produce crate | medium | 300 to 1,500 | 1024 | 500 long, 300 wide, 250 mm tall | One end slat gone, a wire band snapped and sprung loose, the paper label torn and sun-bleached | Thin slats with gaps between them on the sides and floor, held by square end blocks and wire bands round the outside; the label is pasted on one end |
| plastic tote | medium | 300 to 1,500 | 1024 | 690 long, 450 wide, 380 mm tall with its lid | Black with a yellow lid, the lid warped and sitting crooked, one of its clips snapped off, scuffed grey at the corners | A box that tapers wider to the top, with a lip round its rim; the lid is a shallow tray that sits on the lip, with clip tabs moulded at its ends |
| storage bin | medium | 300 to 1,500 | 1024 | A three-drawer plastic unit, 380 wide, 300 deep, 610 mm tall | Cloudy white plastic yellowed with age, the middle drawer pulled half out and cracked, a castor gone so it leans a little | A frame of three slots, one above another; each drawer is an open box with a finger pull in its front, sliding in its slot |
| five-gallon bucket | medium | 300 to 1,500 | 1024 | 300 mm across the top, 370 mm tall with its lid | Faded white, the lid on with one tab snapped off, the wire handle lying down against the side, dried grey paint run down one side | A tapered drum with stacking rings near the top and a deep rim; the lid snaps over the rim with tear tabs round its edge; the wire handle hooks into two lugs on the side |
| metal pail | small | 100 to 300 | 512 | 290 mm across the top, 250 mm tall, the handle lying down | Galvanised, dented, white rust at the bottom seam, the wire handle's wooden grip gone | A tapered drum with a rolled rim and a rolled foot; the wire handle hooks into two ears riveted under the rim |
| bread tray | medium | 300 to 1,500 | 1024 | 650 long, 560 wide, 150 mm tall | Faded green, its sides cracked at one corner, an invented bakery's name moulded on the side | A low open tray whose sides are a see-through grid; solid corner posts and a solid top band with hand slots in the ends; the floor is a grid too |
| wicker basket | medium | 300 to 1,500 | 1024 | A round basket 350 mm across, 200 mm deep, its handle reaching 350 mm | Grey and dry, a few strands broken and sticking out, the handle's wrapping unwound in one place | A round woven bowl with a thick rolled rim; one arched handle springs from the rim on two sides |
| hamper | medium | 300 to 1,500 | 1024 | 450 wide, 350 deep, 600 mm tall, its lid askew | Grey and dry, the lid knocked askew, a hole worn through low on one side | A tall woven box, a little wider at the top, with a thick rim; the lid is a woven slab with a rim of its own and a loop for a handle |
| parts bin | small | 100 to 300 | 512 | 280 long, 150 wide, 130 mm tall | Faded blue, the front lip cracked, its label holder empty, grime in the bottom | An open box whose front is cut low and sweeps out into a scoop lip; the back is tall, with a hanging hook on top |

How they fit:

The drink can is 66 mm across and 122 mm tall, for scale. They are found together round one trailer, on its porch, in its back room and in its yard, so they share a look: sun-faded plastics in a few dull colours (faded red, blue, green, black, white gone yellow), grey weathered wood and wicker, galvanised metal. Wear is scuffs, grime in corners and cells, cracks, sun-bleaching; rust only on metal.

- **Big.** The plastic tote and the bread tray are the longest, at about 0.7 m; the storage bin and the hamper are the tallest, at about 0.6 m. The wood crate is the heaviest-looking.
- **Crate sized.** The bottle crate, the milk crate and the produce crate.
- **Buckets and baskets.** The five-gallon bucket, the wicker basket and the metal pail.
- **In the hand.** The parts bin, the smallest.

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
  From there it runs down in streaks and fades out into clean finish. Paint a few ragged patches that grow from
  those places, dark brown at the heart and orange at the edge, with pitting, and leave most of the surface
  clean. On paint, rust shows where the paint has chipped. On chrome, it is fine pitting and a brown haze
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
- Woven surfaces: paint the weave; model the rim, the handle and a few broken strands that stick out of the
  outline.

How to work. These are mechanics only:
- Write your module to experiments/scout/parts-bin-take-2/model.js, from the repo root. Import three.js as `import * as THREE from "three"`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js". The stage's copy has only utils/ (BufferGeometryUtils, SkeletonUtils), loaders and exporters: no geometries/, so make rounded or convex shapes yourself.
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "parts bin take 2"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/parts-bin-take-2-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model.
- When you're done, put your few lines, then the scout sheet, in experiments/scout/parts-bin-take-2/notes.md, and give the same as your final answer.
- You may read the first take's folder, experiments/scout/parts-bin/, and its pictures. Read and write nothing else. Not library/, not field-guide/, not experiments/spec-weight/, not any other folder in experiments/ (the tools' code included), and no other project on this computer. Don't search the web. Don't commit.
- Don't use real brand names or logos; invent any printing.

The scout sheet, under your few lines, five short labelled lines:
- Silhouette: what makes it read as a parts bin from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds of parts bin you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Change: what you would change with more time.
