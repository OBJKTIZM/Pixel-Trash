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
