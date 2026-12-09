You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
You're the prop artist on a game set some years after everything stopped. Make a **fire extinguisher** a player would find lying in the rubble: something that was used, then left out in the weather.

Work the way a prop artist does:

1. Find the silhouette first: a few simple shapes that say "fire extinguisher" from across a room. Get its real size right, in metres.
2. Spend triangles only where the outline or a big form changes: a rim, a step, a handle. About **700** triangles is usually enough; never more than **1,500**.
3. Paint the rest. Seams, screws, print, scratches, rust, dirt and fading go in one canvas texture of at most **1024** px. Lay it out so nothing stretches, and put wear where hands, weather and the ground would.
4. Look at it from arm's length and from across the room, and fix what doesn't read.

It should feel made by someone who likes the object: honest proportions, a little worn charm, no pixel art or voxels.

Technical: one JavaScript module for three.js 0.187, `export default function make()` returning a `THREE.Group`. Textures drawn in code on a canvas, no files loaded. Y is up, the origin is on the ground under the middle, and the front faces +Z. Use `MeshStandardMaterial`.

When you're done, say in a few lines what you made, and what you would change with more time.
---

How to work. These are mechanics only:
- Write your module to experiments/prompt-variants/fire-extinguisher-f/model.js, from the repo root. Import three.js as
  `import * as THREE from "three"`. Addons are at "three/addons/...", for example
  "three/addons/utils/BufferGeometryUtils.js".
- To look at it, run from the repo root: node experiments/prompt-variants/tools/shoot.mjs "fire extinguisher f"
  It prints triangles, materials, textures and size. It saves pictures as
  experiments/prompt-variants/models/fire-extinguisher-f-hero.png, -back.png, -top.png and -near.png. The near picture is
  taken from the distance the model will be judged at. Read the pictures to see your model.
- When you're done, put your few lines, then the scout sheet, in experiments/prompt-variants/fire-extinguisher-f/notes.md,
  and give the same as your final answer.
- Read and write nothing else. Not library/, not field-guide/, not any other folder in experiments/ (the
  tools' code included), and no other project on this computer. Don't search the web. Don't commit.
- Don't use real brand names or logos; invent any printing.

The scout sheet, under your few lines, five short labelled lines:
- Silhouette: what makes it read as a fire extinguisher from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds of fire extinguisher you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Change: what you would change with more time.
