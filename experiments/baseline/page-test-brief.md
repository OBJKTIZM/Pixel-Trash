# What a builder is given: the page test

For the test of [low-from-the-start.md](low-from-the-start.md) (2026-12-24). A new model, with that page as its only guide on triangles: the builder doesn't see [rules.md](rules.md), and the briefs name no count. No fix round, so the result shows what the page does by itself.

```
Make a low-poly 3D model of the object in your brief, found as junk after the end of the world, for a library of game
assets. Realistic, not pixel art or voxels: well-designed forms with some character, and details that still read at the
judging distance.

Triangles: experiments/baseline/low-from-the-start.md says what deserves a triangle, what is paint, and how many a shape
like yours takes. It is the only guide you get on that. Put all the solid parts on one texture and one material.
`make("under")` returns null.

The look, chosen by the owner: crisp true shapes, one muted main colour, heavy age gathered in a few places, and about half
of every surface left plain.
- Shape first, well proportioned, as it left the factory, before any damage. Straight parts straight, round parts round.
- Plain does not mean smooth. Plain areas carry a very fine, low-contrast grain and a slow, soft unevenness. No bigger
  specks, scratches or chips scattered there.
- Edges of rust, dirt and stains are irregular and soft, built from many small faint dabs or noise, never a polygon or a
  drawn outline. No evenly spaced repeats, no bright orange. Rust is mostly dull brown. It starts at seams, edges, feet and
  chips as one ragged band and runs down from there: never separate spots.
- A crack is a hairline that starts at an edge or a corner. A dried run has soft ends.
- The age must be plain to see from the judging distance. Too clean is as wrong as too busy.
- Grooves, ribs, seams, screws and vents painted instead of modelled get a soft light and dark edge. A normal map no larger
  than the texture is allowed too.
- Print is invented: no real brand names or logos. Lay it out at its true proportions, the right way round.

How to work:
- Write one JavaScript module for three.js 0.187 at experiments/baseline/{folder}/model.js, from the repo root:
  `export default function make(step)` returns a THREE.Group. Import only `import * as THREE from "three"`. Draw every
  texture on a canvas in code, at most 1024 px; load no files.
- Metres, Y up, the front faces +Z, the origin on the ground under the middle, its lowest points at y = 0. The object
  alone, nothing on the ground beside it. Within about a tenth of the size in the brief. Use MeshStandardMaterial (real
  see-through glass may use a transparent one, with depthWrite off). No shader edits: it must survive export as a GLB file.
- Look at it by running, from the repo root: node experiments/baseline/tools/compare.mjs "{object}" --source --quick
  (--source only means there is nothing to compare with.) Then read two pictures:
  experiments/baseline/models/{folder}-source-near.png, which is what a player sees, and -source-around.png, the same from
  the front, the side and above. Read another only to settle a question.
- Finish with a full run (the same command without --quick). It prints hidden and spare triangles.
- Write experiments/baseline/{folder}/notes.md, under 200 words: the triangles by part, what is paint and not mesh, and
  what in low-from-the-start.md was unclear, missing or wrong for your object.
- Keep your own scripts and test pictures in a scratch folder with your object's name, out of the repo.
- Read only: experiments/baseline/low-from-the-start.md, this file, your brief, your own folder, and your own pictures in
  experiments/baseline/models/. Write only in your own folder. No web searches. Don't commit, and don't use git.

Do it in few steps. Everything in your session is read again at every step, so steps are what cost.
- Decide the whole model before you write: a list of parts, each with its triangles and its reason.
- Write the whole module in one go. Then look, list everything that is wrong, and fix it all in one edit.
- At most 6 looks (runs of compare.mjs), the full run included. After the sixth you stop, and say what is still wrong.
- Several commands that don't need each other's result go in one step. Print little.
```

**Set before the builds:** the page works for a shape if the first build lands between the lowest and highest count of its row, and its shape reads as detailed at the judging distance, without a fix round.
