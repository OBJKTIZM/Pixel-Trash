# Probe: Refrigerator, second round

- **Spec:** `library/docs/specs/refrigerator.md`, status "draft 0.6, 2026-12-06", format 7. The quick check at the end is on 0.6, not yet committed; the round above was on draft 0.4.
- **Spec commit:** `abc3d6e`, repo at `73a45ac`. The spec, shared lists, map and template had no unsaved changes. The probe tools had this round's own changes, not yet committed: `curveAt`, the marker's `on`, steps marked under or over, and `rangeOf` taking a variant's own share and range.
- **Why:** a re-probe on the current draft, after the owner agreed the spec manager's answers to the named parts, outline points and triangle steps findings (the owner's go-ahead, 2026-12-06).
- **Built:** 5 variants × closed and "main door(s) open at door angle" (10 models), 24 pick builds, and "snapped" and "crushed from the side" on all 5. Each whole model at every step of its ladder. Probed 2026-12-06.
- **Evidence:** `results.json`, `shots/`. To redo: `node field-guide/probes/tools/run.mjs refrigerator`, then `node field-guide/probes/refrigerator/shots.mjs` for the sheets, the ice dispenser, the door angles and the damage shots.
- **Pages read** beyond the spec, shared lists and map (parts 3 and 6): the [panel box](../../../library/docs/recipes/panel-box.md) recipe page (the spec's recipe line) and the [template](../../../library/docs/specs/template.md).
- **First round:** [report-1.md](report-1.md), on draft 0.2. Its screenshots are in git history.
- **Rerun** later on 2026-12-06, on the same draft and the six rule answers' tools (going up, a step over the top is skipped). No step was over, so nothing changed. Rule 5 a step at a time waits for the next draft's re-probe.

## Result

The fridge builds and reads well. Three things fail: an edge round bigger than the door, a 5 mm round that drops the fridge under its class, and two picks that change the depth.

| Check | Result | Measured |
|---|---|---|
| Triangles (large: 500 to 3,000; early single door medium: 300 to 1,500) | pass | 398 (early) to 1,430. Top and bottom freezer 916 closed, 1,042 open; side by side 936 and 1,066; French door 1,280 and 1,430; early 398 and 528. Damaged: snapped 528 to 1,406, crushed 1,893 to 4,929, all under twice the top. |
| Texture (2048; 1024 on the early) | pass | One set |
| Sizes within 1 mm | pass, but for two picks | Every size on every model; door angle 45 measures 45.02, 130 measures 130.02. The recessed grip and the coil under the body change the depth (failure 3). |
| Pivot at base center, front +Z | pass | Closed, as map part 3 now says. Open, the center moves 201 to 353 mm forward. |
| One material | pass | 2: one painted, one see-through (coil, toe grille, wire shelves). Glass shelves add the glass material. |
| Readable at 3 m | pass | 609 px. Box, door split, handles, toe grille and badge read. The seam between stacked doors now reads as a dark line (`near-whole.png`). |
| At 10 m | pass | 183 px: a white box with its split and handles |
| Damage keeps the texture layout | pass, 10 of 10 | No texel used only by the damaged model, snapped included |
| Picks | pass 24 of 24 on triangles | Two change a size (failure 3) |
| Named parts | pass, 44 of 44 | `body`, `toe grille`, `freezer door`, `main door` (or `main door 1` and `2`), `door gasket N`, `handle N` (by its pick), `hinge covers`, `condenser coil`; open adds `shelf N`, `crisper drawer 1` and `2`, `door bin N`, and the early's `freezer box`. With the switch on: `ice dispenser`. |
| Outline points | pass, 10 of 10 | 5 points, all dragged |
| Triangle steps | pass, 10 of 10 | No step goes the wrong way, loses a part or size, or uses a new texel. Several down steps are under the class (failure 4). |
| Range ends | **1 of 22 broken** | Edge round 120 (failure 1). Edge round 5 also drops to 268 triangles (failure 2), which the tool doesn't count. |
| Range corners | **fail: 1,024 of 2,048** | Every corner with edge round 120 (failure 1) |

Shots: `sheet-closed.png`, `sheet-open.png`, `sheet-damaged.png`, `near-whole.png` (3 m), `far-10m-whole.png`, `hero-*` and `top-*` for every variant and pick, `hero-side-by-side-ice.png`, `hero-french-door-ice.png`, `hero-top-freezer-open-45.png` and `-130.png`, `top-french-door-open-130.png`, `hero-*-snapped.png`, `hero-top-freezer-crushed*.png`, `side-top-freezer.png`, `back-early-single-door.png`, `ends.png`, `texture.png`.

## What the numbers mean

**The rounds are where the triangles are.** A 15 mm edge round at 4 steps (a quarter of the large class's 16) on the cabinet and on every door's corners and front edge is about 650 of the 916 triangles. That is why the first down step that touches it falls under 500.

**The ladder**, top freezer closed (the bottom freezer is the same):

| Step | What | Triangles |
|---|---|---|
| −4 | the doors' front edges go hard, the round left to the normal map (rule 5) | 216, *under* |
| −3 | the doors' front edges and every round under 50 mm become one flat bevel (rule 5) | 248, *under* |
| −2 | a big round (50 mm or more) drops to 2 segments (rule 2): nothing here | 896 |
| −1 | the hinge covers move into the texture (rule 1) | 896 |
| **0** | as built | **916** |
| +1 | the doors' front edges get 6 steps, a quarter of 24 (rule 5) | 1,076 |
| +2 | the cabinet's rounds and the doors' corners get the same (rule 5) | 1,588 |

Side by side 216, 248, 896, 896, **936**, 1,096, 1,608. French door 304, 352, 1,240, 1,240, **1,280**, 1,520, 2,192. Early (medium) 194, 218, 266, 378, **398**, 430, 566: its first three are under 300. Open, every step adds 126 to 150 for the inside.

The old build was 388 to 670.

**The row lines.**
- **Top freezer:**
  - the freezer door's bottom and the main door's top move with the freezer door and the height;
  - the main door's bottom and the toe grille's top move with the toe grille height;
  - the freezer door's top moves with the height.
- **Bottom freezer:** the lines move with the variant's own freezer door share, 0.33 to 0.42 of the height.
- **Side by side:** the line between the two doors moves with its own share, 0.38 to 0.46 of the width (guess 24).
- **French door and early:** row lines as expected.

## Range ends

Each ranged size at both ends, one at a time, the rest as the top freezer. Shares follow their base.

| Size | Low | High |
|---|---|---|
| width | 550: fine | 920: fine |
| height | 1,200: fine | 2,030: fine |
| depth | 550: fine | 950: fine |
| freezer door | 452: fine | 602: fine |
| door thickness | 40: fine | 100: fine |
| edge round | 5: 268 triangles, under 500 | 120: **broken**, the opening cuts the round |
| handle length | 167: fine | 418: fine |
| toe grille height | 60: fine | 150: fine |
| ice dispenser width, height | fine | fine |
| door angle | 45: fine | 130: fine |

The tool builds only the closed state at each end. `shots.mjs` opened the door at 45 and 130.

## Guesses

Numbers carry over from the first round; settled ones are gone. The code marks each (`// guess 9`); step guesses are marked `// step guess:`.

| # | What the spec didn't say | The guess |
|---|---|---|
| 1 | How a script reads a layout line | As English: "over" splits rows from the top, "beside" or "two ... side by side" splits a row, the words in brackets are the kind |
| 3 | The gap behind a door, where the gasket sits | 10 mm between the door's back and the cabinet's front (the 4 mm gap round doors is the recipe's) |
| 4 | What the freezer door share measures | The freezer door's own height (width on the side by side); the other row takes the rest |
| 5 | The round on door corners that don't follow the cabinet's top | 15 mm |
| 6 | Hinge covers' size, and the height | 60 mm wide, 15 tall; the top door stops 15 mm short so the cover stays within the height |
| 9 | Handle shape | A bar 25 mm thick (shared), 20 deep, its middle 45 mm in from the opening edge. Latch: a lever on one block. Recessed grip: printed, with a marker. |
| 10 | The toe grille | See-through, set back level with the doors' backs |
| 11 | The gasket | A 25 mm strip flush with the door's edge |
| 12 | The coil's place | 15 mm behind the back, from 0.18 of the height up. Under the body it is hidden behind the toe grille: not built. |
| 13 | Which door snaps | The main door; of two, the right one |
| 15 | Inside sizes | Door bins 80 mm deep, crisper drawers 190 mm tall; the inside built only behind the main doors |
| 16 | How "snapped" hangs | Swung 25 degrees from the top hinge, its free edge dropped |
| 17 | The freezer box's depth | 65% of the inside's depth, its door shut |
| 18 | The texture's spots | In the recipe's order: door fronts and frame in the top half; sides and top next; backs, liner and small strips below |
| 19 | Which materials draw together | Steel, plastic and rubber in one; see-through in a second; glass shelves a third |
| 20 | Tints beyond the spec's | Black gasket; dark door edges (recipe) |
| 21 | The badge | 25 mm letters, 120 mm down, centered on the main door (the left of two) |
| 22 | How far "crushed from the side" goes | The right side pushed in a fifth of the width, deepest just above the middle; only the bending side is cut finer |
| 23 | The ice dispenser | Printed dark, not cut; its middle at 1,300 mm ("chest height"), centered across its door |
| 24 | Whether a column line is an outline point | Yes: the side by side's "freezer door side", the line between its doors |
| 25 | Whether a door's round counts as its edge for the dark print | Yes: a 4 mm gap shows only the round, so a white round reads pale |

Step guesses: the early's big round keeps 2 segments going down, since its soft top is a must-have; the inside's opening keeps its corners going down, or texels of the cabinet's front would show.

## What failed

1. **An edge round bigger than the door.** The round goes to 120 mm; a door is 40 to 100 mm thick. The opening, one door thickness in, then cuts the round's corners. This breaks 1,024 of 2,048 corners and one range end. The build pushes the inside in instead: on the early fridge's 100 mm round its walls are 105 mm.
2. **A 5 mm round drops the fridge under its class.** Under 10 mm a round is one bevel (recipe), and the top freezer falls to 268 triangles, under 500. The tool marks the triangles failing but doesn't count the end as broken.
3. **Two picks change the depth.** The depth takes in handles and coil. With the recessed grip nothing stands out: 747 against 797. With the coil under the body, nothing is at the back: 782 against 797.
4. **The down ladder falls under the class.** One bevel takes about 650 triangles at once, so −3 and −4 are under 500 on every large fridge, and −2 to −4 under 300 on the early one. The slider may go there, marked under (agreed 2026-12-06), but it skips everything between.

Smaller points:
- **The dark rounds are a trade-off.** Printed white, the seam between stacked doors read pale at 3 m. Dark, it reads, but up close every door has a heavy dark frame (`hero-top-freezer-closed.png`), and an open door's edge is all dark.
- Step −2 changes nothing on the four large fridges: only the early one has a big round.
- The ice dispenser reads clearly as a dark recess (`hero-side-by-side-ice.png`).
- The open door's bins show from the hero angle as white blocks on the door's back.

Not tested: dented, bent, shot and melted; stainless as more than a tint; era colors; looks; normal maps; doors missing.

## Since the first probe

### Old guesses

| Old # | About | Now |
|---|---|---|
| 1 | Reading the layout line | **Open** (1) |
| 2 | Depth and handle stand-off | **Settled:** depth takes in handles; 50 mm off (recipe, shared); coil inside the depth |
| 3 | Seam width | **Partly:** 4 mm (recipe). The gap behind the door open (3). |
| 4 | What the freezer share measures | **Open** (4) |
| 5 | Which edges round | **Partly:** step counts (recipe); a door's edge at most half its thickness (spec). Other corners open (5). |
| 6 | Hinge covers | **Partly:** top and bottom corners on the hinge side. Size open (6). |
| 7 | Hinge side of paired doors | **Settled:** outer sides |
| 8 | Picks per variant | **Settled:** the first listed; the early's in its block |
| 9 | Handle | **Partly:** 50 off, 25 bar, middle at 1,050 mm (recipe). Shape open (9). |
| 10, 11 | Toe grille, gasket | **Open** (10, 11) |
| 12 | The coil | **Mostly:** a fixed detail, 0.7 × 0.6, inside the depth. Its place open (12). |
| 13 | Which door opens or snaps | **Partly:** "main doors open" opens both French doors. Snapped open (13). |
| 14 | Door angle, pivot | **Settled:** door angle 45 to 130 degrees; pivot measured closed |
| 15 | Inside | **Mostly:** one shelf per 300 mm (recipe); two crispers, three bins (spec). Sizes open (15). |
| 16 | How snapped hangs | **Partly:** the bottom hinge breaks (spec). Angles open (16). |
| 17 | The freezer box | **Mostly:** half the width, a sixth of the height (spec). Depth open (17). |
| 18 to 22 | Texture, materials, tints, badge, crushed | **Partly:** tints have defaults (18 to 22) |
| 23 | Ice dispenser | **Partly:** a dark recess at chest height on two variants. Number and place open (23). |

### Old failures

| Old # | Failure | Now |
|---|---|---|
| 1 | Handle length doesn't fit the doors | **Fixed:** now 0.1 to 0.25 of the height |
| 2 | Edge round has no stated edges | **Partly:** a door's edge at most half its thickness. The round above the door's thickness still breaks (failure 1). |
| 3 | The seam between stacked doors doesn't read | **Fixed**, with the door's round printed dark (guess 25) |
| 4 | The block gives what the prose takes back | **Fixed:** the ice dispenser is on two variants; the early's picks are in its block |
| 5 | The early keeps a freezer door size | **Fixed:** `without` lists it |
| 6 | "Door open" says neither which nor how far | **Fixed:** door angle, and "main doors" on the French door |
| 7 | The inside is empty | **Mostly fixed** |
| 8 | The coil is only a pick | **Fixed:** a fixed detail with a size |
| 9 | Snapped fails the layout check | **Fixed:** compared with the open state, 0 new texels |

### New with the revision, and the agreed answers

| Change | How it landed |
|---|---|
| Row lines drag with the new ranges | Each freezer door line drags through its variant's own share and range. See "The row lines" above. |
| Rounds at step 0 follow the recipe | 15 mm: 4 steps, a quarter of 16. The early's 100 mm: 3, a quarter of 12. 5 mm: one bevel (failure 2). |
| A moved piece prints over its part; the hinge covers on `body` | Printed at step −1, the hinge covers leave the marker `hinge covers`, printed over `body`. The recessed grip and the ice dispenser leave markers on their doors. |
| Counts going up and down by part | No round parts. Rounds go to a quarter of the top count going up: 6 on a large fridge, 4 on the early one. |
| Small objects take 10 to 16 sides | Not a small object |
| "In the texture" at every step | 0 new texels on every step. A coarser round now stays inside the built round's spot. |
| Named parts for picks and switches | Handles by their pick, the ice dispenser by its switch's words, `hinge covers` kept by name |
| Door angle in degrees | Read as degrees, measured back from the moved door |
| Ice dispenser is a switch | Off unless asked; turned on in `shots.mjs` |
| `without` drops sizes | Freezer door and ice dispenser sizes deleted where listed; `resolve` keeps them |

## What the spec could add

Suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Keep the edge round at or under the door thickness, or say how the opening meets a bigger round | The spec, or the panel box recipe |
| 2 | Say whether a near-sharp fridge (round under 10 mm) may fall under 500 | The spec, or shared lists, size classes |
| 3 | Let rule 5 go down in two steps, 4 to 2 to 1, not straight to one bevel | Shared lists, triangle steps |
| 4 | Say the depth for picks that change it: recessed grip, coil under the body | The spec |
| 5 | Say a line between columns is an outline point too | Map part 6 |
| 6 | Give "chest height" a number and say where across the door the dispenser sits | The spec |
| 7 | Say whether a door's round counts as its edge for the dark print | The panel box recipe, step 4 |
| 8 | Give bin depth, crisper height, freezer box depth, hinge cover size, gasket width and the gap behind a door | The spec, or shared details |
| 9 | Say which French door snaps and how it hangs | The spec |
| 10 | Give the layout line a fixed pattern, so a script doesn't read English | The template |

## Tool suggestions

1. A switch starts off, so no tool build turns on the ice dispenser. `shots.mjs` does it.
2. "Range ends broken" doesn't count a triangle fail at an end (edge round 5, 268 triangles).
3. Range ends build only the closed state, so the door angle's ends never open a door.
4. `resolve` keeps a variant's `without` sizes; the build deletes them.
5. The summary line's "in range" and "under" count the first variant only.

Fixed in this round: `rangeOf` read only the object's size, so the bottom freezer's door line showed [499.5, 666] mm (its own is [610.5, 777]) and the side by side's [483.6, 644.8] of the height (its own is [346.2, 419.1] of the width). It now takes the variant's.

## Quick check on draft 0.6 (2026-12-06)

Rebuilt: the edge round as a share, the doors' dark print, the inside and trim sizes, the dispenser, the French door snap, the coil, the depth for two picks, the rounds' ladder (rule 5 in stages) and the tints. The spec and template are not yet committed; repo at `0e3e90c`.

| Change | Landed? |
|---|---|
| Edge round 0.25 of the door thickness [0.1, 1.0]; the early one 1.0 [0.6, 1.0] of a 100 mm door [80, 100] | Yes: 15 and 100 mm measured. Corners 0 of 2,048 (were 1,024): the round can no longer pass the door. Ends: 6 mm builds 268 triangles, marked under, allowed; 60 mm fine. |
| Dark print only as wide as the gap | Yes on the front: a door's round keeps its color but for its outer 4 mm (`near-whole.png`). Its flat sides stay dark (new 4). |
| 10 mm gap behind a door, gasket 25, hinge covers 60 × 15 inside the height | Yes |
| Bins 80 deep, crispers 190 tall, freezer box two thirds of the inside's depth | Yes |
| Dispenser's middle 0.66 of the height, centered across its door | Yes: 0.660 on the side by side and French door, centered |
| French door: the left main door snaps, from its outer top hinge | Yes (`hero-french-door-snapped.png`) |
| Coil 15 mm off the back, centered, from 0.18 of the height up | Yes: 15.0 mm, 0.180 |
| Depth for the default picks; a recessed grip or coil under the body builds shallower | Yes: 747 and 782 expected, so every pick passes its sizes |
| Rule 5 a stage at a time | Yes: 4 pieces, 2, one bevel, door edges hard; up to at least 2, then 4 (new 1 to 3) |
| Tints | Read from the spec, a variant's own, the colors chosen and the picks. Checked: avocado body, almond liner, black handles. |

`refrigerator: 10 models, range ends broken 0 of 22, triangles pass 10, 10 damaged, 24 pick builds (triangles pass 24), ranges broken 0 of 2048, named parts pass 44 of 44, outline points pass 10 of 10, 5 points, 5 dragged, triangle steps pass 10 of 10, 216 to 916 in 7 steps (2 in range, 3 under), errors 0`

Ladder, top freezer closed: 216 *under*, 248 *under*, 416 *under*, 896, **916**, 916, 916. French door: 304, 352, 584, 1,240, **1,280**, no change going up. Early: 194, 218, 242 (under 300), 378, **398**, 398, 566.

From "What the spec could add": 1, 2, 3, 4, 6, 7, 8 and 9 landed, and the coil's place. 5 and 10 weren't in this revision (guesses 24 and 1 stay).

New:
1. **4 to 2 pieces is still a big jump:** 896 to 416, under 500, on the top freezer, bottom freezer and side by side
2. **A large fridge can't go up.** It is built at 4 pieces, a quarter of 16 (recipe), the rule's top stage, and has no round parts. Both up steps change nothing, so 916 is its most against a 3,000 top. Suggestion: let going up pass four, or accept it.
3. **3 pieces isn't a stage.** The early's rounds are built in 3, a quarter of 12; they step 3, 2, 1, and up to 4.
4. **The doors' flat sides are still dark** (recipe step 4: each door's own edges darkened). From the hero angle they show as a dark stripe down each door's outer side and along the top door's top (`hero-top-freezer-closed.png`). The spec's new line names only the round. Suggestion: say whether a door's outer sides keep its color.

Guesses: 3, 6 (the size), 12, 13, 17 and 25 settled. Narrowed: 11 (flush with the door's edge remains), 15 (built only behind the main doors, and the bins' 90 mm height, remain), 16 ("a little open" as 25 degrees), 23 (printed, not cut, remains). Step guesses kept: the early's soft top keeps 2 pieces; the cabinet's rounds never go hard.
