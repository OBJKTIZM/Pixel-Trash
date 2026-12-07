# Probes backlog

From the owner's review on 2026-12-05. The aim is to fix each model and feed what's learned back into the specs. Other lanes have their own lists: [specs](../../library/docs/backlog.md), [browser](../../library/browser/backlog.md).

The probe rules still hold. Build only from the spec. Where the spec doesn't say enough, log a guess, and report the gap rather than editing the library. Some of these fixes will turn out to be spec gaps. Those go in the report, and the specs session moves them.

## Phase 0: start now

- [x] **Bottle cap:** rework the damaged cap. Check first whether the spec is missing something or the build got it wrong. *Done 2026-12-05:* mostly the spec, which draft 0.3 fixed; rebuilt from it. See [the report](bottle-cap/report.md).
- [x] **Bottle:** refine the damage. *Done 2026-12-05:* all five damages built; shattered and shot need spec answers. See [the report](beer-bottle/report.md).

## Phase 2: after the specs land

- [x] **Bottle:** stop the label glitching against the bottle's surface. *Waits on:* the label spec. *Done 2026-12-06:* the labels are now the bottle's own faces, as the shared lists' label rule says, so nothing overlaps. See [the report](beer-bottle/report.md).
- [ ] **Bottle:** inner walls look over-modeled. The specs session is already working on this. Rebuild once the spec changes.
- [x] **Bottle:** cap variants: cork, cap, wrap and wax. *Waits on:* the cap variants in the specs. *Done 2026-12-06:* all four build and read. The fourth round found the cork and opened wax over the triangle limit and the cap short on a tall finish; drafts 0.8 and 0.5 answered them, and the fifth round passes every check. See [the report](beer-bottle/report.md).
- [ ] **Bottle:** texture choices. *Waits on:* the texture fields (specs) and the texture panel (browser).
- [ ] **Bottle:** more curve edits to the profile. *Waits on:* the outline editing spec.
- [x] **Named parts:** give each piece of a model its spec's name, by the rule in [map part 3](../../library/docs/map.md), "Named parts" (proposed 2026-12-05). The main shape is "body". A loose part or fixed detail takes its phrase's words before the first comma. Panel box doors take the layout front line's words, tube frame tubes their layout line's name, and repeats are numbered from the front left ("caster 1"). A piece moved into the texture leaves an empty marker with its name. Check the names the probes already use, like the beer bottle's glass, label, neck label and cap, against the rule. *Needed for:* click to edit in the browser. **Done 2026-12-06:** [named-parts.md](named-parts.md).
- [x] **Which size moves each point:** for the points a spec size moves, the build exposes each point with the size or sizes that move it, plus the curve-middle limits from the recipe page. The points are a spun profile's rings, a tube frame's bends and ends, and a panel box's row lines. A point no size moves stays fixed. Rule: [map part 6](../../library/docs/map.md), outline editing (proposed). *Needed for:* the browser's outline tools. **Done 2026-12-06:** [points.md](points.md).
- [x] **A triangle target:** `build()` takes a triangle step within the size class's range and rebuilds at that step, in the order the shared lists give, never thinning a finished mesh. Rule: [shared lists](../../library/docs/shared-lists.md), "Triangle steps" (proposed). *Needed for:* the triangle slider in the browser's Shape panel. **Done 2026-12-06:** [steps.md](steps.md).

When each of the last three lands, send the browser session a short note on how the build exposes it: the `build()` option names, and where the names and points sit on the returned objects (for example `userData`). Asked for by the browser session at the owner's request, 2026-12-06.

- [x] **Follow the 17 answers:** the owner agreed the spec manager's answers to the named-parts, outline and triangle-step findings (2026-12-06). Wait for them, and for the spec fixes, to be committed: the drink can's lid, the range's legs and its oven door and drawer ranges, the fridge's freezer door range, and the paint can's ring names. Then re-probe, with the owner's go-ahead. The builds to change:
  - the bag's and sandbag's neck keeps the name "neck";
  - the curve middles stop at 0.8 out;
  - small objects take 10 to 16 sides, so the bottle, can and paint can gain rule 6 steps;
  - the hand truck's casters follow the wheel rule;
  - the paint can's up step no longer models the lid groove;
  - a piece moved into the texture is printed over the part it sits on;
  - its marker keeps its own name and adds `userData.on`, the part it is printed over, so the browser can light that part. The fridge's hinge covers sit on the cabinet front ("body"). Asked for by the browser session, 2026-12-06: clicking the marker lit nothing.
  - the bottle's label back loses rings with the inside;
  - closures take no steps;
  - the range's rounds and the hand truck's and cart's bends at step 0 follow the recipe;
  - the drink can's lid, the range's legs and the paint can's rings take the specs' new names;
  - the row lines drag with the new door, drawer and freezer door ranges.
  The probe tools follow too: the slider starts as built, and steps under the range are marked as under.
  Done 2026-12-06 for the four fixed specs and the bottle and cap (the owner chose these over all ten): see [steps.md](steps.md) and [points.md](points.md), "After the agreed answers", and each probe's new report. Still to follow with their own re-probes on current drafts: the bags' neck, the hand truck's casters, the hand truck's and cart's bends at step 0.
- [x] **Follow the six rule answers:** the owner agreed the spec manager's answers to the re-probe's rule findings (2026-12-06; committed in 3295638). Wait for the commit, and for the four specs' new drafts if they come together. Then, with the owner's go-ahead:
  - tools: going up, a step that would pass the top is skipped and the smaller ones after it still tried (`triangleSteps`, `stepFor`, the steps check);
  - rule 5 down a step at a time, four pieces, two, one bevel, a hard edge: the fridge's and range's ladders;
  - a closure follows its object's side count: the bottle's cap, foil over it and wax step with the bottle again. The sealed wax at 16 sides would be 112 triangles, over a closure's 100, but the bottle's step to 16 is always over its 525 top and so skipped (answer 1). Check that it stays so;
  - printed fixed details keep their markers, and column lines drag like row lines: already built;
  - small objects built at 12: guesses 33 (bottle), 19 (drink can) and 21 (paint can) become settled.
  Done 2026-12-06: the skip tool, the bottle's closures and its guess 33, with the six probes the owner chose re-probed on their current drafts (cardboard box, filled trash bag, sandbag, lawn chair, hand truck, shopping cart). See [steps.md](steps.md) and [points.md](points.md), "After the six rule answers". The other four were rerun on the new tools; only the drink can changed (one more up step in range). Still to follow at their re-probes on the new drafts: rule 5 a step at a time on the range and fridge, and guesses 19 (drink can) and 21 (paint can).
