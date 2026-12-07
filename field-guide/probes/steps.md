# Triangle steps in the probes

- **Rule:** [builder notes](../../library/docs/builder-notes.md#triangle-steps), "Triangle steps" (proposed 2026-12-05 in the shared lists; moved to the builder notes 2026-12-07, the shared lists keep a short version).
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

## After the six rule answers (2026-12-06)

The owner agreed six more answers (spec commit 3295638). The bottle was rerun, and six probes were re-probed on their current drafts: the cardboard box, filled trash bag, sandbag, lawn chair, hand truck and shopping cart.

**What changed in the tools:**
- **Going up skips a step that would pass the top.** Each build takes `skip`, a list of up steps to leave out, and passes it to `detailAt(ladder, step, skip)`. `triangleSteps` builds each up step with the earlier skipped ones left out. A step over the top is marked `skipped` and the next ones are still tried. The steps check leaves skipped steps out of its order test, and `stepFor` never picks one.
- The browser builds a step with `{ step, skip }` from the step's own entry.

**The ladders now,** first variant and state (as built is bold):

| Probe | Range | Down | As built | Up |
|---|---|---|---|---|
| Beer bottle | 175 to 525 | 340, 408 | **432** | 576 *skipped*, 456, 504 |
| Filled trash bag | 300 to 1500 | 304, 352 | **416** | 480, 544 |
| Sandbag | 300 to 1500 | 200 *under*, 256 *under* | **324** | 388, 452 |
| Lawn chair | 300 to 1500 | 412, 508 | **604** | 1180, 1564 *skipped* |
| Cardboard box | 300 to 1500 | none | **60** *under* | none |
| Hand truck | 300 to 1500 | 560, 656, 752, 824 | **824** | 984, 1240, 1336 |
| Shopping cart | 300 to 1500 | 926, 1118, 1382 | **1382** | 1510 *skipped*, 1622 *skipped* |

How the answers landed:

| Answer | In the builds |
|---|---|
| Skip a step over the top, try the smaller ones | The bottle's step to 16 sides is skipped; its foot and shoulder steps are back in range. The opened bottle skips all three. |
| Rule 5 a step at a time: four, two, one bevel, hard | The hand truck's tire shoulders: two pieces as built, down to one bevel and hard, up to four. The cart's caster bevel goes hard. The bags, box and lawn chair have no rounded edges. The range and fridge take it with their next re-probe. |
| A must-have wheel is a main round part (earlier answer) | The hand truck's and cart's casters go up and down with the wheels under rule 6; the old rule 3 step is gone |
| A closure follows its object's side count | The bottle's cap, foil and wax step with the bottle from 10 to 12. The wax at 16 sides would be 112, over a closure's 100, but the step to 16 is always skipped. |
| Printed fixed details get markers | Already built. The lawn chair's pivots and the box's handle holes, tape and glued strip are markers. |
| Small objects are built at 12 | The bottle's guess 33 is settled. The drink can and paint can settle theirs at their next re-probe. |

**What this round found for the rule:**
1. **The box has no ladder and sits far under its floor** (60 shut, 94 open, 112 flat, against 300). Nothing in the rule adds triangles to a flat sheet. The shared lists call the floor a guide; the tool still fails it.
2. **A soft lump's rounded edges:** rule 5 or rule 6? The sandbag's pillow edges are its girth, so the probe stepped them under rule 6.
3. **Thin tubes going up.** The lawn chair takes rule 3 (small round parts back to 12) for its 8-sided tubes. That one step doubles the chair to 1180, still in range, and the five-piece bends after it are skipped. Alone they would be 796, which fits. Skipping keeps the order, but loses a step that fits alone.
4. **The sandbag starts under its floor going down.** Both down steps are under 300; the folded-under sandbag is 256 as built.
5. **A cart built near the top can't go up.** The shopping cart is 1382 as built, and both up steps pass 1500, so it can only go down. The convertible hand truck (1212) loses its last two up steps the same way.
6. **A spun strip can land on new texels at a new side count.** The hand truck's caster faces had to move to the hub's round print so step +1 used no new texel.

## The lighter round (2026-12-06)

The owner chose a lighter round on the newest drafts: a full re-probe of the shopping cart and hand truck, and a quick check of the other eight (only what each revision touched). Each report has a "Quick check" section at its end, or is new.

**What changed in the tools:** a model under its triangle range's bottom passes, marked `under` (the floor is a guide, agreed). The summary line says "triangles pass N (M under)".

**What changed in the ladders:**
- **Rule 5 in stages** on the range and fridge: four pieces, two, one bevel, hard, and back up the same way.
- **Thin tubes stay at 6 sides going up.** The lawn chair's old step to 12-sided tubes is gone; going up is the five-piece bends: 436, 532, **628**, 820, all in range.
- **A bag's tie counts apart,** so the trash bag's own count drops: tied 216 *under*, 264 *under*, **328**, 392, 456.

| Probe | Down | As built | Up |
|---|---|---|---|
| Range, freestanding | 468, 484 | **514** | 578, 686, 998, 1082 |
| Refrigerator, top freezer | 216 *under*, 248 *under*, 416 *under*, 896 | **916** | 916, 916 (no change) |
| Hand truck, convertible | 812, 1004, 1100, 1172 | **1172** | 1396, 1652 *skipped*, 1492 |
| Lawn chair | 436, 532 | **628** | 820 |
| Shopping cart | 910, 1102, 1246 | **1246** | 1374, 1518 *skipped* |

The shopping cart's open rim and new gate cost about 140 fewer triangles, so it now has one step up; last round it had none.

**What this round found for the rule:**
1. **Four pieces to two is still a big jump on a large fridge:** 896 to 416, under 500.
2. **A large fridge can't go up.** It is built at four pieces, the top stage, and has no round parts, so 916 is its most against a 3,000 top.
3. **Three pieces isn't a stage.** The recipe builds a round of 10 mm or more in a quarter of 12, three pieces, which falls between rule 5's four and two (range and early fridge).

## The first wave (2026-12-07)

The first probes of four new specs, all draft 0.2 and not yet committed: the pizza box, car tire, wood pallet and office chair. Each has its own report. The tools didn't change.

| Probe | Down | As built | Up |
|---|---|---|---|
| Car tire (every variant) | 336, 448, 560, 672 | **864** | 1056, 1248 |
| Wood pallet, GMA | 266 *under* | **276** *under* | 332, 752 |
| Wood pallet, EUR | 238 *under* | **244** *under* | 292 *under*, 592 |
| Pizza box, 14 inch shut | 94 *under* | **136** *under* | none |
| Office chair, task chair | 1034, 1146, 1290, 1338 | **1374** | 1534 *skipped*, 1550 *skipped*, 1634 *skipped*, 1386 |

New in the ladders:
- **The tire is built at 24 sides,** past the medium class's 16, by the spec's exception. Going down it steps 24, 20, 16, 12; going up only smoother curves are left.
- **The boards recipe has its own steps** (bottom faces, a bevel, splinters). They have no number in the builder notes' list, so the probe marks them "boards 9".
- **The chair's cushions** borrow the panel box's rounds: three pieces as built, two, then one bevel. They stop there, because the cushion round is a size the mesh must keep.

**What this round found for the rule:**
1. **A cut can't move into the texture.** The pizza box's only step is rule 1: print the thumb notch. Printing fills the notch's hole, which uses new texels, so the box fails the steps check 0 of 18. Either a cut that shapes the outline stays modeled, or the layout keeps its area.
2. **Boards splinters are a big step:** +420 triangles on the GMA, against +56 for the bevel.
3. **A chair near the top can go up only with its smallest step.** Three of the chair's four up steps pass 1,500 and are skipped; only the knob to 12 sides fits.
4. **Loop arms with a metal base pass 1,500** on the executive and task chair (1,508 to 1,524). The runner builds each pick on one variant only, so the check doesn't see it.

## Wave 1 on draft 0.3, and the oil drum and shopping bag (2026-12-07)

Quick checks of the first wave's four specs at draft 0.3, and first probes of the oil drum and plastic shopping bag (draft 0.2). Each report has its own section or is new.

| Probe | Down | As built | Up |
|---|---|---|---|
| Pizza box, 14 inch shut | none | **82** *under* | none |
| Car tire (every variant) | 336, 448, 560, 672 | **864** | 1056, 1248 |
| Wood pallet, GMA | 266 *under*, 314, 362, 410 | **420** | 468, 524, 944 |
| Wood pallet, EUR | 238 *under* | **244** *under* | 292 *under*, 592 |
| Office chair, task chair | 1000, 1104, 1240, 1288 | **1324** | 1484, 1652 *skipped*, 1612 *skipped*, 1496 |
| Oil drum, 55 gallon | 384 | **512** | 640 |
| Shopping bag, filled | 126, 148 | **180** | 232, 296, 304 *skipped* |

What changed in the ladders:
- **An outline cut stays modeled** (builder notes, proposed). The pizza box has no step left, so its steps check passes. The pallet's notches keep their cut at every step.
- **Rule 5 on a hollow corner.** The pallet's notch corners are now rounded, in three pieces as built, and step four, two, one bevel, hard. Going down, the fewer pieces sit just outside the round, which fills the corner in a little more at each step (pallet guess 19).
- **Plain slab cushions** freed about 50 triangles on the chair, so its step to 16 sides now fits on the task chair.
- **The oil drum's ladder is short:** everything is named or a must-have, and it is already at the class's top of 16 sides.

**What this round found for the rule:**
1. **How many pieces a small round takes as built**, like the pallet's notch corners, isn't said anywhere.
2. **A closure that follows its object's sides can pass 100.** The drum's two bungs, as closures, are 96 at 16 sides and 120 at 20, the count the drum's probe recommends.
3. **Neither the tire nor the drum reads round at 16 sides at 2 m:** the tire keeps its 24 by exception, and the drum's probe recommends 20.

## Quick checks on the drum and bag (0.3) and wave 1 (0.4) (2026-12-07)

| Probe | Down | As built | Up |
|---|---|---|---|
| Oil drum, 55 gallon (20 sides) | 420, 548, 676 | **712** | 872 |
| Shopping bag, empty wad | 100, 118 | **122** | 160, 160 (no change), 164 |
| Office chair, executive | 1064, 1168, 1304, 1384 | **1420** | 1580 *skipped*, 1588 *skipped*, 1580 *skipped*, 1432 |

The other ladders are as in the last round.

What changed:
- **The drum at 20 sides** (`sides: 20`, the owner agreed) steps down 20, 16, 12, four sides at a time, like the tire.
- **The bungs are small round parts,** no longer closures. Rule 3 now takes them from 12 to 6 sides at the first step down, where at 1 m they read as hex plugs, against must-have 3's "round cap".

**What this round found for the rule:**
1. **Rule 3 can drop a must-have round part below what reads round.** A small round part that is a must-have, or set into a face, may need to keep 12 (or stop at 8).

## The milk carton and chip bag (2026-12-07)

The first small objects on the folded sheet and soft lump recipes. Both on draft 0.2.

| Probe | Down | As built | Up |
|---|---|---|---|
| Milk carton, every variant (pull-out spout) | 22 (no change) | **22** *under* (opened 28) | none |
| Milk carton, screw cap (sealed) | 34 (+16 cap) *under*, 46 (no change) | **46** (+34 cap) *under* | none |
| Chip bag, sealed | 160, 192 (no change), 192 | **240** | 320 *skipped*, 288 |
| Chip bag, opened | 150, 180, 204 | **228** | 304 *skipped*, 276 |
| Chip bag, empty wad | 94 *under*, 108 (no change), 108 | **132** | 168, 200 |

What the ladders show:
- **A folded sheet has nothing to step.** The carton is flat faces with no rings or rounds, so it sits at 22 triangles, far under the small class's 100. Only the screw cap's ring and cap step (rule 3 to 6 sides, then rule 1 prints the ring). That ladder exists only in a pick, so the runner doesn't check it; the probe's `extra-shots.mjs` did, and it passes.
- **The bag steps like a round object:** smoothing rings (rule 2), the mouth's inner wall (rule 4), then 12 sides to 10 (rule 6). Its seals and lips follow the body's sides, so 16 sides costs 80 and passes the top on the sealed and opened bags.

**What this round found for the rule:**
1. **"Rings: about half as many as sides"** is too few for a pouch sealed at both ends; the bag needed 9.
2. **A small object far under the floor** (the carton's 22) is fine by the floor-as-guide answer, but nothing says whether a folded sheet should spend the class's triangles elsewhere.

## Quick checks on the milk carton and chip bag (0.3) (2026-12-07)

Both ladders are as in the first round. The bag's top falls over the last fifth before each seal on about 9 rings, which the first round's 9 already matched.
