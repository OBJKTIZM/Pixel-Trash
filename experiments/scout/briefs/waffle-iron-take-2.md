You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
Make a low-poly 3D model of a **waffle iron**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: **100 to 300** triangles, and one texture of at most **512** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.
This is a second take. The first take is in experiments/scout/waffle-iron/ (model.js and notes.md) and its
pictures are experiments/scout/models/waffle-iron-*.png. Look at them first. You may start from its code or
write new code. Leave the first take's files as they are.

The owner's note on the first take: "The grid plates look red hot, as if it were switched on, which makes no sense for junk. Make them cold: dark, burnt and greasy, never glowing orange. And give it old drips: batter or grease that ran down the outside of the bottom half and dried there."

Real facts: Keep what works: the two round clamshells, the hinge, the handle and the open lid.

Fix what the note and the facts point at, and anything else you see. The object should be recognisable at
arm's length and true to the real thing's size.
---

Your object is the waffle iron. It is one of a set of small appliances, all built at the same time by other builders,
and found together, so it should fit the others. The whole set, from experiments/scout/objects.md:

| Object | Class | Triangles | Texture | Build to | As found | Shape note |
|---|---|---|---|---|---|---|
| electric kettle | small | 100 to 300 | 512 | A 1.7 L jug kettle, 160 mm across the base, 240 mm tall to the lid's top, 230 mm from the spout's tip to the back of the handle | Off its power base, the flip lid stuck half open, limescale crusted in the spout, the plastic yellowed | One moulded shell: the body tapers up to the lid, the spout is pulled forward out of the body's front, and the handle is one loop that grows out of the back at the top and joins it again low down |
| hand mixer | small | 100 to 300 | 512 | A body 200 mm long, 85 mm wide, 150 mm tall to the handle's top, standing on its heel rest; two beaters, 110 mm long, under its nose | One beater gone, the other bent, the speed slider snapped, the cord cut short | The body and the handle are one loop, the hand's gap cut through it, not a bar laid on a box; the beaters plug into two round sockets under the nose |
| rice cooker | small | 100 to 300 | 512 | A rounded drum, 260 mm across, 240 mm tall with the lid, a carry handle folded on the lid | The lid open about 60 degrees on its back hinge, the inner pot gone, a dented side | The domed lid carries on the body's curve, with one seam line between them; the hinge bump at the back and the latch button at the front both sit in that seam |
| waffle iron | small | 100 to 300 | 512 | A round waffle iron, 240 mm across, 110 mm tall closed, its handle reaching 120 mm out at the front | The lid open about 70 degrees, the grid plates rusty and caked with burnt batter | Two clamshells of the same round shape on a hinge at the back; the handle grows out of the lid's front edge, and the base has a matching lip below it |
| popcorn maker | small | 100 to 300 | 512 | A hot air popper, 180 mm across the base, 300 mm tall, its chute reaching 60 mm forward of the body | The clear hood cracked and yellowed, a few burnt kernels stuck inside, the base scorched | A body that tapers up to a ring; the hood sits in that ring and narrows into a chute that turns forward and down, one curve from hood to chute |
| can opener | small | 100 to 300 | 512 | An electric opener, 150 wide, 110 deep, 230 mm tall | The cutting wheel rusted, the lever stuck down, the magnet gone, the front grimy | A tall rounded tower: the cutting head is set into its upper front, and the lever lies along the front face from the head down, hinged at the top |
| hot plate | small | 100 to 300 | 512 | A single-burner plate, 280 wide, 250 deep, 75 mm tall, the coil 150 mm across | The coil sagging and rusted, the drip pan blackened, the knob gone to a stub | A low box whose top steps down into a round drip pan, with the coil lying in it on two small legs; the knob sits on the front edge |
| toaster oven | medium | 300 to 1,500 | 1024 | A countertop oven, 450 wide, 330 deep, 260 mm tall | The glass door cracked and hanging open about 30 degrees, a rack slid half out, grease stained | A box with rounded upright corners; the door and the control panel share one front face, the door's glass set into a frame with a bar handle across its top |
| microwave | medium | 300 to 1,500 | 1024 | A countertop microwave, 480 wide, 360 deep, 280 mm tall | The door hanging open about 40 degrees, its window cracked, the keypad faded, rust at the vents | A box whose front is one face split into the door (with its window and mesh) and a keypad strip; the door is as thick as the frame it closes into |
| blender | medium | 300 to 1,500 | 1024 | A base 160 wide, 180 deep, 130 mm tall, and a 1.5 L jar on it, 400 mm tall overall | The jar cracked and clouded, the lid gone, the base's buttons pushed in | One tower: the jar seats in a collar on the base and narrows from a square top to the blades, its handle growing out of one side |
| coffee maker | medium | 300 to 1,500 | 1024 | A drip coffee maker, 220 wide, 260 deep, 350 mm tall, with its carafe | The glass carafe cracked with a dried brown ring, the filter basket swung open | A C-shaped body: a tall column at the back with an arm reaching forward over the carafe, the carafe standing in the gap on a warmer plate |
| stand mixer | medium | 300 to 1,500 | 1024 | A tilt-head mixer, 360 long, 220 wide, 360 mm tall, a 4.5 L steel bowl | The head tilted up, the beater gone, the bowl dented, the enamel chipped to rust | One curved body: the base, the column and the head flow into each other in one C, not stacked blocks; the bowl clamps on the base under the head |
| slow cooker | medium | 300 to 1,500 | 1024 | An oval cooker, 380 long, 260 wide, 270 mm tall with the lid | The glass lid cracked, the ceramic crock chipped, the knob gone | The crock's rim rests on the shell's lip, and the side handles grow out of the shell; the lid domes up from the rim to a knob |
| food processor | medium | 300 to 1,500 | 1024 | A base 200 wide, 250 deep, 150 mm tall, a bowl 180 mm across, 380 mm tall to the top of the feed tube | The bowl scratched and cloudy, the pusher gone, a crack in the lid | The bowl locks on a stem rising from the base; the lid's feed tube rises from one side, and the bowl's handle grows out of the side opposite |
| air fryer | medium | 300 to 1,500 | 1024 | A basket air fryer, 280 wide, 330 deep, 320 mm tall | The basket drawer pulled half out, grease burnt on, the panel's screen cracked | A rounded pod; the basket drawer is a slice of the pod's front, its handle sticking out of it, and the top slopes back to a panel |

How they fit:

The drink can is 66 mm across and 122 mm tall, for scale. The **toaster** (scout's third batch) is 290 mm long, 160 mm deep and 190 mm tall.

- **On the counter, small.** The kettle stands a little taller than the toaster; the can opener about the same; the popcorn maker the tallest of the small ones. The rice cooker is the widest small one, about a dinner plate across.
- **Flat ones.** The hot plate and the waffle iron are the lowest, under half the toaster's height.
- **Boxes.** The microwave is the biggest box, a little wider and taller than the toaster oven.
- **Towers.** The blender is the tallest thing in the set, then the food processor and the stand mixer; the coffee maker a little shorter.
- **Round and oval.** The slow cooker is a little longer than the rice cooker is wide, and a little taller.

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
- A power cord is cut short: a stub of 100 to 200 mm from the body, or coiled against it. Nothing trailing across the ground.
- Doors and lids stand at the angle the sheet gives. Build the closed object to size first, then open it.
- Rust is not spots scattered over a surface. It starts where water sits and where the finish is broken:
  along bottom edges and feet, in seams and corners, round screws, hinges and handles, at chips and scratches.
  From there it runs down in streaks and fades out into clean finish. Paint a few ragged patches that grow from
  those places, dark brown at the heart and orange at the edge, with pitting, and leave most of the surface
  clean. On paint, rust shows where the paint has chipped. On chrome, it is fine pitting and a brown haze
  gathered near edges and seams, not blotches.

How to work. These are mechanics only:
- Write your module to experiments/scout/waffle-iron-take-2/model.js, from the repo root. Import three.js as `import * as THREE from "three"`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js". The stage's copy has only utils/ (BufferGeometryUtils, SkeletonUtils), loaders and exporters: no geometries/, so make rounded or convex shapes yourself.
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "waffle iron take 2"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/waffle-iron-take-2-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model.
- When you're done, put your few lines, then the scout sheet, in experiments/scout/waffle-iron-take-2/notes.md, and give the same as your final answer.
- You may read the first take's folder, experiments/scout/waffle-iron/, and its pictures. Read and write nothing else. Not library/, not field-guide/, not experiments/spec-weight/, not any other folder in experiments/ (the tools' code included), and no other project on this computer. Don't search the web. Don't commit.
- Don't use real brand names or logos; invent any printing.

The scout sheet, under your few lines, five short labelled lines:
- Silhouette: what makes it read as a waffle iron from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds of waffle iron you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Change: what you would change with more time.
