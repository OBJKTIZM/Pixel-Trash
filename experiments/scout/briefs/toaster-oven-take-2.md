You are reworking one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
This is a second take of the **toaster oven**, found as junk after the end of the world, for a library of game assets.
The first take is experiments/scout/toaster-oven/ (model.js and notes.md), with its pictures at
experiments/scout/models/toaster-oven-*.png. Look at them first.

Copy its model.js to experiments/scout/toaster-oven-take-2/model.js and keep its form, size, parts, triangles,
open door, rack and printing. Rework only its rust. The owner's note on the set: "the rust looks a little bit
just like spots; it doesn't look very realistic." On this one the roof and sides have scattered round blotches.

The rust answer:
- Rust is not spots scattered over a surface. It starts where water sits and where the finish is broken:
  along bottom edges and feet, in seams and corners, round screws, hinges and handles, at chips and scratches.
  From there it runs down in streaks and fades out into clean finish. Paint a few ragged patches that grow from
  those places, dark brown at the heart and orange at the edge, with pitting, and leave most of the surface
  clean. On paint, rust shows where the paint has chipped. On chrome, it is fine pitting and a brown haze
  gathered near edges and seams, not blotches.

How to paint it: build each patch from many small, low-opacity dabs or a noise mask, never a polygon or circle
outline; mostly dull browns and umber (roughly #5a3a22 to #8a5a32), with orange only as broken flecks; on paint,
an irregular chip with a thin pale lifted edge and the rust inside it; thin streaks below, wider at the top and
fading out. Most of the surface stays clean. On a toaster oven, rust gathers along the bottom edges and feet,
round the vent slots and screws, at the door's hinge and the corners of the case, and where grease ran down.

It is one of a set of small appliances found together, mostly yellowed cream plastic and worn chrome. Leave
the first take's files as they are.
---

How to work. These are mechanics only:
- Write your module to experiments/scout/toaster-oven-take-2/model.js, from the repo root. It stays three.js 0.187, `export default function make()` returning a `THREE.Group`, with its texture drawn on a canvas.
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "toaster oven take 2"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/toaster-oven-take-2-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model, the hero and near closely.
- When you're done, put a few lines on what you changed in experiments/scout/toaster-oven-take-2/notes.md, and give the same as your final answer.
- You may read experiments/scout/toaster-oven/ and its pictures. Read and write nothing else. Not library/, not field-guide/, not any other folder in experiments/ (the tools' code included), and no other project on this computer. Don't search the web. Don't commit.
