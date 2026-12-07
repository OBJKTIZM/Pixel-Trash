# Triangle steps in the probes

- **Rule:** [shared lists](../../library/docs/shared-lists.md), "Triangle steps" (proposed 2026-12-05).
- **Done:** 2026-12-06, for the backlog's "A triangle target" (the owner's go-ahead). The drink can was the worked example. Three helper agents then built the other ladders, and the results were checked here.
- **Built:** every whole model of all 12 probes, at every step of its ladder. Evidence: `steps` on each model in `results.json`.
- **Result:** 11 of 12 probes have a ladder, and every whole model passes at every step: 83 of 83. Nothing else in the results changed, apart from the paint can's triangle verdicts, which the tool fix below turned from fail to pass.

## How a build takes a step

| Where | What it holds |
|---|---|
| `ladder` (a build export) | `{ down: [...], up: [...] }`. Each step is `{ rule, what, set }`: `rule` is the shared lists' number, `what` the step in words, and `set` the build's own settings. A step applies on top of the ones before it. |
| `build(spec, { step })` | A whole number. 0 builds the model as the probe always has, −1 is one step down, +1 one step up. Damaged models ignore it. |
| `triangleSteps(build, spec, ladder, options, [lo, hi])` | Builds every step and counts it, closures apart: `[{ step, rule, what, triangles, inRange, changes }]`, lowest first. `changes` is false where a step does nothing on this variant, like the cart's coin lock on a cart that has none. |
| `stepFor(steps, target)` | The step nearest a triangle target, among those in range that change something. |
| A marker | A piece moved into the texture leaves an empty object with its name (`userData.marker`, and `userData.part` like any piece), so a click still finds it. |

For the browser's triangle slider:
1. Call `triangleSteps` with the object's range: its class's range, or the spec's own triangle exception, times 1.75 for glass.
2. Show the steps that are in range and change something.
3. Send the chosen one as `step`.

`stepFor` turns a typed triangle count into a step. The model as built is step 0. The rule's slider starts in the middle of the range, but step 0 is often not there (see below).

## The ladders

Triangle counts for each probe's first variant and state. As built is bold; a count outside the range is marked *out*.

| Probe | Range | Down | As built | Up |
|---|---|---|---|---|
| Beer bottle | 175 to 525 | 408 | **432** | 456, 504 |
| Bottle cap | 20 to 100 | 60 | **80** | 96 |
| Drink can | 100 to 300 | 220 | **244** | 292, 340 *out* |
| Paint can | 100 to 400 | 292 | **316** | 388 |
| Hand truck | 300 to 1500 | 744, 840, 840, 920 | **944** | 1104, 1224 |
| Lawn chair | 300 to 1500 | none | **348** | 444, 540 |
| Shopping cart | 300 to 1500 | 790 | **790** | 854, 1142 |
| Range | 300 to 1500 | 612, 828 | **852** | 980, 1136, 1208 |
| Refrigerator | 500 to 3000 | 200 *out*, 232 *out*, 368 *out*, 368 *out* | **388** *out* | 580, 1252 |
| Filled trash bag | 300 to 1500 | 270 *out*, 346 | **442** | 634 |
| Sandbag | 300 to 1500 | 260 *out*, 348 | **444** | 604 |
| Cardboard box | 300 to 1500 | none | **56** *out* | none |

A count repeated next to itself is a step that changes nothing on this variant:
- the hand truck's casters (the standard truck has none);
- the cart's coin lock (only the European trolley has one);
- the early fridge's big top round.

What each ladder does, in the rule's order:

| Probe | Down | Up |
|---|---|---|
| Beer bottle | 4: the inside drops its shoulder ring | 5: the foot's round gets a middle ring. 2: the shoulder gets a ring each side of its middle. |
| Bottle cap | 6: 8 sides to 6 | 5: the shoulder's slant becomes a round |
| Drink can | 2: the bottom's dome drops its middle ring | 2: the shoulder's curve, then the foot's, get a ring each side of their middle |
| Paint can | 5: the top seam's flat top and inner drop become one bevel | 1: the lid's groove is modeled |
| Hand truck | 1: valves and the strap's ratchet into the texture. 2: the straps' bow and the guards' arc lose rings. 3: casters to 6 sides. 5: tire shoulders to one bevel. | 6: wheels to the class's top count. 2: the rails' and handle's bends curve. |
| Lawn chair | none | 2: the seat and back frames' bends curve, then the base braces' |
| Shopping cart | 1: the coin lock into the texture | 6: casters to 16 sides. 2: the side tubes' and base frame's bends curve. |
| Range | 3: knobs to 6 sides. 5: rounded edges to one bevel. | 6: burners to 16 sides. 5: edge rounds in 4 pieces. 3: knobs and the handle bar to 12 sides. |
| Refrigerator | 1: hinge covers into the texture. 2: a big top round in 2 pieces (early fridge). 5: door edges and small rounds to one bevel, then door edges hard. | 5: door edges, then the cabinet top and door corners, in a quarter of the class's top side count |
| Filled trash bag | 2: the lump drops 3 smoothing rings. 6: 16 sides to 12. | 2: rings between each pair on the upper half |
| Sandbag | 2: the body and neck drop smoothing rings. 6: 16 sides to 12. | 2: rings on the closed end and the gather |
| Cardboard box | none | none |

**No ladder for the cardboard box.** It is flat panels and sharp folds, built at 52 to 120 triangles, far under its class's 300. Its folds are must-haves, it has no rings or rounds, and the recipe says to print tape and handle holes rather than model them.

Every new choice is a probe guess, marked `// step guess:` in the code. The main ones:
- which rings only smooth a curve;
- which parts count as small;
- how many sides a part gets going up;
- how far a bend piece turns: 30° at most, so a right angle is three.

## What the rule could add

These are suggestions for the owner. The probes changed nothing in the library.

| # | What the probes met | Suggestion |
|---|---|---|
| 1 | **Small objects can hardly move.** The small class has one side count, 12, so rule 6 does nothing on the bottle, the can or the paint can. Their ladders have one to three steps. | Give the small class a range of sides (say 10 to 16), or accept short ladders for small objects |
| 2 | **Step 0 is rarely the middle of the range.** The rule's slider starts in the middle, but most models were built well off it. The fridge is built at 388, under its 500 floor, so only its up steps are in range. | Start the slider at the model as built, or let the recipe aim the build at the middle |
| 3 | **The bottom step can fall under the range:** on the first variant, the fridge's, the trash bag's and the sandbag's | Say whether a slider stops at the range's floor even when a step below would still read |
| 4 | **Going up has no counts.** "The same steps backwards" doesn't say how many sides a small round part or a smoother curve gets. The probes went to 12 sides, or to the class's top count, in one step. | Give going up its own short list, or the counts |
| 5 | **A wheel is a "small round part" in rule 3.** The cart's casters are a must-have and its main round parts, so they went under rule 6. The hand truck's casters went to 6 sides under rule 3. | Say which wheels count as small: by size against the object, perhaps |
| 6 | **A piece moved into the texture isn't drawn there yet.** It leaves a marker with its name, but the layout has no spot for its picture, and the layout must never change. | Let the texture layout keep a small spot for pieces that may move into it, or let them print over the part they sit on |
| 7 | **Closures count apart,** so a step on a cap or cork changes nothing on the bottle's count | Say whether closures get their own steps |
| 8 | **The bottle's label back,** 48 triangles seen through the glass, has no rule | Say whether a label's plain back may drop going down |
| 9 | **Some ladders start above the recipe.** The range's 6 mm edge round is built in 3 pieces, though the panel box recipe now makes a round under 10 mm one bevel. The hand truck's and cart's bends at step 0 are sharp mitres, below the recipe's "never less than one" piece. | Nothing for the rule: the builds' step 0 should follow the recipe when they are next probed |
| 10 | **The paint can's exception keeps the lid's groove in the texture** under 400. Its up step models the groove anyway. | Say whether an exception's "in the texture" stops a step up from modeling it |

## Changes to the probe tools

- **`probe.js`:**
  - new helpers `detailAt`, `smoother`, `marker`, `triangleSteps` and `stepFor`;
  - `nameParts` also names markers.
- **`probe.html`:**
  - `stepCheck`, saved as `steps` on each whole model; the named-parts check counts markers;
  - **a fix:** the triangle range now takes a spec's own triangle exception. The paint can's [100, 400] was ignored before, so its gallon failed the triangle check at 316 and 340. It now passes.
- **`run.mjs`:** the summary line gives "triangle steps pass X of Y".
- **Builds:** all but the cardboard box have a `ladder` and take `step`. Step 0 is the model as before. Two builds also changed how they measure, so that a step's added rings don't confuse the measuring code: the bottle's neck base and the cap's skirt top.

## After the agreed answers (2026-12-06)

The owner agreed answers to the findings above. The bottle and cap were rerun on their drafts. The drink can, paint can, range and refrigerator were re-probed on their new drafts, which carried the spec fixes. The other six probes still run on older drafts and keep the ladders above until they are next probed.

**What changed in the tools:**
- `triangleSteps` marks each step `under` or `over` the range.
- `stepFor` picks any step that changes something and isn't over the top. The slider starts as built and may go under, marked under.
- `marker(name, at, on)` names the part a moved piece is printed over. The check asks that it be a part the model has.

**The ladders now,** first variant and state (as built is bold):

| Probe | Range | Down | As built | Up |
|---|---|---|---|---|
| Beer bottle | 175 to 525 | 340, 408 | **432** | 576 *over*, 608 *over*, 672 *over* |
| Bottle cap | 20 to 100 | 60 | **80** | 96 |
| Drink can | 100 to 300 | 184, 220 | **244** | 324 *over*, 324 *over*, 388 *over*, 452 *over* |
| Paint can | 100 to 400 | 252, 284 | **308** | 380, 440 *over* |
| Range | 300 to 1500 | 468, 484 | **514** | 578, 998, 1082 |
| Refrigerator | 500 to 3000 | 216 *under*, 248 *under*, 896, 896 | **916** | 1076, 1588 |

How each answer landed:

| Answer | In the builds |
|---|---|
| Small objects take 10 to 16 sides | The bottle, can and paint can step down to 10 and up to 16. Each is still built at 12: the rule gives no count to start at. |
| Going up has counts | Main round parts to the top count in one step; small round parts back to 12; a smoother curve gets a ring each side of its middle |
| A must-have wheel is a main round part | Not met in this round: the cart and hand truck wait for their re-probe |
| A moved piece prints over its part | The fridge's hinge covers leave a marker printed over `body`. Printed fixed details leave markers too: the can's opening, the range's vent and clock. |
| A label's back counts as inside | The bottle's label backs have only their two edge rings, so there is nothing to drop |
| Closures take no steps | The bottle's cap, foil over it and wax stay at 12 sides at every step |
| "In the texture" holds at every step | The paint can's groove stays printed; its old up step is gone |
| Step 0 follows the recipe | The range's 6 mm round is one bevel as built, so the range got cheaper: 514, not 852 |

**What this round found for the rule:**
1. **Going up overshoots on small objects.** 12 to 16 sides in one step puts the bottle and four of the can's variants over the top, and every smaller up step after it is over too. The bottle used to have two up steps in range. Suggestion: going up, skip a step that would pass the top and still take the smaller ones after it, or take rule 6 last. Or give the small class a count to build at, such as 10.
2. **One bevel is a big jump on a fridge.** Rounds to one bevel take about 650 triangles at once, from 896 to 248, under 500. Suggestion: let rule 5 go down in two steps, a quarter of the class's count, then 2, then 1.
3. **Closures against the cap's own spec.** "Closures take no steps" keeps the cap at 12 sides. The cap's spec says it takes the bottle's side count, so their corners meet. At 10 or 16 sides they miss by under half a mm.
4. **Printed fixed details.** The map gives markers only to pieces a step moves. The builds also gave them to details the spec prints, so a click can find those too. The map could say so.

Each probe's report lists its own spec findings.
