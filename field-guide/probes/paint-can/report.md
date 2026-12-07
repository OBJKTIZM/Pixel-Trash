# Probe: Paint can, second round

- **Spec:** `library/docs/specs/paint-can.md`, status "draft 0.5, 2026-12-06", format 7. See the quick check at the end; the sections above it were written on draft 0.4.
- **Spec commit:** `abc3d6e`, repo at `73a45ac`. The spec, shared lists, map and template had no unsaved changes. The probe tools had this round's own changes, not yet committed: `curveAt`, the curve's `max`, the marker's `on`, and steps marked under or over.
- **Why:** a re-probe on the current draft, after the owner agreed the spec manager's answers to the named parts, outline points and triangle steps findings (the owner's go-ahead, 2026-12-06).
- **Built:** 2 variants × sealed and opened (4 models), 10 pick builds, and "crushed from the side" on both. Each whole model at every step of its ladder. Probed 2026-12-06.
- **Evidence:** `results.json` (the standard run), `extra.json` (switches, finish and paint left), `shots/`. To redo: `node field-guide/probes/tools/run.mjs paint-can`, then `node field-guide/probes/paint-can/extra.mjs`.
- **Pages read** beyond the spec, shared lists and map (parts 3 and 6): the [spun profile](../../../library/docs/recipes/spun-profile.md) recipe page and the [template](../../../library/docs/specs/template.md). The template settles the pick and switch defaults.
- **First probe:** [report-1.md](report-1.md). Its screenshots are in git history.
- **Rerun** later on 2026-12-06, on the same draft and the six rule answers' tools: going up, a step that would pass the top is now skipped. The quart's 440 is marked skipped instead of over. Nothing else changed.

## Result

Every check passes. The revision settled most of the first round's guesses, and the stored hero angle now shows the paint left.

| Check | Result | Measured |
|---|---|---|
| Triangles (the spec's 100 to 400) | pass | Gallon 308 sealed, 332 opened; with the grip 316 and 340. Quart 216 and 240. |
| Damaged triangles (up to 800) | pass | Gallon 524, quart 432 |
| Texture (small: 512, one set) | pass | 512, one set |
| Sizes within 1 mm | pass | Every measured size. The lid's groove depth can't be measured: the groove is printed. |
| Pivot at base center, front +Z | pass | Centered on the can. The bail and grip move the outline's middle 0.4 mm forward, 7.8 mm with the grip; map part 3 says a hanging handle doesn't move the pivot. |
| One material | pass | 1 |
| Readable at 0.6 m | pass | Gallon 446 px, quart 282 px, at the spec's tilt 60. Seams, lid, ears and bail read. |
| What's left inside | pass | At tilt 60 both "dried halfway up" and "a dried skin on the bottom" show (`extra-paint-halfway-hero.png`, `extra-paint-skin-hero.png`). |
| At 10 m | pass | 27 px: the pale can and its outline |
| Damage keeps the texture layout | pass | 0 new texels against the opened can |
| Picks | pass | Each finish and paint-left option, sealed and opened |
| Named parts | pass, 16 of 16 | `body`, `bottom seam`, `top seam`, `band`, `lid`, `ears 1`, `ears 2`, `bail`, and `grip` when switched on |
| Outline points | pass, 4 of 4 | 6 rings, all draggable |
| Triangle steps | pass, 4 of 4 | No step goes the wrong way, loses a part or size, or uses a new texel |
| Variants from sizes alone | pass | The quart comes from its diameter and its `without` |
| Range corners | pass | 0 of 4,096 |
| Range ends | 3 of 24 flagged, all one tool point | At diameter 65, seam width 1.01 and bail wire 4 the bail stands past the seams, and the ends check centers the whole box, bail included. The can itself is centered. |

Shots: `sheet.png`, `sheet-damaged.png`, `hero-*` and `top-*` at tilt 60, `near.png`, `far-10m.png`, `ends.png`, `texture.png`. From `extra.mjs`: `extra-grip`, `extra-grip-and-drips`, `extra-side`, `extra-front`, `extra-from-above`, `extra-painted`, `extra-plated`, `extra-near-quart`, `extra-near-gallon-opened-halfway`, `extra-paint-halfway-hero`, `extra-paint-skin-hero`, `extra-paint-skin-hero-quart`.

## What the numbers mean

**Every size moves with the can.** The seam width, ears, bail drop and grip are shares of the diameter, so the lid always fits inside the top seam. The band is 3.4 mm on the gallon and 2.2 mm on the quart, both modeled. At the smallest diameter (65) it is 1.3 mm, so the build prints it on the lid's edge and leaves a `band` marker, as the spec says.

**Triangles, gallon sealed (308):**

| Part | Triangles |
|---|---|
| Bottom and wall | 36 |
| Bottom seam | 48 |
| Top seam | 96 |
| Band | 24 |
| Lid | 12 |
| Two ears | 32 |
| Bail wire | 60 |

Opened adds the inside wall and floor and loses the lid: 332. With the grip the wire splits round it: 316 sealed, 340 opened.

**The ladder:**

| Model | 10 sides (rule 6) | Seam bevel (rule 5) | **As built, 12** | 16 sides (rule 6) | Bail and grip at 12 (rule 3) |
|---|---|---|---|---|---|
| Gallon sealed | 252 | 284 | **308** | 380 | 440 *over* |
| Gallon opened | 272 | 308 | **332** | 412 *over* | 472 *over* |
| Quart sealed | 160 | 192 | **216** | 288 | 288 (no bail) |
| Quart opened | 180 | 216 | **240** | 320 | 320 (no bail) |

Nothing goes under 100. The lid's groove stays printed at every step, as the spec's exception now says.

**The finish shows on a clean can.** Plated: a white paper label stopping short of each seam, bare tin between. Painted: print up to the seams. With the default white tints the difference is a thin band of tin (`extra-plated.png`, `extra-painted.png`).

## Range ends

All 24 ends build and measure within 1 mm. Three flag "the pivot is off center": the bail's wire rests on the body wall and stands past the seams when the seam is thin or the wire thick (diameter 65, seam width 1.01, bail wire 4). The map's rule leaves hanging handles out of the pivot, so the check should too (tool suggestion 1). Every end is 284 to 308 triangles.

## Guesses

Numbers carry over; settled ones are gone. The code marks each (`// guess 9`); step guesses are marked `// step guess:`.

| # | What the spec didn't say | The guess |
|---|---|---|
| 3 | What lies between the top seam's flat top and the band | An upright inner face at the body wall, down to the band |
| 5 | Where the sealed band ends under the lid | At the lid's edge; the part under the lid is left out |
| 6 | How wide the printed groove is | A dark ring just inside the lid's edge |
| 7 | Which way the six-sided ears point | Corners front and back, flat top and bottom |
| 9 | The bail's bends, where the drop is measured from, its straight middle without a grip | Five straight pieces following the can. The drop runs from the ears' middle, where the wire hooks, to the wire's middle line. The straight middle is the grip's length, with or without the grip. No wire is built inside the grip. |
| 14 | The level of "dried halfway up" | A floor at half the can's height, with a paint ring on the wall. A skin colors the floor at the bottom seam's height. |
| 15 | How far a plated label stops short of the seams | 6 mm |
| 18 | Label art, the grip's color, the drips | Placeholders: red stripes and "PROBE" in 25 mm letters, a wood-brown grip, six drips a shade darker than the paint |
| 19 | Where in the shared lists' range "crushed from the side" goes | 60% across, 15% bulge, 4 extra rings, seams unbent; the bail keeps its shape and moves with the wall |
| 20 | How paper, paint and bare tin differ in shine | One setting |
| 21 | The side count as built: the small class now says 10 to 16 | 12, as before. The slider starts there. |

Step guesses: the top seam's flat top and inner drop are its rounded edge, so rule 5 makes them one bevel. The bail wire and grip are small round parts, back to 12 going up. Flat discs' texture spots shrink at 10 or 16 sides, so no step uses a new texel.

## What failed

No check fails on the can. Findings:

1. **The lid's groove depth has nothing to show.** It has a range (4 to 8), but the groove is printed, it plugs down where nobody sees it, and an opened can's lid is gone. A slider for it would change nothing.
2. **The default tints make a white can.** White label, white paint and bare tin are close in tone. The paint left still reads at tilt 60, but the plated label's tin margin and the printed groove are faint.
3. **The gallon's up steps run out fast.** 16 sides takes an opened gallon to 412, over 400. Only the sealed gallon has one up step in range.

Not tested: aging and looks, normal maps, the other three damages, plastic grips, pint sizes.

## Since the first probe

### Old guesses

| Old # | About | Now |
|---|---|---|
| 1 | Ring 3's place | **Settled:** a flat step in, at the same height |
| 2 | The flat bottom | **Settled:** level with the bottom seam's lower edge |
| 3 | The top seam's top and inside | **Partly:** a flat ring as wide as the seam stands out. The drop inside is guessed (3). |
| 4 | The band's height | **Settled:** level with the lid's top |
| 5 | Where the band ends | **Partly:** opened, at the opening's edge. Sealed is still guessed (5). |
| 6 | The groove, printed or modeled | **Settled:** printed, just inside the lid's edge, at every step. Its drawn width is guessed (6). |
| 7 | The ears' shape, height, depth | **Mostly:** six-sided plates, ear height, depth from the body wall. Which way they point is guessed (7). |
| 8 | The ears' height on the can | **Settled:** their tops touch the top seam |
| 9 | The bail's shape and drop | **Partly:** bent to follow the can; bail drop 0.5 of the diameter (9) |
| 10 | Bail front or back | **Settled:** across the front |
| 11 | Sides on the wire and grip | **Settled:** the shared lists give thin tubes 6 |
| 12 | Opened lid gone or beside | **Settled:** gone when opened |
| 13 | The inside of an opened can | **Settled:** straight down from the opening's edge; no ledge |
| 14 | Paint left heights | **Partly:** the floor at the bottom seam's height or the paint left (14) |
| 15 | What the label covers; plated against painted | **Mostly:** paper between the seams, short of each, on plated; print to the seams on painted (15) |
| 16 | Pick defaults | **Settled** by the template: the first option |
| 17 | Switches on or off | **Settled** by the template: off |
| 18 | Colors, art, drips | **Partly:** the tints have defaults (18) |
| 19 | Crushed from the side | **Mostly:** the shared lists give the range (19) |
| 20 | Shine | **Open** (20) |

### Old failures

| Old # | Failure | Now |
|---|---|---|
| 1 | 384 of 1,024 range corners broke | **Fixed:** shares for the seam width and grip. 0 of 4,096. |
| 2 | Paint left hidden at the hero angle | **Fixed:** the spec's hero angle, tilt 60 |
| 3 | The bail and ears mostly guesses | **Mostly fixed:** shape, sizes, side and drop given |
| 4 | "Diameter is the widest point" false on the gallon | **Settled:** the spec says ears and bail stand out past it |
| 5 | The finish pick changed nothing | **Fixed:** paper short of the seams against print to the seams |
| 6 | The quart kept the grip | **Fixed:** in its `without` |
| 7 | The narrow band barely read | **Settled:** under 2 mm it is printed; the gallon's and quart's are modeled |
| 8 | Crushed reads as pinched | **Partly:** the shared lists set the range; the shape is still the probe's |

The first report's tool fixes 1 to 5 are all in the tools now. Number 6, the pivot with hanging parts, is still open: it is the three flagged range ends.

### New with the revision

| Change | How it landed |
|---|---|
| Shares of the diameter | Built from `resolve()`; each measured within 1 mm |
| The ring names in the spec (agreed answer) | The spec's six names, written as every probe writes ring ids, without "the" and "'s": `bottom seam bottom` to `top seam top`. These match the first round's ids; the spec now names them. Each point sits on its own mesh. |
| Fixed details top seam, bottom seam, band, ears | Each is its own named mesh; the ears are numbered |
| Template defaults | First option for picks; switches start off, so the standard run has no grip or drips; `extra.mjs` builds them |
| The exception's hero angle, tilt 60 | Used by every shot; the paint left shows |
| Small objects take 10 to 16 sides (agreed answer) | Built at 12 (guess 21). Down to 10, up to 16 in one step; the bail and grip back to 12 |
| The groove stays printed at every step (agreed answer) | The old up step that modeled it is gone |
| A moved piece prints over its part (agreed answer) | No step moves a piece. The printed band at small diameters leaves a marker on `lid`. |

## What the spec could add

Suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Drop the lid's groove depth's range, or say what it shows | The spec |
| 2 | Say how far a plated label stops short of the seams | The spec |
| 3 | Say where the bail drop is measured from, and how long the bail's straight middle is with no grip | The spec |
| 4 | Say which way the six-sided ears point | The spec |
| 5 | Consider a default label tint that stands apart from bare tin and white paint | The spec's tints |
| 6 | Give the small class a default side count, or let going up take smaller steps near the top | Shared lists |

## Tool suggestions

1. **Pivot in the ends check.** `ends()` centers the whole box, so a bail standing past the seams flags "the pivot is off center". Map part 3 leaves hanging handles out. Center on the body, or on what touches the ground.
2. **Switches in the standard run.** Picks get their own builds; switches don't. The grip and drips are checked only by `extra.mjs`.

## Quick check on draft 0.5 (2026-12-06)

Rebuilt: the label margin, the tints (blue by default) and the comments on the ears and bail. The ears and bail already matched the new words, so their shapes are unchanged.

| Change | Landed? |
|---|---|
| Label margin, 0.036 of the diameter | Yes: gallon 6.05 mm, quart 3.89 mm (it was a 6 mm guess); painted, printed to the seams with no margin |
| Label background "blue or red or white", blue first | Yes: a blue label stands apart from the tin and the white paint (`extra-plated.png`, `extra-paint-halfway-hero.png`). Label text turns light on a dark label. |
| Ears: flat edges top and bottom, corners front and back | Yes: already built that way; guess 7 settled |
| Bail drop measured to the wire's middle line; its straight middle is the grip length, grip or not | Yes: already built that way; most of guess 9 settled |
| No range on the lid's groove depth | Yes: no slider; 2,048 range corners (was 4,096), 0 broken; 22 range ends (was 24) |
| Small objects are built at 12 sides | Yes: guess 21 settled |
| Tints: the object's, a variant's own, the browser's choice | Yes: blue and white by default; a red pick, a paint color sent by zone, and a test variant tint all show. The drips now take the paint tint. |

Summary: `4 models, range ends broken 3 of 22, triangles pass 4, 2 damaged, 10 pick builds (triangles pass 10), ranges broken 0 of 2048, named parts pass 16 of 16, outline points pass 4 of 4, triangle steps pass 4 of 4, 252 to 440 in 5 steps (4 in range), errors 0`.

The ladder and triangle counts are unchanged. The three broken range ends are the same "pivot is off center" as before (Tool suggestion 1). Old findings 1 (the groove depth's range) and 2 (a white can) are fixed. Finding 3 (the gallon runs out of up steps) stands.

New:
1. The drips are drawn in the paint tint, white by default, so a white label would hide them. The template's proposed rule, that default colors stand apart, covers the defaults but not a chosen white.

Guesses: 7, 15 and 21 dropped. Guess 9 is now only the bail's five straight pieces. Guess 18 also covers what blue, red and white look like.

Every suggestion in "What the spec could add" landed: 1 the groove's range, 2 the label margin, 3 the bail drop and straight middle, 4 the ears' corners, 5 a label tint apart from tin and paint, 6 a default side count (built at 12; going up skips a step that goes over).
