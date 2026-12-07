# Spec weight

An experiment, kept apart from the library and the Field Guide. Started 2026-12-07.

**The question:** do the library's detailed specs make better models than a short brief, or do they lose the charm a short brief keeps?

## What we found before starting

The owner's Trailer Park Simulator pack looks good, and was made in a similar way. Claude wrote each piece as three.js code (the same version, 0.187), with Opus handing each piece to a Sonnet session on high. Each piece was built in one pass, with no fixes afterward.

But the pack wasn't built from a prompt alone. Each piece had a short card of about 60 to 100 words: what it is, its size, how it lies, its materials, its must-haves, its copies, and a triangle budget. Every builder also read about 3,000 words of shared rules and a list of known failures.

A library spec runs about 1,000 to 2,000 words for each object. Its builder also reads several thousand words of shared lists and builder notes, a recipe page, and part of the map.

So both routes have shared rules of a similar size. The difference is how much each object gets, and what kind of thing it says:

- **The pack's card** says what the piece is and what it must show.
- **The library's spec** fixes measurements, parts, variants, states and damage, so one object can make many models.

The two also handle materials differently. The pack splits a piece by what it's made of (painted steel, tinplate, plastic), with up to two textures. The library gives each model one texture.

## Three levels of brief

| Level | What the builder gets | Where the models come from |
|---|---|---|
| **Bare** | One paragraph, [prompt.md](prompt.md), and nothing else | Built here |
| **Card** | The pack's card for the piece, and its rules | Already built in the pack |
| **Full** | The library spec, and its rules | Already built by the probes |

The objects are in [objects.md](objects.md).

## How it's judged

Two separate scores, so one can't hide the other:

- **Look**, judged by the owner. Each object gets one sheet: every level side by side and named, with the same camera, light and background, at its judging distance and close up. It was planned as blind, but the owner knows the models and specs well enough to tell the levels apart. So on 2026-12-07 they asked for the names to show. The owner rates:
  - charm,
  - whether it reads as the object,
  - whether the set looks like one style.
- **Library fitness**, measured. Triangles, texture size, real size, the pivot point, named parts, and how far the model can change: variants, damage, and the browser's choices.

We also record what each level cost: words read, sessions, and spec revisions. The library specs went through three or four drafts. That effort is part of the answer.

## Rules

- **Nothing here changes the library or the Field Guide.** Findings go to the owner, and ideas move only with the owner's go-ahead.
- **Freeze [prompt.md](prompt.md) before the first build.** Date any change.
- **One session builds each object at each level.** The builder may look at its own work and fix it inside that session. Nobody fixes it afterward. Every try is kept, and its notes say which model built it.
- **The bare builder never opens `library/`, `field-guide/` or the pack.** Its session gets only prompt.md.
- **Pack pieces are all rights reserved.** Export them as GLB files into `models/`, which git ignores. Never copy the pack's code into this repo.
- **Code made here is kept.** GLB files are made from it and aren't committed.

## Steps

1. **Export the pack's pieces** in [objects.md](objects.md) to `models/card/`. Do it from the pack's current code, because the older export predates its newest pieces and its wear changes. Only read the pack's repo; change nothing there.
2. **Export the probes' models** for the same objects to `models/full/`, at each probe's first variant and state. The pack's pieces come dumped and broken, but a probe's first model is clean and new. So each probe's first damage goes to `models/full-damaged/` as well, and the sheets show both.
3. **Build the bare level:** one fresh session for each object, given only prompt.md and the mechanics in [bare/README.md](bare/README.md). Code goes to `bare/<object>/`, and models go to `models/bare/`.
4. **Full specs for the small objects.** With the owner's go-ahead, the spec and probe sessions write and probe specs for the traffic cone, frying pan and claw hammer, the usual way.
5. **Make the sheets.** One page shows every level's pictures with the same camera and light. The owner rates them.
6. **Write [findings.md](findings.md):** the scores, what each level does well, and what to change, if anything.

## Status

- prompt.md was frozen on 2026-12-07.
- **Step 1 is done** (2026-12-07): all 16 pack pieces are exported. Each is the copy that seed 1 gives, since a pack piece varies from copy to copy.
- **Step 2 is done** (2026-12-07): the 10 probes are exported, clean and damaged.
- **Step 3 is done** (2026-12-07). All 16 bare builders finished in one session each, and none broke a rule.
  - Each object took 2 to 5 minutes and about 70,000 to 100,000 tokens.
  - Every model is inside its class's triangle budget and uses one texture.
  - The shopping cart's wire mesh is a see-through texture, which the prompt doesn't forbid and the library doesn't do.
  - Each builder's own notes, including what it would change, are in `bare/<object>/notes.md`.
- **Step 5's sheets are built** (2026-12-07) and the owner is rating them. The levels are named (not blind).
- Steps 4 and 6 are not started.

## Rating the sheets

Run `node experiments/spec-weight/tools/serve.mjs` from the repo root, then open `http://localhost:4190/experiments/spec-weight/sheets/`. In the Claude app, it's the `spec-weight` server.

The sheets have three parts:
- **One page for each of the 16 objects.** Its levels are named and in a fixed order: bare prompt, pack card, full spec clean, full spec damaged. The 10 objects in both get all four; the small ones get the first two. Each model shows its measurements. Rate its charm, and whether it reads as the object, from 1 to 5.
  - Click a picture to turn it.
  - "At 2 m" (or 0.6 m) shows the model at its real pixel size from its judging distance.
- **The sets.** Each level's 10 shared objects in a row. Rate how much each looks like one style.
- **Summary.** Averages the scores for each level, with its median triangles.

Ratings save to `sheets/ratings.json` as they're made, so a sheet can be left and picked up again.

## Tools

Every level goes through the same stage. It uses the same three.js, seeded randomness, room light, sun and ground for each, and the same views.

```
node experiments/spec-weight/tools/shoot.mjs <bare|card|full|full-damaged> <object ...|all>
```

For each object, this writes `models/<level>/<object>.glb` and four pictures:
- **hero:** the front three-quarter view;
- **back;**
- **top;**
- **near:** at the library's judging distance, cropped as the probes do.

It also writes the measurements to `results/<level>.json`.

To turn a model around by hand, run `node experiments/spec-weight/tools/serve.mjs`, then open `stage.html?level=card&object=traffic cone`.

The server sends the pack's code as it is on disk, with two changes for a plain browser: its JSON import gets an import attribute, and its build-tool settings read as off. Nothing in the pack's repo is changed.

## Files

```
README.md     this page
objects.md    the objects and where each level's version comes from
prompt.md     the bare prompt
bare/         the bare level's code and notes, one folder per object
tools/        the stage, the server, shoot.mjs and sources.json (where each level's model comes from)
results/      measurements for each level
sheets/       the rating sheets and the owner's ratings (ratings.json)
findings.md   the result (not written yet)
models/       GLB files, ignored by git
```
