You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
Make a low-poly 3D model of a **lab burner**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: **150 to 400** triangles, and one texture of at most **512** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.
---

Real facts, for reference: A Bunsen-type gas burner, 150 mm tall: a heavy round foot 85 mm across that rises in one smooth curve, a collar with a round air hole, a straight upright tube 13 mm across, a short hose inlet at the side with a stub of rubber hose about 70 mm long on it.

What the owner wants from this one: calm and believable. An earlier set had wear, rust, chips and stains spread
over everything, sweet colours and lumpy shapes, and it looked busy and toy-like. Build the opposite.

- It sat for years in a shut, dusty classroom, not in a yard. Nobody hit it.
- Shape first: crisp, true and well proportioned, as it left the factory. Straight parts straight, round parts round.
- Colour: Foot in dark grey-black iron; collar, tube and inlet in dull brown brass, one metal all the way up; the hose a dull dark red-brown rubber.
- Wear: The brass tarnished evenly to brown, a little brighter where hands turned the collar, sooty dark over the last 20 mm at the top, a thin line of dull green only in the joint between tube and collar; the foot dusty, with a little rust along its bottom edge.
- Damage: The hose stub is perished: finely cracked, and it droops to rest on the ground. The tube is straight and the foot is evenly round. Nothing else is broken, bent or dented.
- Leave quiet areas. At least two thirds of every surface is just its own colour with slow, soft, low-contrast
  variation: no specks, scratches, chips or stains there. Wear gathers where the line above says and fades out.
- Keep marks in scale: the object is small, so no chip or rust patch is wider than a fingernail (8 mm), edges are
  soft, and nothing is outlined in white or black.
- Give the foot 16 to 20 sides, so it is truly round.
- Build to the real size, in metres; within about a tenth is right. The object alone, nothing on the ground round it.
- Print is invented: no real brand names or logos.

How to work. These are mechanics only:
- Write your module to experiments/scout/lab-burner-take-2/model.js, from the repo root. Import three.js as `import * as THREE from "three"`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js". The stage's copy has only utils/ (BufferGeometryUtils, SkeletonUtils), loaders and exporters: no geometries/, so make rounded or convex shapes yourself.
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "lab burner take 2"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/lab-burner-take-2-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model.
- When you're done, put your few lines, then the scout sheet, in experiments/scout/lab-burner-take-2/notes.md, and give the same as your final answer.
- Read and write nothing else. Not library/, not field-guide/, not experiments/spec-weight/, not any other folder in experiments/ (the tools' code included), and no other project on this computer. Don't search the web. Don't commit.
- Don't use real brand names or logos; invent any printing.

The scout sheet, under your few lines, six short labelled lines:
- Silhouette: what makes it read as a lab burner from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds of lab burner you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Triangles: where the triangles went, and why there.
- Change: what you would change with more time.
