# Tiers

An experiment, kept apart from the library and the Field Guide. Started 2026-12-25, from the owner's review of the whole project.

**The question:** what is the fewest triangles that still capture an object, not as "a cube with a handle" but with each of the features it is known for? And can those features be ranked, so the lowest model keeps the right ones and each step up adds the next?

## The idea

Every object has features. Each feature gets two answers.

**Its tier**, how much the object needs it:

| Tier | The test | Tea kettle | Remote control |
|---|---|---|---|
| 1. Identity | Take it away and people call it something else | Body, spout, handle arch | Long slab, the field of buttons |
| 2. Character | Take it away and it looks generic or unfinished | Lid and its knob, handle grip | Direction ring, power button, number block |
| 3. Detail | Only noticed up close | Lid seam, rivets, base ring | Single buttons, their labels, battery door |

**Where it sits:** sticking out of the outline, or lying on the surface. A feature that sticks out can only be shape: painted on, it is gone when the model turns. A feature on the surface may be paint.

Repeated small things are one feature, a cluster, with the standouts named apart: a remote is a button field, a direction ring and a power button, not a hundred buttons.

## Three steps

| Step | Shape | Paint |
|---|---|---|
| **Lowest** | Tier 1, in the outline | Everything else paint can carry |
| **One up** | Tier 2 features that stick out | Tier 2 on the surface, and tier 3 |
| **Two up** | Tier 3 gets real steps, round parts get smoother | Print and fine marks |

The steps are built from one description of the object, each a rebuild and never a thinned copy, sharing one texture.

## Two checks

- **Black shadow:** the model filled black and turned through eight views. Every tier 1 feature should be there.
- **Naming:** one step alone, textured, at its judging distance, shown to a viewer who hasn't been told what it is.

The owner makes the final call on every model.

## The first batch

Eight objects, picked 2026-12-25 for different kinds of shape. Most already have a model, so each result has a before.

| Object | Kind of shape | Models before | Folder |
|---|---|---|---|
| Paper cup | Round | 76 to 284 (cup detail) | `paper-cup/` |
| Milk carton | Flat faces | 20 (built to spec) | `milk-carton/` |
| Stovetop kettle | Round, with parts sticking out | 415 (scout) | `stovetop-kettle/` |
| Remote control | Flat slab | none | `remote-control/` |
| Teddy bear | Soft | 1,270 (scout), 481 (baseline) | `teddy-bear/` |
| Bicycle | Frame | 2,502 (scout), 826 (baseline) | `bicycle/` |
| Toaster | Box-shaped | 282 and 268 (scout, two takes) | `toaster/` |
| Boombox | Machine with many parts | 1,258 (scout) | `boombox/` |

The paper cup and the milk carton are the owner's anchors: already close to the idea.

## How it runs

One manager session keeps the rules and reviews. A fresh Opus session builds each object from [brief.md](brief.md), writes its card and its notes, and says where the rules were unclear or wrong. The notes matter as much as the models: this batch is for working the technique out.

## Round two

Started 2026-12-25, after the owner looked at round one and called it a great success. What round one found is in [learnings.md](learnings.md). Round two keeps the same eight objects and the same sessions, working from [brief-2.md](brief-2.md). It tries two proposals, neither agreed yet:

- **A far step below lowest:** the fewest triangles at which the object is still named at ten times its judging distance. For distance and for piles of hundreds. "Lowest" then means the fewest that still looks right up close.
- **Damage, apart from wear,** on the toaster, the stovetop kettle and the milk carton: five kinds, from paint to split open, each measured for what it costs.

## Round three

Started 2026-12-25, on the owner's go-ahead. Round two found that damage is cheap in triangles and dear in texture: each damaged copy drew its own copy of the object's texture. Round three rebuilds the same damage on the same three objects with no new texture, from [brief-3.md](brief-3.md). What it may use instead: moved corners, parts left out, darkening on the corners, and one shared damage sheet, [damage/sheet.js](damage/sheet.js), that every object can use.

**The owner's verdict: no.** It saved the texture but looked like stickers, and was a downgrade from wear designed for each object. The sheet is not to be used on models. It and the shared versions stay as a record.

## The knives pass

Started 2026-12-25, on the owner's ask: try the system on one family. Thirteen knives, the five the library has and eight it lacks, from [brief-knives.md](brief-knives.md). One session builds a family generator and the five library knives from it (`knives/`). Two sessions build the eight missing knives by hand. Then the eight are put through the generator, to see whether one set of rules holds for knives it wasn't written around. Two steps only, lowest and one up. Wear is painted for each knife.

It ran the same day. One set of rules held for the shape: the generator built eight knives it had never seen, within ten triangles of the hand-built ones, from descriptions of about 25 lines. It did not hold for wear and marks, where the hand-built knives are better on all eight. The five library knives went from 1,012 triangles to 308. The eight built from descriptions are in `<knife>-family/`, and the knife block takes its knives from the generator. See [learnings.md](learnings.md).

## Rules

- **Nothing here changes the library, the Field Guide or another experiment.** Findings go to the owner; ideas move only with the owner's go-ahead.
- **The old models stay.** A tiers model sits beside them, and never replaces them.
- **A builder writes only in its own folder.** It doesn't commit.
- **Models are made from code** (`<folder>/model.js`, kept). GLB files and pictures are ignored by git.
- "Lowest" is a working word. The owner also calls it the baseline, which [the baseline experiment](../baseline/README.md) uses for a looser rule: keep the detailed model's look. Which word stays is open.

## Tools

The room, light and views are scout's and baseline's, so the pictures match.

```
node experiments/tiers/tools/shoot.mjs "stovetop kettle"
node experiments/tiers/tools/shoot.mjs "stovetop kettle" --old
```

It draws every model of the object side by side, textured, as wireframe and as a black shadow, and counts triangles by part. It also draws every step at ten times the judging distance, each step without its wear, and the lowest step with each kind of damage. Pictures for the naming check go in `models/check/` under names that give nothing away. [sources.json](sources.json) lists each object's old models.
