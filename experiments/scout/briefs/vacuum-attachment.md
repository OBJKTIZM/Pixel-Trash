You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
Make a low-poly 3D model of a **vacuum attachment**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: **100 to 300** triangles, and one texture of at most **512** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.
---

Your object is the vacuum attachment. It is one of a set of cleaners, all built at the same time by other builders,
and found together, so it should fit the others. The whole set, from experiments/scout/objects.md:

| Object | Class | Triangles | Texture | Build to | As found | Shape note |
|---|---|---|---|---|---|---|
| upright vacuum | medium | 300 to 1,500 | 1024 | Standing, 320 wide, 300 deep, 1,100 mm tall to the grip | Standing upright, the dust bag split and grey with dust, the belt gone, one rear wheel missing, the cord cut short | One body: the floor head and the upright housing meet at a pivot knuckle; the bag rides on the housing's front, and the handle is one tube rising from the housing's top into a grip |
| canister vacuum | medium | 300 to 1,500 | 1024 | A body 430 long, 280 wide, 250 mm tall, with a hose stub | The wand gone, the hose torn to a stub, the lid cracked, the bumper scuffed | A low rounded sled: lid and body share one outline, the big rear wheels sunk into its flanks, the carry handle a loop moulded from the lid; the hose leaves from a socket in the nose |
| handheld vacuum | medium | 300 to 1,500 | 1024 | 400 mm long, 120 wide, 180 mm tall to the handle's top | The clear dust cup cracked and packed with grey fluff, the nozzle tip chipped, the charging base gone | One body: the nozzle tapers out of the dust cup at the front, the motor housing behind it, and the handle is a loop rising off the back with the hand's gap through it |
| wet-dry vacuum | medium | 300 to 1,500 | 1024 | A drum 400 mm across on four casters, 560 mm tall to the handle's top | The hose gone, one latch snapped open, the drum dented and streaked with dried muck, the casters rusted | A drum capped by a lid; the motor head is a dome rising from the lid with a carry handle moulded across it, latches bridging lid to drum on two sides, a short inlet collar near the drum's top |
| carpet cleaner | medium | 300 to 1,500 | 1024 | Standing, 330 wide, 400 deep, 1,050 mm tall | The clear tank cracked with dirty water dried in it, the brush head clogged with fibres, the grip taped | An upright body with the clean and dirty tanks set into its front and back as parts of its shape, not boxes hung on; a wide low floor head, the handle a loop rising from the body |
| floor polisher | medium | 300 to 1,500 | 1024 | A disc 430 mm across, the handle reaching 1,150 mm tall | The pad worn to its backing, the motor cover dented and chipped to rust, a grip taped | A round motor dome on a wide disc skirt; one tube rises from a yoke on the dome, leaning back, to a T bar with two grips |
| clothes iron | small | 100 to 300 | 512 | 260 long, 110 wide, 140 mm tall, standing on its heel | Standing on its heel, the soleplate rusted and scorched, the water window cloudy, the cord cut short | The handle and body are one loop: from the heel it arcs over to the nose with the hand's gap under it; the soleplate is a pointed plate under the whole body |
| garment steamer | medium | 300 to 1,500 | 1024 | A base 300 wide, 300 deep, a pole 1,450 mm tall to its hanger | The tank cloudy with scale, the steam head gone and its hose cut short, the pole bent a little | A low base holding the tank; one pole rises from the base's back to a hanger hook at the top; the hose leaves the base and loops up to a clip on the pole |
| robot vacuum | medium | 300 to 1,500 | 1024 | A disc 340 mm across, 90 mm tall | Right way up, the bumper cracked, one side brush gone, the lid scratched and grimy | One round puck: the bumper wraps the front half as a band of the same outline; the top is a low dome with a raised button pod |
| pressure washer | medium | 300 to 1,500 | 1024 | An upright cart, 350 wide, 380 deep, 900 mm tall to the handle | The hose and wand gone, the frame's paint chipped to rust, a tyre flat, the handle bent | A frame of bent tube: two wheels at the back, the handle rising out of the same tube; the motor sits low between them with the pump at its side |
| carpet sweeper | small | 100 to 300 | 512 | A head 340 wide, 250 deep, 100 mm tall, the handle reaching 1,150 mm tall | The lid cracked, the dust pans jammed, the handle's grip gone | A low rounded box on four small wheels; the handle tube rises from a yoke on its top, leaning back |
| vacuum attachment | small | 100 to 300 | 512 | A floor brush, 280 wide, 80 deep, 130 mm tall with its neck | The bristles worn and matted with dust, a crack across the neck | The neck tube bends down into the wide flat head as one piece, the bristle strip along its underside |
| vacuum bag | small | 100 to 300 | 512 | 300 long, 230 wide, 70 mm thick, full | Full and bulging with grey dust, split at one corner, its card collar bent | A paper pillow, its seams crimped flat round the edges; the card collar with its hole is glued flat to one face |

How they fit:

The drink can is 66 mm across and 122 mm tall, for scale. They are found together in one house's closet and garage, so they share a look: aged cream and grey plastics, dull chrome, colour only as faded accents.

- **Standing tall.** The garment steamer is the tallest, at 1.45 m. The floor polisher and carpet sweeper reach 1.15 m with their handles, the upright vacuum 1.1 m, the carpet cleaner a little less.
- **Waist high.** The pressure washer, about as tall as a kitchen counter.
- **On the floor.** The wet-dry vacuum's drum is the widest; the canister vacuum is a long low sled; the robot vacuum the flattest.
- **In the hand.** The handheld vacuum is the longest small thing; the clothes iron, the vacuum bag and the vacuum attachment the smallest.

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
- A power cord is cut short: a stub of 100 to 200 mm from the body, or coiled against it. Nothing trailing across the ground. The cord stub doesn't count toward the size.
- Doors and lids stand at the angle the sheet gives. Build the closed object to size first, then open it. Never shrink or shorten the object to make an open part fit; the box grows instead.
- A hose is cut short: a stub of 300 to 600 mm from its socket, curled against the body, a tube of 8 sides at most, its ribs painted on.
- A long handle or pole is a tube of 6 to 8 sides. Its length is part of the size; don't shorten it.
- Rust is not spots scattered over a surface. It starts where water sits and where the finish is broken:
  along bottom edges and feet, in seams and corners, round screws, hinges and handles, at chips and scratches.
  From there it runs down in streaks and fades out into clean finish. Paint a few ragged patches that grow from
  those places, dark brown at the heart and orange at the edge, with pitting, and leave most of the surface
  clean. On paint, rust shows where the paint has chipped. On chrome, it is fine pitting and a brown haze
  gathered near edges and seams, not blotches.
- How to paint rust: build each patch from many small, low-opacity dabs or a noise mask, never a polygon or
  circle outline; mostly dull browns and umber, with orange only as broken flecks; on paint, an irregular chip
  with a thin pale lifted edge and the rust inside it; thin streaks below, wider at the top and fading out.

How to work. These are mechanics only:
- Write your module to experiments/scout/vacuum-attachment/model.js, from the repo root. Import three.js as `import * as THREE from "three"`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js". The stage's copy has only utils/ (BufferGeometryUtils, SkeletonUtils), loaders and exporters: no geometries/, so make rounded or convex shapes yourself.
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "vacuum attachment"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/vacuum-attachment-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model.
- When you're done, put your few lines, then the scout sheet, in experiments/scout/vacuum-attachment/notes.md, and give the same as your final answer.
- Read and write nothing else. Not library/, not field-guide/, not experiments/spec-weight/, not any other folder in experiments/ (the tools' code included), and no other project on this computer. Don't search the web. Don't commit.
- Don't use real brand names or logos; invent any printing.

The scout sheet, under your few lines, five short labelled lines:
- Silhouette: what makes it read as a vacuum attachment from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds of vacuum attachment you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Change: what you would change with more time.
