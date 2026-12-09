You are reworking one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
This is a second take of the **toaster**, found as junk after the end of the world, for a library of game assets.
The owner picked a toaster built in another experiment: experiments/prompt-variants/toaster-a/ (model.js and
notes.md), with its pictures at experiments/prompt-variants/models/toaster-a-*.png. Look at them first.

Copy its model.js to experiments/scout/toaster-take-2/model.js and keep its form, size, parts, triangles and
printing. Rework only its rust. The owner's note: "I don't really like how it's doing rust. The texturing overall
is good, but the rust looks a little bit just like spots; it doesn't look very realistic."

The rust answer:
- Rust is not spots scattered over a surface. It starts where water sits and where the finish is broken:
  along bottom edges and feet, in seams and corners, round screws, hinges and handles, at chips and scratches.
  From there it runs down in streaks and fades out into clean finish. Paint a few ragged patches that grow from
  those places, dark brown at the heart and orange at the edge, with pitting, and leave most of the surface
  clean. On paint, rust shows where the paint has chipped. On chrome, it is fine pitting and a brown haze
  gathered near edges and seams, not blotches.

It is one of a set of small appliances found together, mostly yellowed cream plastic and worn chrome. Leave
the first take's files as they are.
---

How to work. These are mechanics only:
- Write your module to experiments/scout/toaster-take-2/model.js, from the repo root. It stays three.js 0.187, `export default function make()` returning a `THREE.Group`, with its texture drawn on a canvas.
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "toaster take 2"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/toaster-take-2-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model.
- When you're done, put a few lines on what you changed in experiments/scout/toaster-take-2/notes.md, with the first lines saying it comes from prompt-variants' toaster A, and give the same as your final answer.
- You may read experiments/prompt-variants/toaster-a/ and its pictures. Read and write nothing else. Not library/, not field-guide/, not any other folder in experiments/ (the tools' code included), and no other project on this computer. Don't search the web. Don't commit.
