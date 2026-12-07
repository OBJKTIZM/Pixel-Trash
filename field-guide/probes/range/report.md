# Probe: Range, second round

- **Spec:** `library/docs/specs/range.md`, status "draft 0.6, 2026-12-06", format 7. The quick check at the end is on 0.6, not yet committed; the round above was on draft 0.4.
- **Spec commit:** `abc3d6e`, repo at `73a45ac`. The spec, shared lists, map and template had no unsaved changes. The probe tools had this round's own changes, not yet committed: `curveAt`, the marker's `on`, steps marked under or over, and `rangeOf` taking a variant's own share and range.
- **Why:** a re-probe on the current draft, after the owner agreed the spec manager's answers to the named parts, outline points and triangle steps findings (the owner's go-ahead, 2026-12-06).
- **Built:** 5 variants × closed and "oven door open at door angle" (10 models), 20 pick builds, and "crushed from the side" and "shattered" on all 5. Each whole model at every step of its ladder. Probed 2026-12-06.
- **Evidence:** `results.json`, `shots/`. To redo: `node field-guide/probes/tools/run.mjs range`, then `node field-guide/probes/range/views.mjs` for the spaced sheet, the picks, the clock, the door angles and the damage shots.
- **Pages read** beyond the spec, shared lists and map (parts 3 and 6): the [panel box](../../../library/docs/recipes/panel-box.md) recipe page (the spec's recipe line, a source since 2026-12-04) and the [template](../../../library/docs/specs/template.md). The recipe settles most of the first round's guesses 3 to 15.
- **First round:** [report-1.md](report-1.md), on draft 0.2. Its screenshots are in git history.
- **Rerun** later on 2026-12-06, on the same draft and the six rule answers' tools (going up, a step over the top is skipped). No step was over, so nothing changed.

## Result

Every check passes but one pick build, which is under the class's bottom, a guide. The range corners still break, now for a new reason: the strip at the top of the front.

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500) | pass | 478 to 812. Damaged 484 to 1,044, under 3,000. |
| Texture (medium: 1024, one set) | pass | 1024, one set |
| Sizes within 1 mm | pass | Every size on every model and pick build, door angle too (`views.mjs`: 30, 60 and 90 asked, 30.00, 60.00 and 90.00 measured) |
| Pivot at base center, front +Z | pass | Closed: base at y = 0, centered. Map part 3 now says pivot and outline are measured closed; open, the center moves 206 to 229 mm forward. |
| One material | pass | 3: steel, glass, see-through (grates and racks). 2 on the early range, which has no glass. |
| Readable at 2 m | pass | 710 px tall. Backguard with knobs, burners and the oven door with its window read; the early range reads as its own shape (`at-2m.png`). |
| At 10 m | pass | 142 px: a white box, a dark window, burners and knob dots |
| Damage keeps the texture layout | pass | All 10 damaged models use no new texel |
| Picks | pass 19 of 20 | The glass top, closed, is 284 triangles, under 300 (a guide). Coils 534 to 858. |
| Named parts | pass, 40 of 40 | `body`, `cooktop` (by its pick), `backguard`, `oven door`, `handle`, `door window`, `drawer`, `burner 1` to `4` (or `6`), `knob 1` to `5` (or `8`), `oven vent`; `broiler door` and `leg 1` to `leg 4` on the early range; `oven rack` when open |
| Outline points | pass, 10 of 10 | 5 row lines (6 on the early range) |
| Triangle steps | pass, 10 of 10 | No step goes the wrong way, loses a part or size, or uses a new texel. The wide range, open, is 1,520 at its top step, over 1,500. |
| Range ends | pass | 0 of 18 |
| Range corners | **fail: 64 of 512** | All the strip at the top of the front (failure 1) |

Shots: `sheet-spaced.png` (all variants, closed and open), `at-2m.png`, `far-10m.png`, `hero-*` and `top-*` for every variant and pick, `picks-cooktop.png`, `clock-on.png`, `door-angles.png`, `damage-crushed.png`, `damage-shattered.png`, `ends.png`, `texture.png`. The runner's own `sheet.png` and `near.png` are still cramped for an object this big.

## What the numbers mean

**The range got cheaper.** 514 triangles for the freestanding range, against 852 last round. The burners now stand on the top instead of sitting in round wells (the spec), and the edge round of 6 mm is one bevel (the recipe). Per variant, closed and open: freestanding and apartment 514 and 534, wide 774 and 812, European 478 and 498, early 534 and 552.

**Burners** came out 230, 197, 224 (six), 186 and 179 mm, inside the shared 120 to 230.

**Knobs:** one for each burner and one for each oven door (guess 9), in one row of equal cells: 5 on four-burner ranges, 8 on the wide range.

**The ladder**, freestanding closed:

| Step | What | Triangles |
|---|---|---|
| −2 | the doors' and drawers' front edges go hard, the round left to the normal map (rule 5) | 468 |
| −1 | the knobs drop from 8 sides to 6 (rule 3) | 484 |
| **0** | as built | **514** |
| +1 | the burners go from 12 sides to 16 (rule 6) | 578 |
| +2 | every round edge gets 4 steps (rule 5) | 998 |
| +3 | the knobs and the handle bar go back to 12 sides (rule 3) | 1,082 |

Every step is in range on every variant but one: wide open +3 is 1,520, *over*. Wide closed goes 694, 726, **774**, 870, 1,338, 1,482; European 432, 448, **478**, 542, 794, 878; early 480, 504, **534**, 598, 862, 946. Nothing is under 300.

**The row lines.** Oven door top moves with the oven door and drawer; oven door bottom and drawer top with the drawer; toe kick top and drawer bottom stay, since the toe kick is a fixed 80 mm. On the early range the broiler door and drawer lines follow the leg height, which has no range. Its oven door top follows the height, whose 1.508 share has no range of its own, so it can't be dragged (finding: variant shares).

## Range ends

Each ranged size at both ends, one at a time, the rest as the freestanding range. Shares follow their base.

| Size | Low | High |
|---|---|---|
| width | 500: fine | 1,020: fine |
| height | 987: fine | 1,234: fine |
| depth | 530: fine | 760: fine |
| cooktop height | 830: fine | 940: fine |
| oven door | 475: fine | 585: fine |
| drawer | 119: fine | 174: fine |
| window width | 305: fine | 533: fine |
| edge round | 2: fine | 50: fine, 762 triangles |
| door angle | 30: fine | 90: fine |

The tool builds only the closed state at each end, so the door angle's ends change nothing there. `views.mjs` opened the door at 30, 60 and 90 (`door-angles.png`); each measures exactly.

## Guesses

Numbers carry over from the first round; settled ones are gone. The code marks each (`// guess 9`); step guesses are marked `// step guess:`.

| # | What the spec didn't say | The guess |
|---|---|---|
| 5 | The handle's posts, length and place | The shared 25 mm bar, 50 mm off (recipe), on two 20 mm posts, 80% of the door's width, its middle 45 mm below the door's top |
| 9 | "One for the oven" when there are two ovens; the knobs' sides | One knob per oven door. 8 sides, between a thin rod's 6 and a main round part's 12. |
| 11 | Whose left "oven box on the left" means | The viewer's, from the front |
| 12 | The clock's face | Two printed hands |
| 13 | Height of a door with no size (the early range's broiler door) | Doors with no size share what is left equally; the top keeps only the edge round's margin |
| 16 | How big the burners are | 85% of their cell, at most 230 mm, 12 sides |
| 17 | Heights within "up to about 30 mm" | Gas ring 18 mm, grate 25 mm; drip pan 8 mm, coil 12 mm |
| 18 | The burner designs | Gas: a ring with a grate over it. Coil: a raised drip pan with the coil's flat ring just over it. Glass top: one pane with the rings printed. |
| 19 | The grate's shape | An open see-through box standing on the top, its sides showing frame and cross as feet |
| 20 | The vent slot's height, and the clear strip behind the burners on a top with no backguard | 16 mm tall; a 60 mm strip |
| 21 | The oven's opening | One door thickness in from the door's edges (the recipe puts the inside one door thickness in from the outside) |
| 23 | The texture's spots | In the recipe's order: door, front and backguard in the top half; shell and top next; inside, cavity, window and glass top below; small spots at the bottom |
| 25 | How far "crushed from the side" goes | The right side pushed in, its edges cut to 30 cm or less so it can bend; every grate and every other knob gone. The early range's cast iron legs stay straight and move whole with the dented body. |
| 26 | What "shattered" leaves | The pane gone but for eight shards round its edge; the printed inside shows |
| 27 | How glass is drawn | Dark and partly see-through over a printed inside |
| 28 | Brand letters | 25 mm tall, on the backguard, or on the oven door when there is none. Colors are the spec's first tints. |
| 29 | Whether a printed fixed detail has a piece a click can find | Each leaves a marker: `oven vent` on the backguard, the cooktop or the body; `clock` on the backguard |

Step guesses: the burners are the range's main round parts (rule 6); the knobs and the handle bar its small ones (rule 3). Going up, every round gets 4 steps, a quarter of the class's top count.

## What failed

1. **The front strip has no room for knobs at 64 of 512 corners.** With the oven door and drawer at the top of their ranges and the edge round at 50, the strip left at the top of the front is 49 mm (cooktop 830) to 68 mm (cooktop 940). Less the 50 mm round, that is −1 to 18 mm, and a knob is 40. Only variants with knobs along the front need the strip, but the corners try every size.
2. **The glass top is 284 triangles, under 300.** A guide, so not a real failure. Open, it is 304.

Smaller points:
- **The clock and the knobs collide** (`clock-on.png`). On the freestanding range 5 knobs in equal cells put the middle one on the clock. On the wide range 8 knobs crowd a 127 mm clock. The apartment's clock, on a 115 mm backguard, sits apart.
- **The drawer seam is faint** from the hero angle: the 40 mm oven door stands 20 mm proud of the 20 mm drawer front and hides the gap's dark print.
- **The early range's height share, 1.508, is outside the height's range** [1.08, 1.35], and so is the European's 1.0. Neither has a range of its own.
- **"Shattered" is built on the early range** though its block says `without: shattered`. It changes nothing there: no glass.
- Broken glass reads better than last round: the shards make a star on the dark inside (`damage-shattered.png`).

Not tested: normal maps, looks, the painted and stainless finishes as more than a tint, colors by era, the griddle, and the other four damages.

## Since the first probe

### Old guesses

| Old # | About | Now |
|---|---|---|
| 1 | Which pick a variant gets | **Settled:** the first listed (template) |
| 2 | The apartment's and wide range's choices | **Settled:** in their blocks |
| 3 | Gap round doors, seam print | **Settled:** 4 mm, dark print behind, door edges darkened (recipe) |
| 4 | Door and drawer thickness | **Settled:** 40 and 20 (recipe) |
| 5 | The handle | **Partly:** 50 mm off, 25 mm bar. Posts, length and place open (5). |
| 6 | The early range's window | **Settled:** `without: door window` |
| 7 | Window height | **Settled:** half the door (recipe) |
| 8 | Which edges round, how finely | **Settled:** recipe step 3 |
| 9 | Knobs | **Partly:** one per burner and one for the oven, 40 mm (shared). Two ovens and sides open (9). |
| 10 | Backguard thickness | **Settled:** 0.1 of the depth (recipe) |
| 11 | The early range's boxes | **Partly:** oven box on the left, the taller. Whose left is open (11). |
| 12 | The clock | **Mostly:** a switch, half the backguard's height across. Hands open (12). |
| 13 | Toe kick, top strip, broiler door | **Mostly:** toe kick 80 mm (recipe). The broiler door's height open (13). |
| 14 | Toe kick recess | **Settled:** half its height, at most 50 (recipe) |
| 15 | Legs | **Settled:** 40 mm square where the join puts them (recipe); named `leg 1` to `leg 4` |
| 16 | Burner size and place | **Partly:** equal cells (recipe). Size open (16). |
| 17 | "Set into the top", what the cooktop height measures | **Mostly:** burners stand on the top, up to about 30 mm, and the height doesn't count them. Heights open (17). |
| 18, 19 | Burner designs, grate | **Open** (18, 19) |
| 20 | The vent | **Mostly:** a printed slot 0.4 of the width. Its height open (20). |
| 21 | The oven inside | **Mostly:** one door thickness in (recipe). The opening open (21). |
| 22 | The racks | **Settled:** one per 300 mm (recipe) |
| 23 | Texture layout | **Partly:** the recipe's order. Spots open (23). |
| 24 | How far the door opens | **Settled:** door angle, 30 to 90 degrees |
| 25 to 28 | Crushed, shattered, glass, tints | **Partly:** cast iron legs don't bend; tints have defaults (25 to 28) |

### Old failures

| Old # | Failure | Now |
|---|---|---|
| 1 | Early window wider than its door | **Fixed:** no window |
| 2 | Cooktop above the height at 8 corners | **Fixed:** height is a share of the cooktop height. A new strip failure took its place (failure 1). |
| 3 | Two variants by name | **Fixed:** their choices are in their blocks |
| 4 | Nothing may stand above the European cooktop | **Fixed:** the height doesn't count grates |
| 5 | Broken glass reads weakly | **Better** with 4 mm gaps and the shards on a darker inside |
| 6 | Legs bend like rubber | **Fixed:** cast iron doesn't bend (spec); they move whole |
| 7 | The open door moves the pivot | **Settled:** measured closed (map part 3) |

### New with the revision, and the agreed answers

| Change | How it landed |
|---|---|
| Row lines drag with the new ranges | Oven door top moves with oven door and drawer; oven door bottom and drawer top with drawer. See "The row lines" above. |
| The legs are `leg 1` to `leg 4` | Four meshes, found through the size `leg height` |
| Rounds at step 0 follow the recipe | The 6 mm edge round is one bevel. 10 mm and up take 3 steps, a quarter of 12; the 50 mm end is 762 triangles. |
| A moved piece prints over its part | No step moves a piece. The printed vent and clock leave markers on their parts (guess 29). |
| Counts going up and down by part | Burners are main round parts, 12 to 16. Knobs and the bar are small: knobs down to 6, both back up to 12. |
| Small objects take 10 to 16 sides | Nothing on the range is a small object |
| "In the texture" at every step | 0 new texels on every step of every model |
| Named parts for picks and switches | The glass top takes its option's words, `a smooth glass top`; the clock its switch's, `clock`; the legs keep their names through their size |
| Door angle in degrees | Read as degrees, measured back as the angle of the oven door's up vector |
| Clock is a switch | Off unless asked; turned on in `views.mjs` |
| `without` drops sizes | `window width` and `clock` are deleted on the early range; `resolve` keeps them |

## What the spec could add

Suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Give each variant's changed height share its own range, as the template asks. 1.0 and 1.508 are outside the object's [1.08, 1.35]. | The spec |
| 2 | Give the wide range's window share 0.3 its own range; it is under the object's 0.4 | The spec |
| 3 | Make room for front knobs: cap the edge round where knobs go along the front, or say the strip's least height, or let the knobs sit lower | The spec |
| 4 | Say where the knobs go round the clock: split either side, or the clock above the row | The spec |
| 5 | Say "one for each oven" or "one for the oven" on the wide range | The spec |
| 6 | Drop the "a" from "a smooth glass top", since the option's words become the part's name | The spec |
| 7 | Give the grate's shape and the burner parts' heights within "up to about 30 mm", and the vent slot's height | The spec, or shared details |
| 8 | Write the crushed numbers in the shared lists for large boxes too: they read as written for cans | Shared lists, damage shapes |
| 9 | Say what a glass top that falls under 300 should do, or accept it | The spec |

## Tool suggestions

1. Range ends and corners build only the first state, so the door angle's ends never open a door. `views.mjs` does it.
2. A switch starts off, so no tool build ever turns on the clock. `views.mjs` does it.
3. `resolve` keeps a variant's `without` sizes and lists its switches as on; the build deletes and checks them itself.
4. `run.mjs` builds every damage on every variant, even one the block takes away (`without: shattered` on the early range).
5. The summary line's "in range" counts the first variant only. The wide range open is over at +3.

Fixed in this round: `rangeOf` read only the object's size, so a variant's own share and range were lost. It now takes the variant's.

## Quick check on draft 0.6 (2026-12-06)

Rebuilt: the knobs beside the clock, the burner, grate and vent heights, the handle's place, the rounds' ladder (rule 5 in stages), the glass top's name and the tints. The spec and template are not yet committed; repo at `0e3e90c`.

| Change | Landed? |
|---|---|
| Edge round up to 25 (was 50), oven door to 0.62, drawer to 0.18 | Yes. At the worst corner the strip is 74 mm, 49 under the round, so a 40 mm knob fits. Corners 0 of 512 (were 64). A 25 mm round builds at 762 triangles. |
| Each variant's height share has its own range | Yes. The early range's oven door top now drags with its height [1.42, 1.6]. The European's [1.0, 1.0] can't move, as written. |
| Wide range's window share [0.25, 0.33] | Yes, read. The corners test only the object's sizes. |
| One knob for each oven; with the clock on, half each side, the odd one on the right | Yes: 2 left and 3 right on the freestanding, 4 and 4 on the wide; none on the clock (`clock-on.png`) |
| Handle across the top of each oven door, 0.8 of its width, centered | Yes, on both doors of the wide range |
| Gas ring 18, grate 30 on four feet, coil 12 over an 8 mm pan | Yes. The grate's see-through sides show only its corner bars, so it stands on four feet (`picks-cooktop.png`). |
| Vent 16 mm tall | Yes |
| `smooth glass top` without "a" | Yes: the part is `smooth glass top` |
| Glass top under 300 accepted | Yes: 284, marked under, passes |
| Rule 5 a stage at a time | Yes. As built every round is one bevel. Down, the doors go hard; up, 2 pieces, then 4. |
| Tints | Read from the spec, a variant's own, the colors chosen and the picks. The cooktop's color comes only as a tint, since `cooktop` is also a pick. Checked: avocado body, black cooktop. |

`range: 10 models, range ends broken 0 of 18, triangles pass 10, 10 damaged, 20 pick builds (triangles pass 20), ranges broken 0 of 512, named parts pass 40 of 40, outline points pass 10 of 10, 5 points, 5 dragged, triangle steps pass 10 of 10, 468 to 1082 in 7 steps (7 in range), errors 0`

Ladder, freestanding closed: 468, 484, **514**, 578, 686, 998, 1,082. All in range. The wide range open is 1,520 at its top step, now skipped by the tool.

From "What the spec could add": 1 to 7 and 9 landed. Number 8 is for the shared lists, not checked here.

New:
1. **3 pieces isn't a stage.** A round of 10 mm or more is built in a quarter of 12, 3 pieces (recipe), between rule 5's 4 and 2. It only happens near the edge round's top end.

Guesses: 17 settled, and 20's slot height. Narrowed: 5 (the posts and the bar's 45 mm drop remain), 9 (the knobs' 8 sides remain), 18 (the pan's flat top and the coil's flat ring remain), 19 (the 14 mm bars remain). New 30: beside the clock, each side's knobs share equal cells from the backguard's end to 10 mm off the clock's face. Guess 28 also gives each color word its shade.
