# What a builder is given: the light process

The standard process since 2026-12-24, when the owner accepted the six-object test. The same rules as before, with less trying and no "under" version. Newer briefs in `briefs/` send the builder here instead of to [builder-brief.md](builder-brief.md), which was the full process.

```
How to work:
- Write one JavaScript module for three.js 0.187 at experiments/baseline/{folder}/model.js, from the repo root. Import
  only `import * as THREE from "three"`. Draw every texture on a canvas in code; load no files. It must stand on its own:
  copy in any code you need from the detailed model, never import it.
- Units are metres, Y is up, the front faces +Z. Use MeshStandardMaterial. No shader edits: everything must survive being
  exported as a GLB file.
- There is no "under" version, whatever rules.md says: `make("under")` returns null.
- Look at it by running, from the repo root: node experiments/baseline/tools/compare.mjs "{object}" {folder} --quick
  Then read two pictures: experiments/baseline/models/{folder}-near.png, which is what a player sees, and -around.png,
  the same from the front, the side and above. Read another only to settle a question.
- Finish with a full run (the same command without --quick). It prints triangles, hidden and spare triangles, and how far
  the outline moved.
- Write experiments/baseline/{folder}/notes.md, under 200 words: the triangles by part, what moved into the texture, and
  what still looks different from the detailed model.
- Keep your own scripts and test pictures in a scratch folder with your object's name, out of the repo.
- Read only: experiments/baseline/rules.md, this file, your brief, the detailed model's files named in it, your own folder,
  and experiments/baseline/models/. Write only in your own folder. No web searches. Don't commit, and don't use git.

Do it in few steps. Everything in your session is read again at every step, so steps are what cost.
- Read rules.md, your brief, the detailed model and its two pictures together, in your first step or two.
- Decide the whole model before you write: a list of parts, each with its triangles and its reason. Take the side counts
  and part shapes that rules.md says work. Don't search for the exact floor: when two counts are close, take the higher
  one and move on. Most objects end at 30 to 50% of the detailed count. If yours is above that, look again at its
  biggest part before you finish.
- Write the whole module in one go. Then look, list everything that is wrong, and fix it all in one edit.
- At most 6 looks (runs of compare.mjs), the full run included. After the sixth you stop, and say what is still wrong.
- Several commands that don't need each other's result go in one step. Print little.
```

At most one round of fixes after the review.
