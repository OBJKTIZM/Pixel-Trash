# Bare level

One folder per object. Each holds:
- `model.js`, the builder's code;
- `notes.md`, the builder's own few lines about what it made and what it would change.

**First run:** 2026-12-07, one Sonnet session on high for each object, all run in parallel from an Opus session. Each builder got exactly the text below: the frozen prompt with its blanks filled from [objects.md](../objects.md), then the mechanics of where to write and how to look. The mechanics say nothing about the design.

Rerun every model's pictures and measurements together afterward, so they come out the same way:

```
node experiments/spec-weight/tools/shoot.mjs bare all
```

## What each builder got

```
You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
Make a low-poly 3D model of a {object}, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: {triangles} triangles, and one texture of at most {texture} px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.
---

How to work. These are mechanics only:
- Write your module to experiments/spec-weight/bare/{slug}/model.js, from the repo root. Import three.js as `import * as THREE from "three"`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js".
- To look at it, run from the repo root: node experiments/spec-weight/tools/shoot.mjs bare "{object}"
  It prints triangles, materials, textures and size. It saves pictures as experiments/spec-weight/models/bare/{slug}-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model.
- When you're done, put your few lines in experiments/spec-weight/bare/{slug}/notes.md, and give the same lines as your final answer.
- Read and write nothing else. Not library/, not field-guide/, not any other folder in experiments/ (the tools' code included), and no other project on this computer. Don't search the web. Don't commit.
```
