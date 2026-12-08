# The bare prompt

**Spec-weight's prompt, unchanged** (frozen there 2026-12-07; see [../spec-weight/prompt.md](../spec-weight/prompt.md) for why it is worded this way). The three blanks are filled in from [objects.md](objects.md).

---

Make a low-poly 3D model of a **{object}**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: **{triangles}** triangles, and one texture of at most **{texture}** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.

---
