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
- [x] **Re-probe all ten on the next drafts:** the owner agreed the spec manager's answers to the six re-probes (2026-12-06). The six specs and their recipes are revised and committed in f3ce093: shopping cart, hand truck, lawn chair, filled trash bag and sandbag at 0.4, the cardboard box at 0.6. Re-probe all ten together (the six and the drink can, paint can, range and fridge on their new drafts), only on the owner's go-ahead. Changes in the builds:
  - thin tubes stay at their sides going up and gain bend pieces instead: the lawn chair's guess 24 is reversed, so its five-piece bends come back;
  - a pick that only chooses a part's design leaves the part's own name; one that adds a piece uses the option's words;
  - a joint's marker takes the name of the first part there in the layout;
  - a bag's tie or knot counts apart, like a closure;
  - a variant may set its own tints, so the film and hessian colors leave the comments;
  - a triangle floor is a guide: the sandbag and box under it are fine, and a model with no steps just shows its count;
  - the cart's gate becomes the basket's back top wire, swinging up and in, on a narrower cart caster plate; the convertible's wheels start at about 250 mm;
  - rule 5 in stages on the range and fridge, and guesses 19 (drink can) and 21 (paint can) settled.
  - tools: the triangle check marks a model under the floor "under" instead of failing it, since the floor is a guide (suggested by the box's revision);
  - every build reads its colors from `facts.tints`, a variant's own tints, and the colors the browser sends in the picks, as the bottle's `tintsOf` does. Asked for by the browser session through the spec manager (2026-12-06): today only the bottle changes color in the browser.
  Done 2026-12-06 as the owner's lighter round, through the spec manager: full re-probes of the shopping cart (0.5) and hand truck (0.4), and quick checks of the other eight (drink can 1.1, paint can 0.5, range 0.6, fridge 0.6, lawn chair, bags and sandbag 0.4, box 0.6), each changing only what its revision touched. Every item above landed. See [steps.md](steps.md), "The lighter round", and each report's end. Left for the next full re-probe: the box's two recipe changes (the long walls' extra board at the bottom, one cut-edge strip), guesses 18 and 20.
- [x] **Bottle cap colors:** the cap's build doesn't read its tints yet, so picking a color in the browser changes nothing on it (the browser session, 2026-12-06). Make it read them like the others at its next rerun. *Done 2026-12-06,* at the owner's ask through the browser session: plain metal by default, as the spec says.
- [ ] **Next findings to follow** (sent to the spec manager 2026-12-06, waiting on its answers): three carts in a row clash at the default gate swing; the convertible's folded caster plates run into the rails; the lawn chair's folded stop passes through the back leg; rule 5's jump from four pieces to two, a large fridge that can't go up, and three pieces as a stage; the fridge doors' dark outer sides.
- [x] **First wave of new specs:** the pizza box, car tire, wood pallet and office chair, on their draft 0.2 (agreed by the owner through the spec manager, 2026-12-07). *Done 2026-12-07:* four first probes, each with its own report. See [steps.md](steps.md) and [points.md](points.md), "The first wave".
- [ ] **Second wave:** the oil drum, plastic shopping bag, wheelbarrow and tarp, when the spec manager has their specs and the owner agrees. *2026-12-07:* the oil drum and shopping bag are probed (first round), with quick checks of the first wave on draft 0.3. The wheelbarrow and tarp wait for their specs.
- [ ] **Tool follow-ups** from this round:
  - a hanging state (the snagged bag) pivots at its hold, so the pivot and front checks should take a `pivot: "hold"` the way they take `"ground"`;
  - the named parts check should try part phrases before sizes (the bag's `handle 1` is listed as linked by "handle length");
  - a build has no way to say a loose part is missing (the drum's bungs used a switch);
  - the range ends and corners should also try each variant's own ranges, and an angle in the state that names it;
  - the runner builds damage only on each variant's first state, and picks in states where the spec says they don't apply.
  - the pivot of a lying bag counts its loose handle (map part 3 keeps loose handles out of the outline);
  - range ends build only the first state, so a size that acts in one state (the bag's `neck`) isn't tried;
  - done 2026-12-07: damaged models over their top show in the summary; a state's piece names (`knot`) pass the names check, and part phrases win over sizes.
- [x] **First small objects:** the milk carton and chip bag, on their draft 0.2 (agreed by the owner through the spec manager, 2026-12-07). *Done 2026-12-07:* two first probes, each with its own report. See [steps.md](steps.md) and [points.md](points.md), "The milk carton and chip bag". Quick checks on draft 0.3 the same day, at the end of each report.
- [ ] **Tool follow-ups** from the carton and bag (suggestions, not built):
  - run the triangle steps check on pick builds too (the carton's screw cap has a ladder only in its pick);
  - the range ends and corners should try the pick that uses a size (the cap's place against the fin);
  - a build could say its inside half belongs to the layout, so a damage that shows it (the carton's torn) isn't failed;
  - the front check could take an "up" front for a print that faces up (the lying chip bag passes only by naming a side fold);
  - damage on each state the build says it goes on (repeats the runner item above; the bag's extra-shots did it by hand);
  - a per-state hero angle or mouth shot, for an opened state whose feature faces away (the chip bag's mouth faces +X);
  - the range ends could say when a size moves the outline into another class (the large chip bag passes 30 cm);
  - range ends built in the state and pick that show the size (the carton's spout reach and tip are tried while sealed, where no spout shows).
- [ ] **Oil drum, rusted through:** the build's look is poor (bright orange blobs, a purple band, holes shaped like "+"), from the first round. A build fix, not a spec gap: redo it at the drum's next round.
- [ ] **Saved specs behind the library** (found 2026-12-24, when medium's range moved to 200 to 1,500 and every `spec.json` was refreshed). Ten copies were read again in full: their facts hadn't changed, and every model builds as before. The other ten keep their older copy and took only the medium row, marked `mediumRangeRead`:
  - chip bag, drink can, filled trash bag, hand truck, lawn chair, milk carton, sandbag and shopping cart have spec changes their builds haven't caught up with. Read each again at its next round, with its build.
  - beer bottle and paint can: the small class now reads "10 to 16, built at 12", so a fresh copy has a third side number. Both builds take the last number as the top, so their first step up stops working. The drink can's build reads it the same way. Fix the builds before reading them again.
