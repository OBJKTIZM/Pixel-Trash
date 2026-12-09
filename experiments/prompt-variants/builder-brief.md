# What each builder is given

Scout's brief ([../scout/builder-brief.md](../scout/builder-brief.md)), first section only: its prompt from [prompts.md](prompts.md) with the blanks filled from [objects.md](objects.md), then these mechanics, which say nothing about the design. No real facts, group sheet or standard answers, as in scout's first takes, so the prompt is the only thing that differs.

Every builder is a fresh Sonnet session on high, as in scout, with this brief and nothing else.

```
You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
<the prompt, with its blanks filled in>
---

How to work. These are mechanics only:
- Write your module to experiments/prompt-variants/{slug}/model.js, from the repo root. Import three.js as
  `import * as THREE from "three"`. Addons are at "three/addons/...", for example
  "three/addons/utils/BufferGeometryUtils.js".
- To look at it, run from the repo root: node experiments/prompt-variants/tools/shoot.mjs "{name}"
  It prints triangles, materials, textures and size. It saves pictures as
  experiments/prompt-variants/models/{slug}-hero.png, -back.png, -top.png and -near.png. The near picture is
  taken from the distance the model will be judged at. Read the pictures to see your model.
- When you're done, put your few lines, then the scout sheet, in experiments/prompt-variants/{slug}/notes.md,
  and give the same as your final answer.
- Read and write nothing else. Not library/, not field-guide/, not any other folder in experiments/ (the
  tools' code included), and no other project on this computer. Don't search the web. Don't commit.
- Don't use real brand names or logos; invent any printing.

The scout sheet, under your few lines, five short labelled lines:
- Silhouette: what makes it read as a {object} from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds of {object} you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Change: what you would change with more time.
```

**D only** (no self-check): the second mechanic reads instead

```
- To check it builds, run from the repo root: node experiments/prompt-variants/tools/shoot.mjs "{name}"
  It prints triangles, materials, textures and size. Don't open the pictures it saves.
```

The scout sheet is kept for every prompt, as scout's first takes had it, so the notes compare. It asks for no design choices; it only has the builder say what it noticed.
