# What each builder is given

The object's brief from `briefs/`, which starts by sending the builder to [rules.md](rules.md), then these mechanics:

```
How to work:
- Write one JavaScript module for three.js 0.187 at experiments/baseline/{folder}/model.js, from the repo root. Import
  only `import * as THREE from "three"`. Draw every texture on a canvas in code; load no files. It must stand on its own:
  copy in any code you need from the detailed model, never import it.
- Units are metres, Y is up, the front faces +Z. Use MeshStandardMaterial. (Real see-through glass may use
  MeshPhysicalMaterial with transmission.) No shader edits: everything must survive being exported as a GLB file.
- Look at it by running, from the repo root: node experiments/baseline/tools/compare.mjs "{object}" {folder}
  It prints triangles, hidden and spare triangles, and how far the outline moved. While you try things out, add --quick
  for the pictures alone. Finish with a full run. Then read the pictures it names,
  every time: -sheet.png first, then -near.png, which is what a player sees (-near-baseline.png and the others are each
  version alone, at full size), then -around.png, the same from the front, the side and above.
- Work in small cuts, and look after each one. The numbers help you look; the pictures decide.
- Write experiments/baseline/{folder}/notes.md:
  1. A table with one row for every ring, part or group of triangles you kept: what it is, how many triangles, and what
     looks wrong without it.
  2. What you moved into the texture.
  3. What the "under" version cuts, and what shows.
  4. Any rule in rules.md that was wrong, unclear or missing.
  Give the same as your final answer, briefly.
- Keep your own scripts and test pictures out of the repo, in a scratch folder of your own that no other builder uses.
- Don't print whole files or long outputs again once you have read them: everything you print is read again at every step.
- Read only: experiments/baseline/rules.md, your brief, the detailed model's files named in it, your own folder, and
  experiments/baseline/models/. Write only in your own folder. No web searches. Don't commit, and don't use git.
```

If a normal map is needed, this turns a height drawing (white is high) into one, the right way round for three.js:

```js
function normalFromHeight(src, strength) {   // src: a canvas; returns a CanvasTexture
  const w = src.width, h = src.height, a = src.getContext("2d").getImageData(0, 0, w, h).data;
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"), out = g.createImageData(w, h);
  const H = (x, y) => a[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const nx = (H(x - 1, y) - H(x + 1, y)) * strength, ny = (H(x, y + 1) - H(x, y - 1)) * strength;
    const l = Math.hypot(nx, ny, 1), i = (y * w + x) * 4;
    out.data[i] = (nx / l * 0.5 + 0.5) * 255; out.data[i + 1] = (ny / l * 0.5 + 0.5) * 255;
    out.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; out.data[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}
```

## A group of similar objects

One builder can get two or three similar objects, which saves some of the reading. More than three makes a long session that costs more than it saves. It is given this as well:

```
Build them one at a time, in the order given, and finish each one (full run, pictures looked at, notes written) before
you start the next. Start each new one from your own last module where the shapes are alike: the helpers, the way you
bake the painting and fix the shading, the side counts that worked. But judge each object on its own. A side count that
passed on one can fail on the next.
You may read and write in all of your objects' folders, and read experiments/baseline/metal-trash-can/, an accepted
build of a similar object.
Don't rush the last one. Each gets the same care as the first.
Your final answer, for each object: triangles before, after and under, and anything the reviewer should look at. Then,
once for the group: which tricks carried over, which didn't, and any rule that was wrong, unclear or missing.
```
