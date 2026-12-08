# What each builder is given

The bare prompt ([prompt.md](prompt.md)) with its blanks filled from [objects.md](objects.md), then the mechanics below, which say nothing about the design. Then the scout sheet, which changes only the final answer.

```
You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
<the prompt, with {object}, {triangles} and {texture} filled in>
---

How to work. These are mechanics only:
- Write your module to experiments/scout/{slug}/model.js, from the repo root. Import three.js as `import * as THREE from "three"`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js".
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "{object}"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/{slug}-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model.
- When you're done, put your few lines, then the scout sheet, in experiments/scout/{slug}/notes.md, and give the same as your final answer.
- Read and write nothing else. Not library/, not field-guide/, not experiments/spec-weight/, not any other folder in experiments/ (the tools' code included), and no other project on this computer. Don't search the web. Don't commit.

The scout sheet, under your few lines, five short labelled lines:
- Silhouette: what makes it read as a {object} from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds of {object} you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Change: what you would change with more time.
```

The scout sheet asks for no new design choices. It only has the builder say, in one place, what it noticed.
