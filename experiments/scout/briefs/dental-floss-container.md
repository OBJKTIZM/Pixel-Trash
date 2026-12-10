You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
Make a low-poly 3D model of a **dental floss container**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: **20 to 100** triangles, and one texture of at most **128** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.
---

How to work. These are mechanics only:
- Write your module to experiments/scout/dental-floss-container/model.js, from the repo root. Import three.js as `import * as THREE from "three"`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js".
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "dental floss container"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/dental-floss-container-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model.
- Don't use real brand names or logos; invent any printing.
- When you're done, put your few lines in experiments/scout/dental-floss-container/notes.md, and give the same lines as your final answer.
- Read and write nothing else. Not library/, not field-guide/, not any other file in experiments/ (the tools' code and the other briefs included), and no other project on this computer. Don't search the web. Don't commit.
