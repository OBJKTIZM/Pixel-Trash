# Prompt variants

An experiment, kept apart from the library and the Field Guide. Planned 2026-12-09 at the owner's ask. It grows out of [spec-weight](../spec-weight/README.md) and [scout](../scout/README.md).

**The question:** the bare prompt makes good models, so what in it does the work? And could a different prompt do better? "Better" means a model with good shape and form, true scale and a good texture, that shows a lot of detail with few triangles, without being starved of them.

## Why

The owner rates the bare prompt's models highly: better textures, better damage and a cuter look than the spec-built models, which are more modular. But the bare prompt has never been tested against changes to itself, so nobody knows which of its lines matter.

The scout models also show a habit: **builders fill their budget.** The small objects land at 265 to 300 of 300 triangles, and the medium ones at 1,200 to 1,400 of 1,500 (the traffic cone 894). The owner has seen 250 to 300 carry most small objects, and some chip bags spend nearly 300 where they may not need them. Prompt E tests whether different wording stops that.

## What is run

- **Seven prompts**, A to G, in [prompts.md](prompts.md): the control, four that each change one thing (story, style, self-check, triangles), one written from scratch, and one with only the mechanics.
- **Four objects**, in [objects.md](objects.md): rotary phone, toaster, fire extinguisher, teddy bear. Each already has a scout model from the control prompt, so A gives a second take of each, and shows how much two takes differ by luck alone. A prompt's difference counts only if it is bigger than that.
- **28 models**, one fresh Sonnet session on high for each, given only its brief ([builder-brief.md](builder-brief.md)). The same builder model as scout, so the results compare with its 100-odd models.
- Every try is kept. Nobody fixes a model afterward.

## How it's judged

- **Blind, by the owner.** One page for each object: its eight models (the seven prompts and scout's first take), in a shuffled order under letters, at the same camera, light and distance. The owner rates charm, whether it reads as the object, and texture, from 1 to 5, then the page shows which prompt made which.
- **Measured:** triangles, texture size, real size, the builder's tokens and time, and whether it looked and fixed (from its notes).

## Rules

- **Nothing here changes the library, the Field Guide, spec-weight or scout.** Findings go to the owner; ideas move only with the owner's go-ahead.
- **Freeze [prompts.md](prompts.md) before the first build.** Date any change.
- **One session builds each model.** It may look at its own work and fix it inside that session (except under D). Nobody fixes it afterward.
- **The builder opens nothing but its brief** and its own folder: not `library/`, `field-guide/`, or any other experiment.
- **Models are made from code** (`<object>-<prompt>/model.js`, kept). GLB files and pictures are ignored by git.

## Tools

Copied from scout's (2026-12-09), so the pictures match: the same three.js, light, ground and views.

```
node experiments/prompt-variants/tools/shoot.mjs "rotary phone a" ...
node experiments/prompt-variants/tools/shoot.mjs all
```

Writes `models/<name>.glb` and four pictures (hero, back, top, near), and the measurements into `results/variants.json`. By hand: `node experiments/prompt-variants/tools/serve.mjs`, then `http://localhost:4192/experiments/prompt-variants/tools/stage.html?object=toaster a`.

## Status

- 2026-12-09: planned. The prompts are a draft, waiting for the owner's go-ahead. Nothing built.

## Files

```
README.md         this page
prompts.md        the seven prompts
objects.md        the four objects and their budgets
builder-brief.md  what each builder is given
tools/            the stage, the server and shoot.mjs, copied from scout; sources.json names the 28 models
<object>-<prompt>/ a builder's model.js and notes.md
results/          measurements (variants.json)
models/           GLB files and pictures, ignored by git
```
