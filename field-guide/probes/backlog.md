# Probes backlog

From the owner's review on 2026-12-05. The aim is to fix each model and feed what's learned back into the specs. Other lanes have their own lists: [specs](../../library/docs/backlog.md), [browser](../../library/browser/backlog.md).

The probe rules still hold. Build only from the spec. Where the spec doesn't say enough, log a guess, and report the gap rather than editing the library. Some of these fixes will turn out to be spec gaps. Those go in the report, and the specs session moves them.

## Phase 0: start now

- [x] **Bottle cap:** rework the damaged cap. Check first whether the spec is missing something or the build got it wrong. *Done 2026-12-05:* mostly the spec, which draft 0.3 fixed; rebuilt from it. See [the report](bottle-cap/report.md).
- [x] **Bottle:** refine the damage. *Done 2026-12-05:* all five damages built; shattered and shot need spec answers. See [the report](beer-bottle/report.md).

## Phase 2: after the specs land

- [x] **Bottle:** stop the label glitching against the bottle's surface. *Waits on:* the label spec. *Done 2026-12-06:* the labels are now the bottle's own faces, as the shared lists' label rule says, so nothing overlaps. See [the report](beer-bottle/report.md).
- [ ] **Bottle:** inner walls look over-modeled. The specs session is already working on this. Rebuild once the spec changes.
- [x] **Bottle:** cap variants: cork, cap, wrap and wax. *Waits on:* the cap variants in the specs. *Done 2026-12-06:* all four build and read; the cork and the opened wax dip go over the triangle limit, and the cap is short on a tall finish. See [the report](beer-bottle/report.md).
- [ ] **Bottle:** texture choices. *Waits on:* the texture fields (specs) and the texture panel (browser).
- [ ] **Bottle:** more curve edits to the profile. *Waits on:* the outline editing spec.
- [ ] **Named parts:** give each piece of a model its spec's name, once the specs say how. *Needed for:* click to edit in the browser.
