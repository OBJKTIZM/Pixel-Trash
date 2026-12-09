# The prompts

Seven prompts, A to G. The control (A) is the bare prompt from spec-weight and scout, word for word. B to E each change **one thing** in it. F is written from scratch, and G removes everything but the mechanics.

**Frozen 2026-12-09**, on the owner's go-ahead to build. Any change after this is dated here.

The blanks are filled from [objects.md](objects.md): `{object}`, `{triangles}` (the size class's range), `{max}` (its top), `{target}` (F only) and `{texture}`.

| | Prompt | What it tests |
|---|---|---|
| A | Control | How much a second take differs from the first by luck alone |
| B | No story | Whether "junk after the end of the world" is where the damage and charm come from |
| C | No style line | Whether "well-designed forms with some character" does any work |
| D | No self-check | Whether looking at the pictures and fixing makes the model better |
| E | Fewer triangles | Whether builders stop filling the budget when told to use only what reads |
| F | Fresh prompt | Whether a different voice, a prop artist's way of working, does better than the bare prompt |
| G | Bare bones | The floor: only the mechanics, nothing about look |

---

## A. Control

Make a low-poly 3D model of a **{object}**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: **{triangles}** triangles, and one texture of at most **{texture}** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.

---

## B. No story

A, with "found as junk after the end of the world" taken out of the first line:

> Make a low-poly 3D model of a **{object}**, for a library of game assets.

Everything else as A.

---

## C. No style line

A, with the line "Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length." taken out. Everything else as A.

---

## D. No self-check

A, with "Look at your model before you finish, and fix what you see." taken out, so its last line reads:

> Say in a few lines what you made, and what you would change with more time.

The mechanics change to match: the builder may run the tool for its numbers, but doesn't open the pictures (see [builder-brief.md](builder-brief.md)).

---

## E. Fewer triangles

A, with the budget line changed:

> - Game-ready low poly: as few triangles as it needs to read well at arm's length, at most **{max}**, and one texture of at most **{texture}** px.

Everything else as A.

---

## F. Fresh prompt

You're the prop artist on a game set some years after everything stopped. Make a **{object}** a player would find lying in the rubble: something that was used, then left out in the weather.

Work the way a prop artist does:

1. Find the silhouette first: a few simple shapes that say "{object}" from across a room. Get its real size right, in metres.
2. Spend triangles only where the outline or a big form changes: a rim, a step, a handle. About **{target}** triangles is usually enough; never more than **{max}**.
3. Paint the rest. Seams, screws, print, scratches, rust, dirt and fading go in one canvas texture of at most **{texture}** px. Lay it out so nothing stretches, and put wear where hands, weather and the ground would.
4. Look at it from arm's length and from across the room, and fix what doesn't read.

It should feel made by someone who likes the object: honest proportions, a little worn charm, no pixel art or voxels.

Technical: one JavaScript module for three.js 0.187, `export default function make()` returning a `THREE.Group`. Textures drawn in code on a canvas, no files loaded. Y is up, the origin is on the ground under the middle, and the front faces +Z. Use `MeshStandardMaterial`.

When you're done, say in a few lines what you made, and what you would change with more time.

---

## G. Bare bones

Make a low-poly 3D model of a **{object}**.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- **{triangles}** triangles, and one texture of at most **{texture}** px.
- Use `MeshStandardMaterial`.

Say in a few lines what you made, and what you would change with more time.

G has no self-check line, but its builder may look at its pictures, as A's does: the mechanics are the same for every prompt but D.

---

## H. Control with a target (round 2, added 2026-12-09)

Round 1 showed the control prompt is best, and that F's target number roughly halved the medium objects' triangles. H is A with one change, the budget line:

> - Game-ready low poly: **{triangles}** triangles, about **{target}** is usually enough, and one texture of at most **{texture}** px.

Everything else as A. `{target}` is F's: 250 for small objects, 700 for medium. Frozen 2026-12-09 on the owner's go-ahead ("Yes, run it").

## Round 3 (2026-12-09)

No new prompt: round 3's detail ladder uses A word for word, with `{triangles}` set to 100 to 300, 300 to 600 or 600 to 1,200 (see [objects.md](objects.md#round-3-a-detail-ladder-2026-12-09)).

## J. Control with a joins line (round 4, added 2026-12-09)

After rounds 2 and 3 the owner's notes kept finding the same fault: parts placed side by side instead of joined (teddy bears' legs floating or barely attached, phones like "three parts stuck together"). J is A with one line added after the style line:

> - Build it the way the real thing is put together: where parts are sewn, glued, welded or moulded together, they meet or overlap with no gap, and nothing floats.

Everything else as A. Written to fit any object, not only bears. Frozen 2026-12-09 on the owner's go-ahead ("let's try the joins line on the teddy bears").
