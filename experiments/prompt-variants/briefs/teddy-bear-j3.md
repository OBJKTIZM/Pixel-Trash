You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
Make a low-poly 3D model of a **teddy bear**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: **300 to 1,500** triangles, and one texture of at most **1024** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Build it the way the real thing is put together: where parts are sewn, glued, welded or moulded together, they meet or overlap with no gap, and nothing floats.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.
---

How to work. These are mechanics only:
- Write your module to experiments/prompt-variants/teddy-bear-j3/model.js, from the repo root. Import three.js as
  `import * as THREE from "three"`. Addons are at "three/addons/...", for example
  "three/addons/utils/BufferGeometryUtils.js".
- To look at it, run from the repo root: node experiments/prompt-variants/tools/shoot.mjs "teddy bear j3"
  It prints triangles, materials, textures and size. It saves pictures as
  experiments/prompt-variants/models/teddy-bear-j3-hero.png, -back.png, -top.png and -near.png. The near picture is
  taken from the distance the model will be judged at. Read the pictures to see your model.
- When you're done, put your few lines, then the scout sheet, in experiments/prompt-variants/teddy-bear-j3/notes.md,
  and give the same as your final answer.
- Read and write nothing else. Not library/, not field-guide/, not any other folder in experiments/ (the
  tools' code included), and no other project on this computer. Don't search the web. Don't commit.
- Don't use real brand names or logos; invent any printing.

The scout sheet, under your few lines, five short labelled lines:
- Silhouette: what makes it read as a teddy bear from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds of teddy bear you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Change: what you would change with more time.
