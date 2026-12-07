# The bare prompt

**Status: frozen 2026-12-07.** Date any change after this.

The bare level's builder gets only this, with the three blanks filled in from [objects.md](objects.md). It runs as one fresh Sonnet session on high, the same way the pack was built.

---

Make a low-poly 3D model of a **{object}**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: **{triangles}** triangles, and one texture of at most **{texture}** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.

---

## Why it's worded this way

- **It keeps the conventions both other levels share** (metres, Y up, origin, front, triangle and texture limits), so the models can be measured and shown side by side. Anything more would make it a card.
- **It says "some character"** because the question is about charm. A builder told only "realistic" may play it safe.
- **It allows one texture,** as the library does. The pack used up to two. If the bare level looks flat, the sheets will help tell whether the texture rule is the cause.
