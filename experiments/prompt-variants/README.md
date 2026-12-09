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

Writes `models/<name>.glb` and four pictures (hero, back, top, near), each also as `-wire` with every triangle's edges drawn over it, and the measurements into `results/variants.json`. Scout's first takes are drawn here too, as `rotary phone s` and so on, read from scout's folders and never changed (`sources.json` says where), so all eight pictures of an object match. By hand: `node experiments/prompt-variants/tools/serve.mjs`, then `http://localhost:4192/experiments/prompt-variants/tools/stage.html?object=toaster a`.

## Status

- 2026-12-09: planned; the owner gave the go-ahead and prompts.md was frozen. Each builder's exact brief is in `briefs/`.
- 2026-12-09: **all 28 built**, in two waves of 14, one Sonnet session on high each. None failed and none broke a rule; the D builders say they didn't open their pictures. All re-measured one at a time afterward (`shoot.mjs all`), since builders running at once can overwrite each other's lines in `results/variants.json`. About 2.3 million tokens in all, 59,000 to 104,000 a model ([results/cost.json](results/cost.json)); F cost the most (100,000 on average), G the least (71,000).
- 2026-12-09 (the owner's ask): the sheets have a **Wireframe** toggle (or W) that shows each picture with its triangles drawn over it, and each card shows its triangle count, to judge how well it is built. The count shows before the reveal, so F's low counts on the medium objects may give it away.
- 2026-12-09: **rated blind by the owner. Findings in [findings.md](findings.md).** In short: the bare prompt as it stands is best; the style line carries shape and form, and the story line the texture; "as few triangles as it needs" makes worse models without saving triangles; a target number (F) halves the medium objects' triangles at a modest cost. Next suggested: the control prompt plus a target number. To see the sheets, run `node experiments/prompt-variants/tools/serve.mjs` and open `http://localhost:4192/experiments/prompt-variants/sheets/` (in the Claude app, the `prompt-variants` server).
- 2026-12-09: **round 2 built** (the owner's go-ahead): prompt H, the control plus "about {target} is usually enough" (250 small, 700 medium), three times on round 1's objects and twice on four new ones, with two more control takes (A) on the new ones. All 28 built in two waves of 14; none failed. All 64 models re-measured in one pass; scout's takes of the new objects are drawn by this stage too. About 2.3 million tokens ([results/cost.json](results/cost.json)). **Waiting for the owner's blind ratings**: the same sheets with `?round=2` (`http://localhost:4192/experiments/prompt-variants/sheets/?round=2`), saved apart in `sheets/ratings-2.json`. The cards show triangle counts, which may give H away on the medium objects.
- 2026-12-09: **round 2 rated blind by the owner** (30 of 40 models; the phones and bears skipped as all alike, with notes). Findings in [findings.md](findings.md#round-2-the-control-with-a-target-number). In short: the target number made models worse (3.32 against the control's 3.89, lower on five of six objects), most of all on small objects whose triangles it didn't change; it saved a quarter of the medium objects' triangles for a small loss. Keep the control as it is. The owner's notes point next at how parts join (floating bear legs, phones like parts stuck together) and at whether 300 is too few for a rotary phone.
- 2026-12-09: **round 3 built**, a detail ladder (the owner's pick): the control prompt word for word on the rotary phone at 300, 600 and 1,200 triangles, three takes a rung (round 1's A and scout's take plus a third at 300), texture kept at 512 px. Built at 244; 440, 536, 450; 1,002, 984, 1,084. No builder used the whole 1,200. About 610,000 tokens. **Waiting for the owner's blind ratings** at `?round=3`, saved in `sheets/ratings-3.json`; the cards hide their triangle counts until the reveal, since the count is what's tested (the wireframe still shows density).
- 2026-12-09: **round 3 looked at by the owner and closed**, with notes, not scores ([findings.md](findings.md#round-3-a-detail-ladder-on-the-rotary-phone)). More triangles didn't make a better phone: the best body is a 300-triangle model, the extra budget went into the dial, and the most expensive phone was no better. The phone seems to need its own steer, not a bigger budget. No more phone builds.
- 2026-12-09: **round 4 built**, the joins line (J, see [prompts.md](prompts.md)) on the teddy bear: J at 1,448, 1,468 and 1,224 triangles against the control's 1,410 and 1,270 (round 1) and a new 1,420. Every J builder says it sank each part into its neighbour; the new control builder did the same unasked. Three of the four new builders went over 1,500 at first and cut back. All four new bears chose a 512 px texture where round 1's two used 1024. About 280,000 tokens. The owner looked at them blind and gave notes.
- 2026-12-09: **round 4 closed by the owner** ([findings.md](findings.md#round-4-the-joins-line-on-the-teddy-bear)). Round 1's control bear wins on everything; the joins line only shifted the limbs inward, without changing the design. **The experiment rests here**; [findings.md](findings.md#where-the-four-rounds-leave-it) sums up the four rounds: the bare prompt as it stands is the best tried, and what it can't fix is how character objects are built.

### Triangles, measured

| Prompt | Rotary phone (max 300) | Toaster (300) | Fire extinguisher (1,500) | Teddy bear (1,500) |
|---|---|---|---|---|
| A. Control | 256 | 268 | 1,220 | 1,410 |
| B. No story | 248 | 290 | 1,094 | 1,420 |
| C. No style line | 200 | 276 | 1,104 | 1,364 |
| D. No self-check | 284 | 260 | 1,244 | 1,380 |
| E. Fewer triangles | 292 | 278 | 1,080 | 1,492 |
| F. Fresh prompt (target 250 / 700) | 252 | 270 | 724 | 724 |
| G. Bare bones | 244 | 152 | 1,020 | 1,304 |
| Scout's first take (control) | 265 | 282 | 1,202 | 1,270 |

- Only F's target number moved the count much: its medium objects came in at about half the others'. E's "as few as it needs" barely did.
- The builders' own notes say B's and G's models came out new or lightly worn more often than the rest (the story line seems to be where the damage comes from). This is from the notes, not a rating.
- Sizes vary: the teddy bears run 32 to 43 cm tall (scout's 52), and C's fire extinguisher is 44 cm tall where the rest are 45 to 55.

### Round 2 triangles, measured

| Object (max) | Control: A, A2, scout's | H, the control with a target | H against the control |
|---|---|---|---|
| Rotary phone (300) | 256, 265 | 248, 228, 268 | 0.95 |
| Toaster (300) | 268, 282 | 270, 222, 249 | 0.90 |
| Car battery (300) | 208, 246, 250 | 232, 252 | 1.03 |
| Gas mask (300) | 276, 282, 272 | 276, 258 | 0.97 |
| Fire extinguisher (1,500) | 1,220, 1,202 | 952, 864, 840 | 0.73 |
| Teddy bear (1,500) | 1,410, 1,270 | 1,004, 1,018, 830 | 0.71 |
| Watering can (1,500) | 1,244, 1,192, 1,284 | 896, 1,064 | 0.79 |
| Boombox (1,500) | 1,040, 1,168, 1,258 | 734, 1,068 | 0.78 |

Round 1's control takes of the old objects are reused, not rebuilt.

- On the small objects the target changes nothing: the control already lands near 250.
- On the medium objects H builds about a quarter fewer triangles, but none reaches 700 (closest: a boombox at 734). F's fresh prompt, with the same number, came in at 724 on both. The number alone moves the count part of the way; something else in F moved it further.
- Two builders reached for three.js add-ons the stage doesn't have (RoundedBoxGeometry, ConvexGeometry) and made do. The stage's copy of three.js is the Field Guide's, which carries only BufferGeometryUtils, SkeletonUtils, loaders and exporters. The same was true for every builder in both rounds, so it favours no prompt.
- The watering cans run 66 to 77 cm long, spout to handle, under every prompt: long for a 5 to 10 litre can.

## Files

```
README.md         this page
findings.md       what the owner's ratings say
prompts.md        the seven prompts, and the later H and J
objects.md        the objects and their budgets, both rounds
builder-brief.md  what each builder is given
briefs/           each builder's exact brief, as it was given
tools/            the stage, the server and shoot.mjs, copied from scout; sources.json names the 64 models
sheets/           the blind rating sheets; ratings.json holds the shuffled order and the owner's ratings; ratings-2.json to ratings-4.json, rounds 2 to 4
<object>-<prompt>/ a builder's model.js and notes.md
results/          measurements (variants.json) and each builder's tokens and time (cost.json)
models/           GLB files and pictures, ignored by git
```
