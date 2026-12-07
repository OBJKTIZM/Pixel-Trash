# Probe: Lawn chair, second round

- **Spec:** `library/docs/specs/lawn-chair.md`, status "draft 0.4, 2026-12-06", format 7. The quick check at the end covers it; the sections above describe draft 0.3.
- **Spec commit:** `f19dff8`, repo at `44fd547`. The spec, shared lists, map and template had no unsaved changes. The probe tools had this round's own changes, not yet committed: `skip` for steps up that would pass the top, `rangeOf` taking a variant's own share and range, and the named parts check taking a size's whole name.
- **Why:** a re-probe on the current draft, after the owner agreed the answers to the named parts, outline points and triangle steps findings. The last round built draft 0.2, whose sizes couldn't all be true and whose pivots locked the chair.
- **Built:** 3 variants × open and folded flat (6 models), each arms option on the classic (6 pick builds), and "torn" on all 3. Each whole model at every step of its ladder. Probed 2026-12-06.
- **Evidence:** `results.json`, `shots/`. To redo: `node field-guide/probes/tools/run.mjs lawn-chair`, then `node field-guide/probes/lawn-chair/extra-shots.mjs` for the side views.
- **Pages read** beyond the spec, shared lists and map (parts 3 and 6): the [tube frame](../../../library/docs/recipes/tube-frame.md) recipe page (the spec's recipe line) and the [template](../../../library/docs/specs/template.md). The recipe settles the bends, the flat bar's thickness and the texture layout; the template settles the arms' default. The spec's prose names the shopping cart and hand truck only as earlier tube frames; the build needs nothing from them, so they weren't read.
- **Earlier round:** [report-1.md](report-1.md). Its screenshots are in git history.

## Result

Every check passes. The kite layout folds, every size comes out right in both states, and every range corner builds.

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500) | pass | 604 on every model. Bare strip arms 580. Torn 612, under 3,000. |
| Texture (medium: 1024, one set) | pass | 1024: a color sheet and a shine-and-metal sheet on one layout |
| Sizes within 1 mm | pass | 124 of 124, on every model and pick build. Webbing width is printed, so it is read from the print. The two angles and the front pivot are read from the build's own paths (a pivot is a point inside two tubes). |
| Pivot at base center, front +Z | pass, by the map | Base at y = 0. Centered on the ground between the base braces, as the spec and map say. The tool centers the whole box: 5.8 mm off on the classic and wide, 29.7 on the low beach, 0 folded (it was 87). Front is the seat's front. |
| One material (see-through panels take their own) | pass | 2: opaque, and see-through for the webbing |
| Readable at 2 m | pass | 480 px tall (`near.png`, cropped by the tool). Bare tube frame, arm caps, checked webbing with its stripes all read (`hero-classic-open.png`). |
| At 10 m | pass | 95 px: still a chair, the checks turn to speckle |
| Damage keeps the texture layout | pass | All 3 torn models use no new texel |
| Picks | pass | Plastic cap (the default), wood slat and bare strip, open and folded |
| Named parts | pass, 15 of 15 | `front legs`, `back legs`, `seat frame`, `back frame`, `base braces 1` and `2`, `arm rests`, `arm cap 1` and `2`, `webbing`, and the printed `pivots` (8 markers) |
| Outline points | pass, 6 of 6 | 16 bends and ends, all draggable |
| Triangle steps | pass, 6 of 6 | No step goes the wrong way, loses a part or size, or uses a new texel |
| Variants from sizes alone | pass, 3 of 3 | The build never asks a variant's name |
| Range corners | pass | 0 of 32 |
| Range ends | pass | 0 of 10. The only problem with no size moved is the tool's box-centered pivot. |

Shots:
- `sheet.png`, `sheet-damaged.png` (rows overlap, a tool limit), `ends.png`;
- `hero-*` and `top-*` for each variant and state;
- `hero-classic-*-plastic-cap`, `-wood-slat` and `-bare-strip` for the picks;
- `hero-classic-torn.png`, `near.png`, `far-10m.png`, `texture.png`;
- `side-*` for the classic and low beach, open and folded, from `extra-shots.mjs`.

By eye, the three must-haves read: a thin bare-metal frame with arm rests along the top, a checked seat and back in green, white and yellow, and a folded chair that is one thin bundle (`side-classic-folded-flat.png`). From the side, the open chair shows its kite plainly (`side-classic-open.png`).

## What the numbers mean

**The kite.** Built in the spec's order, the classic's back pivot sits 243 mm up and its back leg leans 25° from upright (low beach: 78 mm, 33°). The back leg's top and the front pivot are both 331 mm from the back pivot. The arm rest between its pivots is 187 mm (low beach 144). The front leg leans 5° (low beach 9°).

**What follows from it, open** (none of these are written in the spec):

| | Classic and wide | Low beach |
|---|---|---|
| Height | 748 | 583 |
| Depth | 606 | 595 |
| Base braces, front to back | 419 | 350 |
| Arm top, with its cap | 572 | 385 |
| Outside width | 520 (wide 577) | 520 |

The seat's front stands about 115 mm ahead of the front brace.

**Folded.** The folded height comes out exact: 812.9 (low beach 636.9). The back frame's top is the highest point. The arm rest's front end comes 14 mm under it (low beach 57). The thickness is 70.0: the seat's back tube stands out in front and the back's foot tube behind (guess 25). The front brace hangs 242 mm off the ground (low beach 208), since the bundle stands on the back brace.

**Triangles.** The classic as built is 604:

| Part | Triangles |
|---|---|
| Base braces | 108 each |
| Legs | 32 a pair |
| Seat and back frames, with their back and foot tubes | 136 each |
| Arm rests | 24 |
| Caps | 12 each |
| Webbing | 4 |

**The ladder**, the same on every model:

| Step | What | Triangles |
|---|---|---|
| −2 | the seat and back frames' bends to one piece (rule 2) | 412 |
| −1 | the base braces' bends to one piece (rule 2) | 508 |
| **0** | as built: every bend in three pieces, tubes on 6 sides | **604** |
| +1 | every tube to 12 sides (rule 3) | 1180 |
| +2 | every bend in five pieces (rule 2) | 1564, *over*, skipped |

- **Down steps exist now** because step 0 follows the recipe's three-piece bends.
- **Rule 5 gives nothing:** the spec names no rounded edges. The arm rest and caps are hard boxes, and a tube's bend is rule 2's.
- **The five-piece bends alone** would be about 796, in range. They are lost because they come after the 12-sided tubes.

## Range ends

Each ranged size at both ends, one at a time, the rest as the classic. Shares follow.

| Size | Low | High |
|---|---|---|
| seat depth | 380: fine | 460: fine |
| seat width | 420: fine | 540: fine |
| back lean | 15: fine | 30: fine |
| tube | 19: fine | 25: fine |
| webbing width | 57: fine | 76: fine |

Every end is 604 triangles.

## Guesses

Numbers carry over from the last round; settled ones are gone. The code marks each (`// guess 13`); step guesses are marked `// step guess:`.

| # | What the spec didn't say | The guess |
|---|---|---|
| 10 | How far each base brace runs up its leg | 80 mm from the corner |
| 12 | How the folded bundle stands | The back leg upright on the back brace, so every piece points straight up, as "folded height is the back leg below the pivot plus the back length" implies |
| 13 | Where the arm rest ends, and what the stop is | From the front leg's outside face back to the back frame's back face. The stop is the arm rest's end; nothing more is modeled. |
| 17 | How many straps | As many as fit across each panel, the leftover shared as gaps: seat 7 down and 6 across, back 5 down and 8 across (wide 8 and 6) |
| 19 | How the rivets show | A dot printed on each tube. The recipe puts them in the normal map, which the probe doesn't build. |
| 21 | Which straps torn takes | Three down straps from the middle of the seat, the outer two hanging from the front tube; two cross straps from the upper back |
| 23 | What the tint words look like; where the stripe runs | A shade for each color word; the stripe a fifth of the strap's width, down its middle |
| 24 | What "the back leg below the pivot" is measured to | Along its line to the bottom of the back brace's bar, so folded it stands exactly the folded height tall |
| 25 | Where the seat's back tube and the back's foot tube sit | One tube along from the back pivot, and so far off the side tubes (22.5 mm) that the folded bundle is the folded thickness deep. They overlap the side tubes by 2.5 mm. |
| 26 | The arm cap's size | A box as long and wide as its arm rest |
| 27 | Which name the arm cap takes | The loose part's words, `arm cap`, numbered, rather than the pick's option words |
| 28 | Where each webbing panel lies | From the middle of its back or foot tube to the middle of its front or top tube. Folded, the seat's and back's panels lie almost in one plane. |
| 29 | Which part a pivot's marker names | The outermost at that joint: front pivots on the front legs, back pivots on the seat frame, arm pivots on the arm rests |
| 30 (step) | Whether tubes are rule 3's small round parts going up | Yes: to 12 sides |

Step guesses: the base braces' bends go down first, since they are low and seen least. A bend's curve keeps the recipe's radius at every step, and each point's place on the texture comes from the true curve, so the prints stay put. Up steps put the cap's polygon inside the 6-sided cap's spot, so the layout never changes.

## What failed

No check fails. Findings:

1. **Most points move only with shares that have no range.** Seat height, back length, folded height, front pivot and seat slope all follow the seat depth. So a drag on a bend scales the whole side. Only the back frame's top bends have a size of their own, the back lean. The spec chose this so the chair always folds, but the browser will feel it.
2. **The back webbing is 150 mm narrower than the seat's.** The back frame is innermost in the across line, so the back has 5 straps down against the seat's 7. The spec's "one more strap down" for the wide chair holds on both panels.
3. **Going up loses a step that fits.** The five-piece bends come after the 12-sided tubes in the rule's order, so they are skipped, though alone they would be 796.
4. **The folded front brace hangs in the air,** 242 mm up on the classic. That follows from the layout, and the spec says the bundle stands on the back brace.

Smaller points:
- The arm rest's front end comes within 14 mm of the back frame's top when folded on the classic. There is room, but not much.
- At the hero angle the folded chair shows the seat's underside webbing; the side view reads better.

Not tested: normal maps, looks, aging, bent, snapped, flattened and melted, and the chair with its caps off on its own.

## Since the first probe

### Old guesses

| Old # | About | Now |
|---|---|---|
| 1 | What back height measures | **Settled:** back length, from the back pivot to the top of the top tube |
| 2 | What seat width measures; which tube sits inside which | **Settled:** the seat frame's outside; the across line |
| 3, 4 | Where seat height and seat depth are measured | **Settled** by the sizes line |
| 5 | How much the seat slopes | **Settled:** seat slope, 20° (low beach 24°) |
| 6 | How high the arm rests are | **Settled:** level on the legs' tops, by the kite |
| 7, 8 | How far the legs spread; whether they're straight | **Settled:** straight, placed by the kite |
| 9 | How tubes bend | **Settled** by the recipe: twice the tube's thickness, three pieces for a right angle |
| 10 | The base braces | **Partly:** across the feet, on the ground. How far up the leg is open (10). |
| 11 | The center of the base | **Settled** by the spec and map |
| 12 | How the pieces lie folded | **Mostly** by the folding line. That the back leg stands upright is open (12). |
| 13, 14 | The arm rest's size and thickness | **Mostly:** width 3 tubes, a fifth of a tube thick (recipe), cap half a tube. Its ends are open (13). |
| 15 | Which arms go with which variant | **Settled:** any variant takes any; the default is the first |
| 16 | The aluminum strip's bend | **Gone:** the bare strip is the arm rest itself |
| 17 | How many straps | **Partly:** they follow the panel and the webbing width (17) |
| 18 | What the straps end on | **Settled:** the seat's back tube and the back's foot tube |
| 19 | How rivets show | **Partly:** the recipe puts them in the normal map (19) |
| 20 | The texture layout | **Settled** by the recipe |
| 21 | How far torn goes | **Mostly:** three down straps, two hanging, two cross straps (21) |
| 22 | Shine and metal, and the see-through material | **Settled** by the shared lists and map part 6 |
| 23 | Tints | **Mostly:** the spec's tints (23) |

### Old failures

| Old # | Failure | Now |
|---|---|---|
| 1 | Depth 288 mm over | **Fixed:** depth follows and isn't written |
| 2 | Folded height 126 to 146 mm over | **Fixed:** 812.9 against 812.9 |
| 3 | The listed pivots locked the chair | **Fixed:** a kite of four that folds, with the back frame on a stop |
| 4 | Every range corner broken | **Fixed:** 0 of 32 |
| 5 | Straps with nothing to wrap round on two edges | **Fixed:** the seat's back tube and the back's foot tube |
| 6 | No arm rest size | **Fixed:** a width share, and a thickness from the recipe |

### New with the revision

| Change | How it landed |
|---|---|
| Everything seen from the side is a share of seat depth | Built from `resolve()`. Every range corner is the same chair scaled. |
| Angles as sizes | Seat slope and back lean in degrees, measured within 1° |
| The kite, the across line and the folding line | Built in the spec's order; the chair folds by turning its pieces |
| Arm rests a fixed strip, arm caps a loose part | The cap comes and goes with the arms pick; the bare strip has none |
| Tints with defaults | Green down straps, white cross straps, yellow stripes, white caps |
| Named parts (agreed answer) | Repeats numbered from the front left: `base braces 1` (front), `arm cap 1` (left) |
| Outline points (agreed answer) | The layout's bends and ends; a bend's point is its curve's middle |
| Step 0 follows the recipe (agreed answer) | Bends in three pieces, so the chair now steps down |
| Rule 5 in steps (agreed answer) | Nothing to step: no rounded edges |
| Going up: counts, and skip past the top (agreed answer) | Tubes to 12 sides; five-piece bends over the top, skipped |
| Printed fixed details leave markers (agreed answer) | The 8 riveted pivots, each on its outermost part |

## What the spec could add

Suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Say that the folded thickness is the seat's back tube and the back's foot tube standing out on either side, and how far each sits off the frame | The spec, layout |
| 2 | Say what "the back leg below the pivot" is measured to | The spec, layout |
| 3 | Say where the arm rest ends front and back, and what the stop is | The spec, layout |
| 4 | Give the arm cap's size, or say it covers its arm rest | The spec, loose parts |
| 5 | Say which name a loose part takes when a pick chooses its design: its own words or the option's | Map part 3 |
| 6 | Say where each webbing panel lies, since folded they meet | The spec or the recipe |
| 7 | Say whether the seat and back share a strap count | The spec, Shape |
| 8 | Say which part a joint's marker names when several parts meet there | Map part 3 |
| 9 | Say whether thin tubes are rule 3's small round parts that go to 12 sides going up | Shared lists, triangle steps |
| 10 | Going up, let a step that would fit alone still be tried after a bigger one is skipped | Shared lists, triangle steps |

## Tool suggestions

1. The pivot check and the range ends center the whole box. The map says the middle of what touches the ground, and on the low beach they differ by 30 mm.
2. `sheet.png` spaces its rows too close, so the chairs overlap.
3. The 2 m shot is cropped to 480 × 360, which cuts a chair 480 px tall.
4. A side view in `run.mjs` would save the extra shots script; it reads a tube frame best.
5. Sizes in degrees are judged within 1 like mm. That is fine for now, but the check could say so.

## Quick check on draft 0.4 (2026-12-06)

Rebuilt: the arm rests' ends and stop, where the webbing panels lie, the pivots' markers, the step up, and the tints. The rest is as above.

| Change | Landed? |
|---|---|
| Folded thickness: the seat's back tube in front, the back's foot tube behind, each by as much | Yes, already built so: 70.0 on all three. Guess 25 is now only "one tube along from the back pivot". |
| The back leg below the pivot runs to the bottom of the back brace | Yes, already built so: folded height 812.9 and 636.9, exact (guess 24 settled) |
| Arm rest from flush with the front leg's front face to just behind the back frame, its end turned down into a tab, the stop | Yes. Open, the tab's front face touches the back frame's back face. The back leg clears it at every range corner. |
| Arm cap as long and wide as its arm rest | Yes, already built so (guess 26 settled) |
| Each panel takes the straps that fit its own width | Yes: seat 7 down, back 5 (wide 8 and 6). Guess 17 is now only how the gaps are shared. |
| Seat webbing under its front and back tubes, back webbing behind its top and foot tubes | Yes. Folded, the two panels lie 25 mm apart on the bundle's faces (guess 28 settled). |
| A pick choosing a part's design leaves it its name | Yes: `arm cap 1` and `2` (guess 27 settled) |
| A joint's marker names the first part there in the layout | Yes: front and back pivots on `seat frame`, arm pivots on `front legs` and `back legs` (guess 29 settled) |
| Thin tubes stay at 6 sides going up | Yes. The 12-sided step is gone; going up is the five-piece bends, 820, in range (guess 30 dropped). |
| Colors: picked, then the variant's own, then the object's | Read in that order. No variant sets its own. |

Run: `lawn-chair: 6 models, range ends broken 0 of 10 (and 1 problems with no size moved), triangles pass 6, 3 damaged, 6 pick builds (triangles pass 6), ranges broken 0 of 32, named parts pass 15 of 15, outline points pass 6 of 6, 16 points, 16 dragged, triangle steps pass 6 of 6, 436 to 820 in 4 steps (4 in range), errors 0`

Ladder, on every model: 436, 532, **628**, 820. None under, over or skipped. As built went from 604 to 628: each tab is 12 triangles.

New:
1. **Folded, the stop's tab passes through the back leg and the back frame's side.** Folded, the build stands every piece in one plane (guess 12). The arm rest's turned-down end then points forward into those two tubes: on the classic it sits 313 to 318 mm up, inside both. The spec could say how the tab clears them when the chair folds.
2. The tab's size isn't given (guess 31).

Guesses: dropped 13, 24, 26, 27, 28, 29 and 30. Added 31: the tab hangs one tube below the arm rest, as thick as the arm rest, from its outer edge in to the back frame's inner face.
