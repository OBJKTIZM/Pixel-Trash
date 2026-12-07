# Probe: Drink can, second round

- **Spec:** `library/docs/specs/drink-can.md`, status "draft 0.7, 2026-12-04", format 5
- **Spec commit:** `55b9e32`, repo at `164d0af`. The spec, shared lists, map and template had no unsaved changes. The probe tools had unsaved changes from another session and were used as they were.
- **Rerun** later on 2026-12-04, against the same spec, with the tools' new range ends check, sizes that override a variant's, and the two tool fixes this report asked for. The build changed only to take sizes.
- **Built:** 8 variants × sealed and opened (16 models), plus "crushed from the side" on all 8. Probed 2026-12-04.
- **Evidence:** `results.json` (every measurement), `shots/`. To redo: `node field-guide/probes/tools/run.mjs drink-can`, then `node field-guide/probes/drink-can/extra-shots.mjs`.
- **Not read:** the spun profile recipe page. The spec names it, but a probe may only use the spec, the shared lists and the map's rules.
- **First probe:** [report-1.md](report-1.md). Its screenshots are in git history; `shots/` now holds this round's.

## Result

The revision closed most of the gaps. The biggest new problem: on four of the eight variants the rim is now wider than the can's body.

| Check | Result | Measured |
|---|---|---|
| Triangles (small: 100 to 300) | pass | 168 to 244. Damaged 264 to 340, under the 600 allowed. |
| Texture (small: 512, one set) | pass | 512, one texture set |
| Sizes within 1 mm | fail for pull ring | Every measured size passes at the polygon's corners, except the pull ring's opening length: 31 mm against 19 (failure 2) |
| Pivot at base center, front +Z | pass | Base at y = 0, centered. The label's middle faces +Z. |
| One material | pass | 1 on every model |
| Readable at 0.6 m | pass at the spec's hero angle | 210 px tall at tilt 60. Brand, color, tab and opening read (`near-spec-hero-opened.png`). The sealed can's score line is faint but there. |
| At 10 m | pass | 13 px: only the red and the outline read, as the map's rule expects |
| Damage keeps the texture layout | pass | All 8 damaged models cover the same texels as their whole models (0 differ) |
| Variants from sizes alone | fail for 1 of 8 | Seven build from their facts. The early stay tab needs its name for its lid design (failure 3). |
| Range corners | fail | The tab and opening fit on the lid at all 256 corners. 224 corners have a shape problem: 192 put the rim past the body, 64 have a flat ledge where the neck should be (32 have both). |
| Range ends | fail for 3 of 16 | Each ranged size built at its low and high end, the rest as the standard can has them, and measured. Body diameter 50, neck height 0 and neck top diameter 66 break. See "Range ends". |

Shots:
- `sheet.png` (all variants; sealed in front, opened behind), `sheet-damaged.png`, `side.png` (all sealed, from the side).
- `top-*` are the spec's hero angle (turn 20, tilt 60). `near-spec-hero-*` and `far-spec-hero.png` are that angle at 0.6 m and 10 m.
- `hero-*`, `near.png` and `far-10m.png` are now at the spec's hero angle too, since the tool reads it.
- `ends.png`: each ranged size at its low end, then its high end, in the spec's order, from low down.
- `bottom-*`, `texture.png`.

## What the numbers mean

**The rim stands outside the neck.** The spec now measures the neck top diameter just under the rim, and adds a 3 mm rim width all round it. So the rim is 6 mm wider than the neck top. Variants that keep a wide neck, or have a narrow body, end up with a rim wider than the body:

| Variant | Body | Rim, outside | Rim past the body, each side |
|---|---|---|---|
| standard 12 oz, 330 ml, tall 16 oz | 66 | 58 | none (4 mm inside) |
| early stay tab | 66 | 63 | none (1.5 mm inside) |
| sleek 12 oz | 57 | 58 | 0.5 mm |
| pull ring | 66 | 68 | 1 mm |
| slim 250 ml | 53 | 58 | 2.5 mm |
| flat top | 66 | 72 | 3 mm |

On those four, the widest point of the model is the rim, not the body diameter. The slim can narrows by only 0.5 mm a side and then flares out, so must-have 2 ("modern cans narrow before the rim") doesn't read (`side.png`, fifth can). Sleek and slim inherit the standard neck top of 52.

**Triangles.** A standard can is 244: bottom 36, foot 48, body 24, shoulder and neck 48, rim 72, lid 12, tab 4. Comfortably inside the small budget.

## Range ends

The specs promise that sizes fit together across their ranges. This builds each ranged size at both ends, one at a time, with every other size as the standard can has it. Shares follow: at body diameter 50 the foot, foot rise and dome shrink with it. Each model is then measured like the variants, and checked for parts that clash. A problem the standard can already has would be listed once, not at every end; it has none.

| Size | Low end | High end |
|---|---|---|
| body diameter | **50: breaks.** The neck top (52) is wider than the body, so the can flares out to its rim like a cup, and the rim stands 4 mm past the body each side. | 70: fine |
| height | 85: fine | 160: fine |
| neck height | **0: breaks.** No neck to narrow in, so the body steps in to the 52 mm neck top on a flat ledge under the rim. Measured, the ring under the rim is the body (66 mm), not the neck top. | 20: fine |
| neck top diameter | 48: fine | **66 (the body): breaks.** The rim stands 3 mm past the body all round. |
| lid below rim | 3: fine | 7: fine |
| tab length | 22: fine | 25: fine |
| tab width | 15: fine | 19: fine |
| opening width | 20: fine | 25: fine |

All three are the corners' problems, met one size at a time: the neck top's range doesn't follow the body, and a neck height of 0 only works with a neck as wide as the body (as the flat top sets it). Suggestion 2 below covers both. In `ends.png` the first pair shows the cup shape; the third and fourth pairs show the ledge and the rim past the body.

Every end stays inside the small class's triangles (196 to 244). The neck height 0 can drops to 196, since it has no neck rings.

## Guesses

Each guess is the smallest one that let the build go on. The code marks each one (`// guess 3`). Numbering starts afresh.

| # | What the spec didn't say | The guess |
|---|---|---|
| 1 | How tall the rim is, and whether neck height includes it | The rim is 3 mm tall (as tall as wide). Neck height runs from the body's top to the neck's top, so the rim sits above it. This also lets "neck height: 0" work on the flat top. |
| 2 | The rim's outer shape between the neck's top and the rim's top | One face flaring outward, then a flat ring, then a straight inner wall down to the lid |
| 3 | Where the "top of the foot's curve" ring sits, and whether foot rise is measured to it or to the body's bottom | Foot rise is to the body's bottom. The curve ring is three quarters of the way out and two fifths of the way up. |
| 4 | Where the shoulder's curve ring sits | Halfway up the neck height, bulging outward |
| 5 | The dome's shape inside the foot (rings only count the outside) | One ring between the middle and the foot's edge |
| 6 | The steel bottom: "sits a little below the bottom seam" can mean set up inside the can or hanging under it, and the seam has no width | Set up inside, like the lid. A 3 mm flat seam (the rim width), then a flat disc raised by the dome depth. |
| 7 | The stay tab's outline, where the rivet sits along it, and its thickness | Six-sided, centered on the rivet, a single flat face 0.8 mm above the lid. No side walls: they would be thinner than the 2 mm rule allows in the mesh. |
| 8 | Exactly where the opening sits between the rivet and the rim | Halfway between |
| 9 | The shapes of the three lid designs, which one the other stay-tab variants get, and what a sealed lid shows | A 12-point oval and a teardrop with its narrow end at the rivet. All but the early stay tab get the teardrop. A sealed lid shows the outline as a score line. |
| 10 | How far "lies back down nearly flat" leaves an opened tab raised | Not at all: the same tab sealed and opened |
| 11 | The tear strip's shape and width | A narrow nose at the lid's middle widening to the opening width (22) near the rim, so it is 31 mm long |
| 12 | Where the pull ring lies from its rivet, and its thickness | Behind the rivet, front edge over it, 0.8 mm above the lid, flat. 6 sides, as the shared lists give thin parts. |
| 13 | The punched holes' shape and which way the 15 × 12 runs | Six-sided, 15 across and 12 front to back, tips touching the rim |
| 14 | How far "crushed from the side" goes | The body's middle squeezed to 40% across, bulging 20% front to back, with 4 extra rings to bend |
| 15 | How big the texture gap and the broken-edge spot are | At least 6 px between parts; a 30 px spot |
| 16 | Tint colors and label art | Placeholders: red label, gray lid, light tab, brand letters 25 mm tall |
| 17 | Aluminum and steel looks | Drawn the same. Looks aren't written yet. |
| 18 | The wide pear-shaped mouth's outline (added when the browser began sending picks) | Rounder than the teardrop, blunt at the rivet, square to the rim, at the same opening width and length. No variant picks it, so only the browser shows it. |

## What failed

1. **The rim is wider than the body on four variants** (sleek, slim, pull ring, flat top). See the table above. Built exactly as written.
2. **The pull ring's opening length contradicts its tear strip.** The block gives every variant an opening 19 mm long. The prose says the strip runs from the lid's middle to the rim, which on this lid is 31 mm, and an opened can has lost the strip.
3. **The early stay tab's lid design is only in the prose.** "The small oval opening is the early stay tab's lid design", but its block doesn't say `lid design: small oval opening`. Without the name, the build can't tell it should differ.
4. **Range corners.** Neck top diameter may go up to the body diameter, which always pushes the rim 3 mm past the body. At body 50 even the smallest neck top (48) does. Neck height 0 with a neck top narrower than the body leaves a flat ledge. The first probe passed all 256 corners only because its guesses kept the rim inside the neck top and widened the rim to the body when there was no neck.

Smaller points:
- At tilt 60 the whole stay-tab opening shows over the rim, but the tab's nose covers about half of it, on the rivet's side (guesses 7 and 8). About a third of the flat top's front hole stays hidden behind the rim.
- Variants without a stay tab still inherit its sizes: the pull ring keeps tab length and width, and the flat top keeps those and the opening's size. The build drops them by looking at which parts the variant has.
- Several facts a builder needs are only in the prose: what opening does to each lid, which zone takes which tint, the steel bottom, and where the opening sits. The template says a builder reads only the block.

Not tested: normal maps (so no lid beads), looks, labels as their own axis, the other five damages, the wide pear-shaped mouth (no variant forces it), and a loose twisted-off tab.

## Since the first probe

### Old guesses

| Old # | About | Now |
|---|---|---|
| 1 | Where a diameter is measured | **Settled:** at the corners (shared lists) |
| 2 | What `rings` counts | **Settled:** seven rings, each named |
| 3 | Foot taper height | **Settled:** foot rise 0.15. The curve ring's place is still guessed (new 3). |
| 4 | Shoulder curve | **Open:** the ring is named but not placed (new 4) |
| 5 | Where the neck top is measured, rim width | **Settled:** under the rim, rim 3 mm. Brought in new problems (rim height, rim past body). |
| 6 | Dome depth | **Settled:** 0.16. The ring inside it is still guessed (new 5). |
| 7 | What the label covers, where the rest goes | **Settled:** the straight body, and a tint for every other zone |
| 8 | Tab place, shape, thickness | **Partly:** riveted at the middle, nose over the opening, long side front to back. Outline and thickness open (new 7). |
| 9 | Opening place, shape, cut or printed | **Partly:** printed (map rule), between rivet and rim, on the front. Exact place and shape open (new 8, 9). |
| 10 | Opened stay tab | **Settled:** kept, nearly flat, opening pushed in |
| 11 | Pull ring size, replaces the tab | **Mostly:** ring 22 with a 16 hole, no stay tab, gone when opened. Placement and strip open (new 11, 12). |
| 12 | Flat top rim width | **Settled** as a number: neck top equals the body. The rim now stands outside it. |
| 13 | Punched holes | **Mostly:** size, place, only when opened. Shape open (new 13). |
| 14 | Lid designs | **Partly:** three are named and the old one tied to a variant, in prose. None are drawn (new 9). |
| 15 | Crushed from the side | **Open** (new 14). The shared lists mark it open too. |
| 16 | Tint colors, label art | **Partly:** which zone takes which tint is settled. Colors are still placeholders (new 16). |
| 17 | Aluminum and steel looks | **Open** (new 17) |
| 18 | Camera and turn direction | **Settled** (shared lists) |
| 19 | Which side is the front | **Settled** (map rule and spec) |

### Old failures

| Old # | Failure | Now |
|---|---|---|
| 1 | Tab and opening hidden at the hero angle | **Fixed:** the spec's own hero angle, tilt 60 |
| 2 | Pull ring and flat top couldn't be built from sizes | **Fixed:** `without`, ring sizes, hole sizes |
| 3 | Stay tab was the same model as standard | **Fixed:** now "early stay tab", with a neck top of 57 |
| 4 | Flat top's neck top diameter | **Fixed:** equals the body diameter |
| 5 | Diameters 2.2 mm short across the flats | **Fixed:** the rule says corners |
| 6 | Label color bled onto the rim | **Fixed:** the map asks for a gap |

Also gone: the "about 150 triangles" line. Of the 16 old suggestions, still open are the damage shapes (12), whether a twisted-off tab can be missing (14, now in the spec's Open list), and the lid design shapes (half of 5).

### New with the revision

- The rim wider than the body (failures 1 and 4). From the new rim width, added outside a neck top that several variants inherit.
- The rim now has its own ring but no height (guess 1).
- The tear strip against the inherited opening length (failure 2).
- The steel bottom is now described, but can be read two ways (guess 6).
- The lid design tie sits in prose only (failure 3).
- The new rule that very thin parts go in the texture doesn't say whether it means thickness. A tab is wide but very thin. This probe kept the tab in the mesh and dropped its side walls.
- The spec's recipe line now points to a recipe page. The map says recipes hold defaults like how far a curve bulges, so guesses 2 to 5 and 9 may be answered there. This probe didn't look.

## What the spec could add

Each says where it belongs, using the map's "How we keep it clean" table. These are suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Keep the rim inside the body: give sleek and slim their own neck top diameter, and decide whether the pull ring's and flat top's rims should stand out | The spec |
| 2 | Narrow the ranges so no corner pushes the rim past the body or leaves a ledge: tie the neck top's top end to the body less the rim, and allow neck height 0 only with a neck as wide as the body. The first needs a sum, which the template doesn't allow. | The spec and the template |
| 3 | Add `lid design: small oval opening` to the early stay tab's block, and say which design the others default to | The spec |
| 4 | Add a rim height, and say what neck height runs between | The spec |
| 5 | For the pull ring, override the opening length (or give the strip its own sizes), and say which side of the rivet the ring lies | The spec |
| 6 | Say the steel bottom is set up inside the can, and give the seam's width | The spec |
| 7 | A way for `without` to take a part's sizes with it | The template |
| 8 | Move what a builder needs from prose to the block: states per lid, tint zones, opening place | The spec and the template |
| 9 | Outlines for the opening designs and the punched holes | The recipe page and the spec |
| 10 | Say whether the thin-part rule is about thickness or visible width | Shared lists |
| 11 | Decide whether probes read the recipe page. A real builder would. | The probe rules and map part 5 |
| 12 | One line per damage shape on how far it goes | Shared lists, damage shapes (already open) |

Numbers 1 and 3 would fix the most visible problems.

## Tool suggestions

For whoever owns `field-guide/probes/tools/`; this probe changed none of them.

1. **Fixed.** `read-spec.mjs` looked for the words "twice the triangles" to find the damage budget. The shared lists now say "twice the top of their class's triangle range", so damaged models were judged against the undamaged budget.
2. **Fixed.** `probe.html` drew every shot from the shared hero angle and ignored a spec's `exceptions: {hero angle: ...}`. `extra-shots.mjs` in this folder worked around it, and is no longer needed for that.
