# Probe: Drink can, third round

- **Spec:** `library/docs/specs/drink-can.md`, status "draft 1.1, 2026-12-06", format 7. Not yet committed when probed; see the quick check at the end. The sections above it were written on draft 0.9.
- **Spec commit:** `abc3d6e`, repo at `73a45ac`. The spec, shared lists, map and template had no unsaved changes. The probe tools had this round's own changes, not yet committed: `curveAt`, the curve's `max`, the marker's `on`, and steps marked under or over.
- **Why:** a re-probe on the current draft, after the owner agreed the spec manager's answers to the named parts, outline points and triangle steps findings (the owner's go-ahead, 2026-12-06).
- **Built:** 8 variants × sealed and opened (16 models), 6 pick builds, and "crushed from the side" on all 8. Each whole model at every step of its ladder. Probed 2026-12-06.
- **Evidence:** `results.json`, `shots/`. To redo: `node field-guide/probes/tools/run.mjs drink-can`, then `node field-guide/probes/drink-can/extra-shots.mjs`.
- **Pages read** beyond the spec, shared lists and map (parts 3 and 6): the [spun profile](../../../library/docs/recipes/spun-profile.md) recipe page (the spec's recipe line) and the [template](../../../library/docs/specs/template.md) (the spec is built on it). The recipe settles old guesses 3 and 4; the template settles the lid design's default.
- **Earlier rounds:** [report-1.md](report-1.md), [report-2.md](report-2.md). Their screenshots are in git history.
- **Rerun** later on 2026-12-06, on the same draft and the six rule answers' tools: going up, a step that would pass the top is now skipped, and the smaller ones after it are still tried. The standard can's 16 sides (324) and the second ring step (340) are skipped; the shoulder's two rings now give 292, in range, so the slider can go up one step. The ladder table below shows the first run. Nothing else changed.

## Result

Every check passes. The shares fixed all four of the last round's failures: no rim stands past its body, except the flat top's, as the spec intends.

| Check | Result | Measured |
|---|---|---|
| Triangles (small: 100 to 300) | pass | 168 to 244. Damaged 264 to 340, under 600. |
| Texture (small: 512, one set) | pass | 512, one set |
| Sizes within 1 mm | pass | Every size on every model and pick build, at the polygon's corners |
| Pivot at base center, front +Z | pass | Base at y = 0, centered; the label's middle faces +Z |
| One material | pass | 1 on every model |
| Readable at 0.6 m | pass | 210 px tall at the spec's hero angle (turn 20, tilt 60). Brand, color, tab and opening read (`near-spec-hero-opened.png`). |
| At 10 m | pass | 13 px: the red and the outline |
| Damage keeps the texture layout | pass | All 8 damaged models use no new texel |
| Picks | pass | All three lid designs, sealed and opened |
| Named parts | pass, 30 of 30 | `body`, `lid`, `stay tab` or `pull ring`, and the printed `opening`, `tear strip` or `punched holes 1` and `2`. The opened pull ring's hole passes only through its size's name (finding 1). |
| Outline points | pass, 16 of 16 | 7 rings, 6 draggable. Both curve middles stop at 0.8. |
| Triangle steps | pass, 16 of 16 | No step goes the wrong way, loses a part or size, or uses a new texel. But every up step is over 300 on the six stay-tab cans (finding 2). |
| Variants from sizes alone | pass, 8 of 8 | The early stay tab's lid design is in its block now |
| Range corners | pass | 0 of 256 |
| Range ends | pass | 0 of 16 |

Shots: `sheet.png`, `sheet-damaged.png`, `side.png`; `hero-*`, `top-*`, `near-spec-hero-*`, `far-spec-hero.png` at the spec's hero angle; `hero-*-<lid design>` for the picks; `curve-*` at straight and round (0.8); `ends.png`; `bottom-*`; `texture.png`.

## What the numbers mean

**The rims sit inside the bodies now.** The rim's outside is the neck top plus 3 mm each side:

| Variant | Body | Rim, outside |
|---|---|---|
| standard 12 oz, 330 ml, tall 16 oz | 66 | 58.1 |
| sleek 12 oz | 57 | 56.2 |
| slim 250 ml | 53 | 51.6 |
| early stay tab | 66 | 62.8 |
| pull ring | 66 | 64.1 |
| flat top | 66 | 72 (by the spec: a food can's seam) |

At body 50 and the widest neck share (0.88) the rim is exactly as wide as the body, so every corner fits.

**Triangles.** A standard can is 244: bottom 36, foot 48, body 24, shoulder and neck 48, rim 72, lid 12, tab 4. Pull ring 228 sealed, 216 opened; flat top 168.

**The ladder** on the standard can and the five other stay-tab cans:

| Step | What | Triangles |
|---|---|---|
| −2 | 10 sides (rule 6) | 184 |
| −1 | the dome drops its middle ring (rule 2) | 220 |
| **0** | as built, 12 sides | **244** |
| +1 | 16 sides (rule 6) | 324, *over* |
| +2 | the pull ring to 12 sides (rule 3): nothing here | 324, *over* |
| +3 | the shoulder's curve gets two rings (rule 2) | 388, *over* |
| +4 | the foot's curve gets two rings (rule 2) | 452, *over* |

The pull ring goes 192, 228, **228**, 300, 312 *over*, 376 *over*. The flat top has no foot or neck: 140, **168**, 224.

## Range ends

Each ranged size at both ends, one at a time, the rest as the standard can. Shares follow.

| Size | Low | High |
|---|---|---|
| body diameter | 50: fine | 70: fine |
| height | 85: fine | 160: fine |
| neck height | 8: fine | 20: fine |
| neck top diameter | 48.8: fine | 58.1: fine |
| lid below rim | 3: fine | 7: fine |
| tab length | 21.9: fine | 25.0: fine |
| tab width | 15.1: fine | 19.3: fine |
| opening width | 19.8: fine | 25.0: fine |

Every end is 244 triangles.

## Guesses

Numbers carry over from the last round; settled ones are gone. The code marks each (`// guess 8`); step guesses are marked `// step guess:`.

| # | What the spec didn't say | The guess |
|---|---|---|
| 2 | The rim's outer shape between the neck's top and the rim's top | One face flaring out, then the spec's flat ring, then a straight inner wall down to the lid |
| 5 | The dome's shape inside the foot | One ring between the middle and the foot's edge |
| 6 | The steel bottom seam: `rim width` says it "stands out", `foot diameter: {ratio: 1}` puts the foot's edge at the body | Its outside is the body wall: a flat ring the rim width across, the bottom set up inside it by the dome depth. Its rim height is printed as a bare band at the foot of the wall. |
| 7 | The tab's outline, where the rivet sits along it, its thickness | Six-sided, centered on the rivet, one flat face 0.8 mm above the lid |
| 8 | How near "near the rim" is | The opening's far end 2 mm inside the lid's edge. It then starts under the tab's nose on every variant and corner. |
| 9 | The small oval's and teardrop's outlines | A 12-point oval; a teardrop narrow at the rivet |
| 10 | How far "nearly flat" leaves an opened tab raised | Not at all |
| 11 | The tear strip's outline | A narrow nose at the rivet widening to the opening width, ending near the rim |
| 12 | The pull ring's height and sides | 0.8 mm above the lid, flat, 6 sides |
| 13 | Where the punched holes' triangles meet the rim | Each base's ends on the lid's edge, the tip 12 mm in |
| 14 | Where in the shared lists' range "crushed from the side" goes | The ends: 40% across, 20% bulge, 4 extra rings |
| 15 | Texture gap and broken-edge spot | 6 px or more; a 30 px spot |
| 16 | What "plain metal" looks like; label art | A light gray; red label, "PROBE" in 25 mm letters |
| 17 | Aluminum and steel looks | Drawn the same |
| 18 | The wide pear-shaped mouth's outline | Rounder than the teardrop, blunt at the rivet, square to the rim |
| 19 | The side count as built: the small class now says 10 to 16 | 12, as before. The slider starts there. |
| 20 | Whether a printed fixed detail has a piece a click can find | Each leaves an empty marker over the lid: `opening`, `tear strip`, `punched holes 1` and `2` |

Step guesses: the pull ring is a small round part, so going up takes it to 12 sides. A flat disc's texture spot shrinks inside the 12-sided one at 10 or 16 sides, so no step uses a new texel.

## What failed

No check fails. Two findings:

1. **The opened pull ring's hole has no name of its own.** The tear strip "is gone and leaves the opening", but the pull ring's `without` drops "opening". The probe calls the hole `opening`, which passes only through the size `opening width`.
2. **Going up overshoots on the stay-tab cans.** From 12 to 16 sides in one step puts the standard can at 324, over 300, so the slider can only go down on six of eight variants. Built at 10 sides instead (guess 19), the first two up steps would be in range.

Smaller points:
- At tilt 60 the `curve-*` shots look down the can, so a curve's bulge can't be seen.
- With the lid's default tint, plain metal, lid and rim are one color. The lid still reads by its shading and a printed edge line.
- The flat top's front punched hole is half hidden by the rim at the hero angle, as the spec says.

Not tested: normal maps (no lid beads), looks, labels as an axis, the other five damages, a loose twisted-off tab.

## Since the last probe

### Old guesses

| Old # | About | Now |
|---|---|---|
| 1 | Rim height; what neck height runs between | **Settled:** rim height 3; body's top to neck's top |
| 2 | The rim's outer shape | **Partly:** a flat ring from above. The flaring face is still guessed (2). |
| 3 | The foot curve ring's place | **Settled** by the recipe's step 2: halfway up, three quarters out. It moved from 0.4 to 0.5 of the foot rise. |
| 4 | The shoulder curve ring's place | **Settled** by the recipe, at the same place |
| 5 | The dome's shape | **Open** (5) |
| 6 | The steel bottom | **Partly:** set up inside the seam by the dome depth. Which way the seam stands out is open (6). |
| 7 | The tab's outline | **Partly:** long side front to back, nose front. Outline open (7). |
| 8 | Where the opening sits | **Partly:** from under the nose to near the rim. How near is open (8). |
| 9 | Lid design shapes, default, sealed look | **Partly:** default first (template), sealed a score line. Outlines open (9). |
| 10 | How flat an opened tab lies | **Open** (10) |
| 11 | The tear strip | **Partly:** its own opening sizes, from the rivet. Outline open (11). |
| 12 | Where the pull ring lies | **Mostly:** over the back half, front edge over the rivet (12) |
| 13 | Punched holes' shape | **Mostly:** triangles pointing in (13) |
| 14 | Crushed from the side | **Mostly:** the shared lists give the range (14) |
| 15 to 18 | Texture gap, tints, looks, pear outline | **Partly:** tints have defaults (16) |

### Old failures

| Old # | Failure | Now |
|---|---|---|
| 1 | Rim wider than the body on four variants | **Fixed:** the neck top is a share, with its own share where needed |
| 2 | Pull ring's opening length against its tear strip | **Fixed:** its own opening sizes |
| 3 | Early stay tab's lid design only in prose | **Fixed:** in its block |
| 4 | 224 of 256 corners broke | **Fixed:** 0 of 256 |

Also gone: variants inheriting sizes they lack. `without` now lists the sizes.

### New with the revision

| Change | How it landed |
|---|---|
| Sizes as shares | Built from `resolve()`; each measured within 1 mm |
| The lid is a fixed detail (agreed answer) | The lid's mesh is named `lid`, not `body` |
| The opening and tear strip are fixed details | Printed, so each leaves a marker in the spec's words (guess 20) |
| `without` lists sizes | Read from the block |
| Tints with defaults | Red label, plain metal lid and tab |
| Curves stop at about 0.8 (agreed answer) | Both curves use `curveAt`; each point's `curve` carries `{out, up, max}`; a drag of out 1 stops at 0.8 |
| Small objects take 10 to 16 sides (agreed answer) | Built at 12 (guess 19). Down to 10, up to 16 in one step; the pull ring to 12; one ring each side of each curve's middle. |
| A moved piece prints over its part (agreed answer) | No step moves a piece (the tab and ring are must-haves). The printed details' markers name `lid`. |
| Closures take no steps (agreed answer) | No closure |

## What the spec could add

Suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Say which way the steel bottom seam stands out: past the body like the flat top's top seam, or not, as `foot diameter: 1` says | The spec |
| 2 | Name the opened pull ring's hole: keep "opening" off its `without`, or say the opened tear strip keeps its name | The spec |
| 3 | Say how near "near the rim" is | The spec |
| 4 | Give the small class a default side count | Shared lists, size classes |
| 5 | Let going up take sides in smaller steps when the top count would go over, or accept no up step for a can built at 12 | Shared lists, triangle steps |
| 6 | Say whether a printed fixed detail leaves a marker | Map part 3 |
| 7 | "both seams are this tall" reads oddly on aluminum cans, which have one | The spec |

## Tool suggestions

1. `run.mjs` takes the `curve-*` shots from the spec's hero angle. At tilt 60 a bulge doesn't show; a side view would.
2. The summary line's "N in range" counts the first variant only.

## Quick check on draft 1.1 (2026-12-06)

Rebuilt: the steel cans' bottom seam, the opening's far end, the pull ring's tear strip and opening, and the tints. Draft 1.1 was not committed. The shared lists' template was not committed either.

| Change | Landed? |
|---|---|
| The steel bottom seam stands out past the body by the rim width; foot diameter = body | Yes: it stands out 3.0 mm and is 3 mm tall, inner edge at the wall; foot diameter 62.00 / 66.00 / 70.00 on the pull ring, 66.00 on the flat top |
| The opening's far end is 2 mm inside the lid's edge | Yes: 2.0 mm on every variant and range end |
| The pull ring's hole is the opening ("opening" no longer in its `without`) | Yes: opened, the marker is `opening`, a fixed detail of the variant; sealed, `tear strip` |
| The pull ring's own body range, 62 to 70 | Yes: the ring's back edge is 20.5 mm behind the rivet, so it clears the rim by 6.8 mm at 62 and 10.3 mm at 70 |
| Small objects are built at 12 sides (shared lists) | Yes: guess 19 is settled |
| Tints: the object's, a variant's own, the browser's choice | Yes: red, plain metal, plain metal by default; a pick of black lid and gold tab, a color sent by zone, and a test variant tint all show |

Summary: `16 models, range ends broken 0 of 16, triangles pass 16, 8 damaged, 6 pick builds (triangles pass 6), ranges broken 0 of 256, named parts pass 30 of 30, outline points pass 16 of 16, triangle steps pass 16 of 16, 184 to 340 in 7 steps (4 in range), errors 0`.

The seam adds 24 triangles to each steel can: pull ring 252 sealed and 240 opened (it was 228 and 216), flat top 192 (was 168), damaged 348 and 288. The six stay-tab cans are unchanged. Going up, the pull ring's 16 sides (332, 320) are skipped as over 300.

New:
1. **The opening is set three ways.** The spec gives a length share, a far end 2 mm inside the edge, and a near end "just in front of the rivet". The probe keeps the length and the far end, so the near end lands where they put it (guess 21). That is 4.8 mm in front of the rivet on the standard can, 2.8 to 6.0 mm across the ranges, and 0.7 to 1.1 mm on the pull ring. On the pull ring the tear strip runs "from the rivet"; the probe draws it as the opening's outline, so it starts at that same point.
2. **The ring has more room than the range's note says.** As the probe lays it out, the 22 mm ring would reach the rim only below a body of about 47 mm.

Guesses: 8 and 19 dropped. Guess 6 is now only the seam's outer face: one face from its flat underside back to the wall, like the rim (guess 2). Guess 11 is now only the strip's outline. Guess 16 also covers what black and gold look like. Guess 21 added (new finding 1).

Every suggestion in "What the spec could add" landed: 1 the seam's direction, 2 the hole's name, 3 "near the rim", 4 a default side count, 6 markers (map part 3), and 7 the seam heights note. Number 5 landed as the rule that skips an up step that goes over.
