# What a builder is given

Read [README.md](README.md) first: it holds the idea, the tiers and the three steps. This page is how to work. Your own message names your object, its folder and what is special about it.

This batch is for working the technique out. Where a rule here is unclear, wrong for your object, or missing, decide for yourself, carry on, and write it in your notes. That is the most useful thing you can bring back.

## What you make

Three files in `experiments/tiers/{folder}/`:

1. **`card.md`**: the object's card, written before you build.
2. **`model.js`**: one module that builds all three steps.
3. **`notes.md`**: what you found, under 300 words.

## 1. The card

Write it first, and keep it under about 40 lines.

```
# {Object}

Size: the real size in mm, and its size class.

| Feature | Tier | Sits | Lowest | One up | Two up |
|---|---|---|---|---|---|
| Dome body | 1 | outline | shape | shape | shape |
| Lid knob | 2 | outline | missing | shape | shape |
| Lid seam | 2 | surface | paint | paint | shape |

Clusters: which repeated small things count as one feature, and which standouts are named apart.
Clean colours: each part's colour as it left the shop, at its true strength.
Materials: what each part is made of.
Wear: how this object ages, and where.
Triangles planned: lowest, one up, two up, each as a sum by part.
```

- 5 to 9 features. Tier 1 holds 2 to 4 of them.
- The tests for each tier are in the README. Rank by what the object is known for, not by what is easy to build.
- A tier 1 feature must read as itself. A spout is a spout, not a peg. If it would cost a lot, that is a finding: say so and build it anyway.
- A feature that sticks out and isn't built at a step is "missing" there. Say what the object loses.

## 2. The model

- One JavaScript module for three.js 0.187. Import only `import * as THREE from "three"`. Draw every texture on a canvas in code and load no files. It stands on its own: copy in any code you need from an old model, never import it.
- `export default function make(step = "lowest", opts = {})`. `step` is `"lowest"`, `"one up"` or `"two up"`, and each returns a `THREE.Group`.
- Metres, Y up, the front facing +Z, standing on the ground at y = 0. `MeshStandardMaterial` only, and no shader edits: it must survive export as a GLB file.
- **One description, three steps.** Hold the fullest version of every part once, and let each step choose what to build from it. Each step is a rebuild, never a thinned mesh.
- **One texture set for all three steps,** 512 px for a small object, 1024 px for a medium or large one. A feature that is paint at one step and shape at the next keeps its place in the texture.
- **Name each mesh** by its feature on the card.
- **Colour in two passes.** First the clean colours, at their true strength. Then the wear, in its own function, heavy in a few places and leaving at least half the surface clean. `make(step, { clean: true })` skips the wear pass. Recent models went grey because age was mixed into the base colour; this keeps them apart.
- Every triangle has a job: it makes the outline, holds a fold you can see from the judging distance, or stops something looking wrong. No faces nobody can see.

Triangle counts are a result here, not a budget. Don't aim at a number and don't fill one.

How to build cheap parts is already worked out. Read [the baseline rules](../baseline/rules.md) and [low from the start](../../library/docs/low-from-the-start.md) for side counts, tubes, cut-outs and soft shapes. Where they say "keep the detailed model's look", this experiment's tiers win.

## Looking at it

From the repo root:

```
node experiments/tiers/tools/shoot.mjs "{object}" --quick
```

It draws your three steps beside the object's old models and prints triangles. Then read, in `experiments/tiers/models/`:

- `{folder}-near.png`: what a player sees at the judging distance.
- `{folder}-shadows.png`: every model as a black shadow, turned through eight views.
- `{folder}-sheet.png`: textured, wireframe and shadow, close up. Read it when something looks wrong.

The old models' pictures are there already, as `{folder}-old-*.png`.

Finish with a full run, the same command without `--quick`. It also prints triangles by part, triangles nobody can see, and flat faces cut into more than they need.

## Two checks before you finish

1. **Black shadow.** In `-shadows.png`, find each tier 1 feature in the lowest row. Each should show in most of the eight views.
2. **Naming.** Start a fresh subagent that knows nothing about your task. Give it only the path of `experiments/tiers/models/{folder}-alone-lowest.png` and ask: "What is this object? Name each part of it you can see." Do the same for one up. Write its answers word for word in your notes. Don't rebuild to chase a better answer more than once.

## 3. The notes

`notes.md`, under 300 words:

- Triangles by part for each step, and the old models' counts beside them.
- The black shadow check and the naming answers.
- What the lowest model loses, in plain words.
- **Where the rules were unclear, wrong or missing,** and what you did.
- What you would change in this brief.

## How to work

Everything in your session is read again at every step, so steps are what cost.

- Read the README, this page, the two rule pages, and your object's old model and its pictures together, in your first step or two.
- Write the card, then the whole module in one go. Then look, list everything that is wrong, and fix it all in one edit.
- At most 8 looks (runs of `shoot.mjs`), the full run included. After the eighth you stop, and say what is still wrong.
- Several commands that don't need each other's result go in one step. Print little.

## Limits

- Write only in `experiments/tiers/{folder}/`. Keep scratch files out of the repo.
- Don't edit `sources.json`, the tools, the README or this page. If a tool is wrong or missing something, say so in your notes.
- Don't commit, and don't use git. Other sessions share this folder.
- Read what you need under `experiments/` and `library/docs/`. Change nothing there.
- No web searches, unless your object has no old model and you need its real size.
- Say "the owner", never a personal name, in anything you write.
