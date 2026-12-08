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

## Revision takes (2026-12-07)

For the litter's second takes (see [objects.md](objects.md)). The same prompt and mechanics as above, with the folder `{slug}-take-2/` and the object name `{object} take 2` for shoot.mjs, and this added after the prompt:

```
This is a second take. The first take is in experiments/scout/{first-slug}/ (model.js and notes.md) and its
pictures are experiments/scout/models/{first-slug}-*.png. Look at them first. You may start from its code or
write new code. Leave the first take's files as they are.

The owner's note on the first take: "{note}"

Real facts: {facts}

Fix what the note and the facts point at, and anything else you see. The object should be recognisable at
arm's length and true to the real thing's size.
```

The builder may read the first take's folder and pictures; everything else in the rules above stays.

Third takes (2026-12-07) use the same block, naming every earlier take, and may add: `The owner's reference photo: experiments/scout/models/{slug}-ref.png. Look at it.`

## Real facts (2026-12-08)

From the fifth batch on, the brief adds one line after the prompt, before the mechanics, from [objects.md](objects.md): `Real facts, for reference: {facts}`. The prompt itself is unchanged.

The mechanics also add, for packaging: `Don't use real brand names or logos; invent any printing.` (This repo may become public.)
