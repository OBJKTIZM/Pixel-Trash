# Probe: Office chair, first round

- **Spec:** `library/docs/specs/office-chair.md`, status "draft 0.4, 2026-12-07", format 7 (the first round was on draft 0.2; see the quick checks on drafts 0.3 and 0.4 at the end).
- **Spec commit:** none yet, the spec is new and not committed. Repo at `253aa54`. The shared lists and the map's part 5 changes it relies on (twin-wheel caster, foam and vinyl, a recipe borrowing another's steps for whole named pieces) are also in the working tree, not committed. The probe built from them as they stand. The probe tools were committed (cdddf5f).
- **Why:** the first probe of a new spec. It is a tube frame whose two cushions borrow the panel box's steps 1 and 2 as whole pieces (map part 5). It is also the first build of the shared twin-wheel caster and of foam and vinyl.
- **Built:** 3 variants (task chair, high-back executive, mesh back) × lowered, raised and tilted back (9 models); 24 pick builds; "bent" and "snapped" on all 3. Each whole model at every step of its ladder. In `extra-shots.mjs`: side views of every variant and state, a low close view, a view from above, the range corners counted by kind (the executive's own ranges included), and every variant × arms × base combination counted. Probed 2026-12-07.
- **Evidence:** `results.json`, `extra.json`, `shots/`. To redo: `node field-guide/probes/tools/run.mjs office-chair`, then `node field-guide/probes/office-chair/extra-shots.mjs`.
- **Pages read** beyond the spec, shared lists, builder notes and map (parts 3, 5 and 6): the [tube frame](../../../library/docs/recipes/tube-frame.md) recipe (the spec's recipe line), the [panel box](../../../library/docs/recipes/panel-box.md) recipe (steps 1 and 2, borrowed by the cushions), and the [template](../../../library/docs/specs/template.md). The spun profile page was searched only for its wheel and tire lines; nothing from it was used.

## Result

The chair reads as an office chair at 2 m and at 10 m, and every size measures within 1 mm on every model. What breaks is in the ranges and the budget: the back can't hold the seat's round at its thin end, the lift can outrun a short column, and loop arms with a metal base pass 1,500 triangles.

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500) | pass | Task chair 1,374, executive 1,454, mesh back 1,366. Bent 1,374 to 1,462, snapped 1,160 to 1,224. But loop arms with a metal base, a combination the runner doesn't build, are 1,508 to 1,524 (finding 3) |
| Texture (medium: 1024, one set) | pass | One 1024 texture. A second, see-through material only for the mesh back's mesh, as the shared lists allow |
| Sizes within 1 mm | pass | All 16 sizes on every model and pick build, lift and tilt in their own states. The column passes at its corners, as the builder notes measure a round part |
| Pivot at base center, front +Z | pass by map part 3; the tool says "off center" | The pivot is the middle of the wheels, what touches the ground (map part 3, a chair that overhangs its feet). The tool centres on the whole outline: off by 2.7 mm on the task chair, up to 125 mm on the tilted executive (tool suggestion 1) |
| Readable at 2 m | pass | 609 px tall. The five-star base, the column and cover, the seat, back and arms read. The casters read only as small dark lumps under the tips |
| At 10 m | pass | 121 px: the outline of an office chair, the back and seat as one gray shape over a dark star |
| Damage keeps the texture layout | pass | All 6 damaged models use no new texel. Snapped's stub end is on the broken-edge spot |
| Picks | pass, 24 of 24 | All three arms, both upholsteries, all three bases, each in three states |
| Named parts | pass, 39 of 39 | `base`, `caster 1` to `caster 5`, `column`, `column cover`, `mechanism`, `lift lever`, `tilt knob`, `seat`, `seat shell`, `spine`, `back`, `back shell`, `arm 1`, `arm 2`, and `lumbar pad` on the mesh back |
| Outline points | pass, 9 of 9 | 26 points on the task chair, 28 on the executive, 30 on the mesh back, all draggable |
| Triangle steps | pass, 9 of 9 | No step goes the wrong way, loses a part or size, or uses a new texel |
| Range ends | fail, 6 of 34 | Lift against column, and the back's round (finding 1, 2) |
| Range corners | fail, 65,024 of 131,072 | The same two, and the t-arm pad against the back (finding 1, 2, 4) |

Shots: `hero-*` and `top-*` for every variant and state; `hero-*-<pick>` for the picks; `hero-task-chair-bent.png`, `hero-task-chair-snapped.png`; `side-*` for every variant and state, and the executive bent and snapped; `near.png`, `near-low.png`, `from-above.png`, `far-10m.png`, `sheet.png`, `sheet-damaged.png`, `ends.png`, `texture.png`.

## What the numbers mean

**How the chair stacks up.** The caster's hood top is 1.2 diameters up (60 mm), and the legs' tips sit on it. The hub's top is the hub height above that (160). The column runs from there to the mechanism, which is 60 tall. Then come the 12 mm seat shell and the cushion. The column is whatever the seat height leaves: 124 mm on the task chair, 112 on the executive. Raised, the column's bare tube shows above its cover by the lift (`side-task-chair-raised.png`). Tilted, everything above the column turns back 15° about the column's top (`side-high-back-executive-tilted-back.png`).

**The cushions.** Each is the panel box's box with its top edges and upright corners rounded by the cushion round in 3 pieces (a quarter of the class's 12; the round is over the 10 mm chamfer size). The bottom edges are sharp where it sits on its shell. On top of that come the spec's own shapes:
- **Seat:** a crown a fifth of the thickness, and a front that rolls down over the front sixth of the depth.
- **Back:** a crown, sides curving forward by a tenth of the width, and three rolls on the executive.

The back's "top" is the face toward the person, as the spec says.

**The back and spine.** The spine runs back under the seat, turns up 5 mm behind the seat's back edge ("just"), and runs up behind the back at its lean. The back's shell rests on it. The back's foot and length are found by building it and correcting until its lowest point is the back gap above the seat's edge and its top is the back height above the seat. The crown, the curve and the lean all move those ends.

**Where the triangles go** (task chair, 1,374):

| Part | Triangles |
|---|---|
| Casters (wheels 360, hoods and stems 140) | 500 |
| Seat cushion and shell | 208 |
| Back cushion and shell | 214 |
| Legs and hub | 178 |
| Arms (bars 88, pads 24) | 112 |
| Column and cover | 72 |
| Spine | 44 |
| Mechanism, lever and knob | 46 |

The spec's open question, whether the budget holds five twin-wheel casters at the wheel's full sides: at 12 sides it does, with about 130 to spare on the task chair. But the casters are over a third of the chair, and going to 16 sides adds 160, which never fits.

**The ladder,** task chair (executive / mesh back):

| Step | What | Triangles |
|---|---|---|
| −4 | the cushions' rounds to one flat bevel (rule 5) | 1,034 (1,082 / 1,058) |
| −3 | the cushions' rounds to two pieces (rule 5) | 1,146 (1,194 / 1,114) |
| −2 | each bend of the spine and arms to one piece (rule 2) | 1,290 (1,338 / 1,186) |
| −1 | the tilt knob and lift lever into the texture, printed over the mechanism (rule 1) | 1,338 (1,418 / 1,330) |
| **0** | as built: main round parts 12 sides, rounds in 3 pieces | **1,374** (1,454 / 1,366) |
| +1 | wheels, hub, column and cover to 16 sides (rule 6) | 1,534 *over*, skipped (1,614 / 1,526, skipped) |
| +2 | the cushions' rounds to four pieces (rule 5) | 1,550 *over*, skipped (1,630, skipped / **1,454**) |
| +3 | a ring each side of each crown's and bend's middle (rule 2) | 1,634 *over*, skipped (1,746 / 1,750, skipped) |
| +4 | the tilt knob to 12 sides (rule 3) | 1,386 (1,466 / 1,466) |

Rule 5 stops at one bevel: the cushion round is a size the mesh carries, so a hard edge would lose it. Rule 6 can't go down: the wheels are a must-have, so they are main round parts and already at the class's lowest count.

## Range ends

Each ranged size at both ends, one at a time, the rest as the task chair. 28 of 34 ends pass. Every end is 1,334 to 1,374 triangles.

| Size | End | Problem |
|---|---|---|
| hub height | 115 | the lift (114) is longer than the column (109) |
| seat height | 380 | the lift (114) is longer than the column (85) |
| lift | 127 | longer than the column (124) |
| seat thickness | 100 | the lift (114) is longer than the column (99) |
| seat thickness | 50 | the back cushion's side (24) is shorter than the round (25) |
| back thickness | 52.5 | the back cushion's side (30) is shorter than the round (37.5) |

## Guesses

The code marks each (`// guess 9`); step guesses are marked `// step guess:`.

| # | What the spec didn't say | The guess |
|---|---|---|
| 1 | What "base diameter" measures on five legs | The circle through the legs' outer ends |
| 2 | The hub's size, and where the legs meet it | 2.4 leg widths across, 1.3 deep; the legs' tops level with its top |
| 3 | Where the seat thickness is measured, given the crown | At the middle, through the crown, so the edges are a fifth thinner |
| 3a | How far the seat's front rolls down | One round, a sixth of the depth across and the cushion's whole side down, ending on the shell's top front edge |
| 4 | A round taller than its cushion's side | Stops at the side (only at range corners) |
| 5 | "The seat's top at its back edge", and the back's "foot" | The edge's height, without the crown; the foot is the back's lowest point |
| 6 | "Rounder on top" on the metal bases | The channel's top corners cut off |
| 7 | The leg's shape from hub to tip | Straight down from inside the hub to 1.2 tip widths short of its end, then level to the end |
| 8 | Where the caster's socket is | Half a tip's width in from the end |
| 9 | The twin caster's wheels and hood | Each wheel a quarter of its diameter wide, the two touching, so their inner faces are hidden and left out; the hood a half round over both, open below; a 10 mm stem |
| 10 | Whose "right" for the lift lever, and the paddle's size and place | +X, right as you face the front (a sitter would say left); a flat bar as wide as the tube, level, at the mechanism's middle height, an eighth of the depth forward of the middle |
| 11 | Where the tilt knob points | Hanging under the mechanism's front, its axis upright, its front flush with the mechanism's |
| 12 | The arm pads' thickness | 25 mm |
| 12a | Where a t-arm's post is bolted | 60 mm in from the shell's side, at the seat's middle front to back |
| 12b | Where a loop arm starts | 60 mm in from the side, at the middle of the seat's front third |
| 12c | A loop arm's pad | The t-arm pad's width, along the whole level run |
| 13 | The back rolls | Three; the seams between them at 0.4 of the crown |
| 14 | Sides on the 65 mm knob | 8, between a thin rod's 6 and a main round part's 12 |
| 15 | The lumbar pad's size | 80 mm tall, 12 thick, just behind the mesh |
| 16 | The back's crown | A fifth of the back thickness, measured through it at the middle, like the seat's |
| 16a | The shape of "sides curving forward" | A curve across, rising with x squared |
| 17 | The texture layout | Seat and back tops in the top half; sides, shells, base, metal and small parts below |
| 17a | Keeping corner pieces on the same texels | A round corner's points take their square corner's texture spot |
| 18 | Tint shades | Placeholders |
| 19 | The mesh back's frame | Back width and height are the loop's outside; its corners bend round twice the tube; the mesh's edges sit inside the tubes |
| 20 | The spine's bend | Round twice its own thickness |
| 21 | Where bent and snapped act | Bent kinks the spine 5 mm above the seat's back edge, 30° (shared lists); snapped leaves 30 mm of bar and drops the back |
| 22 | Whether the mechanism tilts | The mechanism, lever and knob tilt with the seat; otherwise the seat's back would sink into the box |
| 23 | What the upholstery and base picks change | One material; only the print and shine |

Step guesses: the knob and lever are small parts for rule 1. The hub, column and cover count as main round parts, with the wheels. Caps are laid flat in the texture and shrink when sides are added, so no step uses a new texel.

## What failed

1. **The back can't hold the seat's round.** `cushion round` is a share of the seat thickness, but the back is thinner (0.7 to 1 of it) and its cushion sits on a 12 mm shell. At the back's thin end, or a thin seat, the back cushion's side is shorter than the round: 30 mm against 37.5. 32,768 corners break on this alone. The probe stops the round at the side (guess 4), so nothing shows, but the back's corners go fully round.
2. **The lift can outrun the column.** The column is what the seat height leaves, so a low seat, a thick seat or a tall hub shortens it. At seat height 380 the column and its cover are 85 mm long, against a 114 mm lift. Raised, the tube would have to come right out of its cover. 40,960 corners. This is a probe-made check: a gas lift's stroke can't be longer than the tube it slides in.
3. **Loop arms with a metal base pass 1,500.** The metal picks' rounder legs cost 70 triangles, and loop arms 64 more than t-arms. Executive with loop arms and either metal base: 1,524. Task chair with loop arms and metal: 1,508. Mesh back: exactly 1,500. The runner builds each option on one variant only, so its own pick check passes (tool suggestion 2).
4. **The t-arm pad meets the back's sides** at 3,072 corners: short seats, wide backs, low arms. The back's sides curve forward by a tenth of its width, and the pad sits at the seat's middle (guess 12a).
5. **On the executive's own ranges, the back is wider than the loop arms.** At a back width of 1.05, a loop arm meets the back's front, not its side. 65,536 of its corners. The runner tries only the object's ranges.

Smaller points:
- **Bent with loop arms:** the back hangs back 30° but the arms stay level, so it pulls away from the arms it is bolted to (`side-high-back-executive-bent.png`). Snapped leaves the loop arms' ends in the air.
- **Bent reads weakly from the hero angle:** from the front, the bent back looks reclined, not broken. The shared lists ask that damage read from the hero angle.
- **The back's curve shows as a V** along its top edge: with one middle line, the forward curve is two straight runs (`from-above.png`). Step +3 smooths it but is over the top.
- **Flat bars at the tube's low end** (25 mm) are 5 mm thick, under the 6 mm thin-part limit at 2 m. Taken as written, the spine, arms and lever would be printed, not modeled.
- **The casters are small at 2 m:** 50 mm wheels under 50 mm legs read as dark lumps, not wheels (`near-low.png`).

Not tested: torn, cracked and burned; foam (it shows only in torn); looks; normal maps.

## The borrowed cushions

The spec asked whether the panel box's steps 1 and 2 are enough to build the cushions from.

- **Enough:** the box, its rounded top edges and upright corners with the sharp bottom edges, the piece count (a quarter of the class's sides, or one bevel under 10 mm), and how a round steps down (four, two, one bevel). Naming was easy too: each cushion takes its layout line's name (`seat`, `back`), as a recipe's own pieces do, and each shell its fixed detail's.
- **Not enough on their own:**
  - **A crown** needs points inside the top face. The panel box's top is flat, so nothing says how many.
  - **A front rolled down** is a second, bigger round on one edge only. The panel box has one round for every edge, an Open point on its own page.
  - **Sides curving forward** and **back rolls** need points across the slab too. With one middle line the curve shows as a V.
  - **The round's share** is the seat's, so it can't fit the thinner back (finding 1).
  - **The texture layout** (panel box step 6) isn't borrowed, so the cushions' spots are a probe guess.
  - **Steps:** the panel box's own triangle steps say nothing about crowns; the probe used rule 2.

So the borrow gave the slab, and the layout lines gave its shape. A builder still had to invent the grid that holds the crown, the roll and the curve. That is the work of the open padded slab recipe (map part 5).

## What the spec could add

| # | What | Goes to |
|---|---|---|
| 1 | A round that fits the back: a share of each cushion's own thickness, or the back's own round | Spec (sizes) |
| 2 | Keep the lift shorter than the column at every corner: a share of the column, or the column running down into the hub | Spec (sizes, column line) |
| 3 | Where a t-arm sits front to back, and that its pad clears the back | Spec (arms line) |
| 4 | The executive's back width at most the seat's, or the loop arms' spread following the back | Spec (variant) |
| 5 | Where the seat thickness is measured (edge or crown), how far the front rolls down, and what the back's foot is | Spec (size comments) |
| 6 | A triangle exception, or plain legs on the metal picks, for loop arms with a metal base | Spec (exceptions or picks) |
| 7 | Whether the mechanism tilts with the seat | Spec (tilting line) |
| 8 | The hub's size, and what base diameter measures on an odd number of legs | Spec (size comment) |
| 9 | Bent and snapped on a back held by loop arms; a bend that reads from the front | Spec (Goes together) |
| 10 | The twin wheel's width and its hood's shape | Shared lists (Caster row) |
| 11 | Whose left and right: as you face the front, or as the object's user does | Map part 3 or the template |
| 12 | Flat bars under the thin-part limit at the tube's low end | Tube frame recipe |
| 13 | A crown, a single-edge roll and a curve on a borrowed slab: how many inner points each needs | Map part 5, the padded slab recipe (open) |
| 14 | The spec has three variants; the spec manager's note says four | Spec manager |

## Tool suggestions

The probe tools were committed (cdddf5f).

1. **The pivot check should follow map part 3:** an object that overhangs its feet takes its pivot from the middle of what touches the ground. The tool centres on the whole outline, so every chair end reads "the pivot is off center".
2. **Build each pick option on every variant,** or at least count every combination. The executive with a metal base passes 1,500, and the runner never builds it.
3. **Try each variant's own ranges at the corners.** The executive's back ranges are its own, and the runner only tries the object's.
4. **`fits(spec, sizes)` gets no variant or picks,** so a clash that depends on the arms pick can't be told apart. This probe checks the default t-arms only.

## Quick check on draft 0.3 (2026-12-07)

Checked the spec manager's fixes on `library/docs/specs/office-chair.md`, status "draft 0.3, 2026-12-07", spec not committed yet. The shared lists, builder notes, map and template it relies on are in the working tree too, not committed. Repo at `499a09b`. The probe tools are as in the working tree (fixed picks, holes measured at their flats, slides), not committed. Only what the draft changed was rebuilt: the cushions, the base and hub, the column, the lever, the arms, the flat bars and the two damages. `extra-shots.mjs` adds side views from the lever's side, close shots of a caster alone, the executive's loop-arm tab, and the executive bent and snapped from the hero angle.

    office-chair: 9 models, range ends broken 0 of 36, triangles pass 9, 6 damaged, 24 pick builds (triangles pass 24), ranges broken 0 of 262144, named parts pass 39 of 39, outline points pass 9 of 9, 26 points, 26 dragged, triangle steps pass 9 of 9, 1000 to 1496 in 9 steps (7 in range), slides pass 33 of 33, errors 0

| Fix | Holds? | What was measured or seen |
|---|---|---|
| Plain slab cushions (no crown, waterfall front, curved back or rolls) | holds | Each cushion is now the panel box's box with its top edges and upright corners rounded, and nothing else. Seat and back read as plain padded slabs at 2 m (`hero-task-chair-lowered.png`). Each cushion with its shell is now 186 triangles, against 208 and 214. The task chair drops from 1,374 to 1,324, the mesh back from 1,366 to 1,344, and the executive from 1,454 to 1,420, even with the new tabs. All sizes measure within 1 mm, the seat and back rounds included |
| The ladder | holds | Step +3 lost its crown rings and only adds bend rings now. With the triangles the slabs freed, the task chair's +1 (16 sides on the wheels, hub, column and cover) now fits at 1,484. The first round said it never would |
| Separate seat and back rounds | holds | The back round is a share of the back's own thickness, and it fits at every range end and corner. The tightest case is a 50 mm seat with the back at 0.7 of it: the back cushion's side is 23 mm and its round 17.5. Old problem: 32,768 corners; now 0 |
| The column runs down through the hub; raised, it keeps 30 mm inside | holds | The column now runs from the hub's bottom to the mechanism. Raised, it slides up by the lift. `group.userData.slides` is `{ name: "gas lift", stroke: lift, tube: the column's length as built, keep: 30 }`. Slides pass 33 of 33 models and all 36 range ends. The probe's own check at the range corners: 0 of 262,144 broken. As built there is room to spare: 80 mm on the task chair, 61 on the executive. The tightest corner is seat height 380, seat thickness 100, lift 127: 160 mm of column against 157, only 3 mm spare. The hub height no longer matters here |
| One channel on every base pick: loop arms with a metal base | holds | Counted again: every variant, every arms option it offers, every base, in all three states. That is 63 builds (the executive is fixed to loop arms). The base picks no longer change the triangles. Loop arms: task chair 1,436, executive 1,420, mesh back 1,472. The highest anywhere is 1,472, so 28 to spare (it was 1,524 in the first round) |
| The twin caster as the shared lists give it (width, hood) | holds | Each wheel is 12.5 mm wide, the two touching. The hood is half a round over both, open below, its top 60 mm up (1.2 diameters). Close up it reads as a twin caster (`caster-close.png`, `caster-side.png`, `caster-front.png`). Seen from the front the two wheels read as one wide wheel, as touching wheels do. At 2 m the casters are still small dark lumps, as the spec now says |
| The lift lever on −X (the sitter's right) | holds | The paddle sticks out under the seat's −X edge, a flat bar 35 wide and 8 thick, at the mechanism's middle height (`lever-task-chair-raised.png`, `lever-*`) |
| The mechanism tilts with the seat | holds | It already did (old guess 22, now settled). Behind the column, the box's underside dips about 9 mm into the cover's top edge. That overlap is hidden inside the box (`side-mesh-back-tilted-back.png`) |
| Other first-round findings the draft settles | holds | Flat bars are now 8 thick, over the 6 mm thin-part limit. The executive's back can't be wider than the seat: the old "loop arm meets the back's front" problem (65,536 corners) is gone. The t-arm pad clears the back: 3,072 corners broken before, now 0 |
| Loop arm tab | holds | Each level run ends 5 mm behind the back's front, then a tab runs in to the back shell's side (`loop-arm-tab.png`). It costs 96 triangles on the executive |
| Bent and snapped, as Goes together now says | holds | Without loop arms, bent turns the back 30° toward +X and back. From the front it reads as broken, not reclined (`hero-task-chair-bent.png`). With loop arms, the +X arm kinks down at its front upright and its tab comes off. The pad hangs about 6 mm above the seat's back corner (worked out by hand). From the front this reads only as a drooping arm (`hero-high-back-executive-bent.png`). Snapped with loop arms loses the tabs with the back, and the arms' back ends stand free (`hero-high-back-executive-snapped.png`) |

### Guesses

**Settled by the draft:**
- 1: what the base diameter measures
- 2: the hub's size, and where the legs meet it
- 3 and 3a: the crown and the rolled front (both gone)
- 4: a round taller than its cushion's side. This can no longer happen.
- 5: the seat's top at its back edge, and the back's lowest point
- 6: the metal legs' shape (gone: one channel)
- 7: the leg's shape
- 8: the socket
- 10: the lever
- 12, 12a, 12c: the pads, and where a t-arm sits
- 13: the back rolls (gone)
- 15: the lumbar pad
- 16 and 16a: the back's crown and curve (gone)
- 19: the mesh back's frame
- 22: the mechanism tilting

**Narrowed, partly still guesses:**
- 9: only the hood's 2 mm clearance each side and the 10 mm stem remain
- 11: only the knob's front sitting flush with the mechanism's remains
- 17: the seat top and back front take the top half of the sheet; the rest of the layout is still a guess
- 21: the bend's direction is settled; how it splits between sideways and back, and the snapped stub's 30 mm, are not
- 23: the base picks change only the surface; the upholstery as one material is still a guess

**Still open:** 12b, 14, 17a, 18, 20.

**New:**

| # | What the spec doesn't say | The guess |
|---|---|---|
| 24 | The loop arm's tab | The same bar, carried on from the level run's end, in and back to the middle of the back shell's side (on the mesh back, the frame's side), ending at that side |
| 25 | Where a bent loop arm kinks | Halfway up its front upright, 30° (the shared bend), its back end swinging down and back |
| 26 | How the leg's last 1.2 tip widths are counted | From where the bend ends, so the level run is straight for the whole length |

### What still fails

- **Nothing.** Every check passes, the range ends and corners included. The pivot's "off center" (first-round tool suggestion 1) is gone: the tools now take a build's `group.userData.pivot = "ground"` and centre it on what touches the ground, as map part 3 says, and this build sets it. The summary line above is from the rerun after that change.

### What the spec could add

| # | What | Goes to |
|---|---|---|
| 1 | The loop arm's tab: how far it runs in and back, and where it bolts (guess 24) | Spec (arms line) |
| 2 | Where on the upright a bent loop arm kinks, and how far (guess 25); how a bent spine splits between +X and back (guess 21) | Spec (Goes together) |
| 3 | Where in the seat's front third a loop arm starts (guess 12b) | Spec (arms line) |
| 4 | The column passes the lift + 30 mm by only 3 mm at the tightest corner (seat height 380, seat thickness 100, lift 127). A taller mechanism or caster would break it | Spec (Open), to watch |
| 5 | The twin caster's stem size and the hood's clearance past the wheels (guess 9) | Shared lists (Caster row) or tube frame defaults |
| 6 | A torn tab's end (snapped with loop arms) taking the broken-edge spot, as the spine's stub does | Spec (Goes together) |

## Quick check on draft 0.4 (2026-12-07)

Checked the spec manager's fixes on `library/docs/specs/office-chair.md`, status "draft 0.4, 2026-12-07", spec not committed yet. The shared lists, builder notes and tube frame recipe it relies on are in the working tree too, not committed. Repo at `1c97930`, the probe tools as committed (1c97930). Only what the draft changed was rebuilt: the loop arm's tab, the bent arm, the bent spine's direction, the broken ends and the twin caster. The build still sets `group.userData.pivot = "ground"` and `slides`. `extra-shots.mjs` adds close shots of the executive's tab, with the pad left out and magnified four times (`loop-arm-tab-close-x4.png`, `loop-arm-tab-above-x4.png`). It also measures the fixes into `extra.json` ("fixes").

    office-chair: 9 models, range ends broken 0 of 36, triangles pass 9, 6 damaged, 24 pick builds (triangles pass 24), ranges broken 0 of 262144, named parts pass 39 of 39, outline points pass 9 of 9, 26 points, 26 dragged, triangle steps pass 9 of 9, 1000 to 1496 in 9 steps (7 in range), slides pass 33 of 33, errors 0

| Fix | Holds? | What was measured or seen |
|---|---|---|
| The loop arm's tab: in until it meets the back shell's side, then back 40 mm flat along the middle of that side, bolted there | partly | The path is now set, and the tab reads as a bracket on the back's side (`loop-arm-tab-close-x4.png`). Its inner face lies on the side's plane: 260.5 mm out on the executive, 222.7 on the task chair and mesh back. But it can't do what the words say. The shell's own side is only 12 mm across, narrower than the 35 mm tab, so the probe reads it as the back's whole side (guess 28). The back round takes the front half of that side: on the executive (90 mm thick, round 45) the 40 mm run starts about 17 mm clear of the rounded edge and only lies flat over its last 4 mm. It ends about 29 mm in front of the shell. On the task chair with loop arms it lies flat for its last 10 mm and ends about 12 mm in front of the shell. On the mesh back it runs 9 mm past the frame's back. On the executive the back is as wide as the seat, so the step in is only 5 mm, shorter than the bar is thick. It is built as a 45° joggle; elsewhere the step is straight in |
| Where a bent loop arm kinks | holds | Halfway up the +X front upright, 30°, outward. The arm's back end swings out 87 mm past the seat's side (arm out to 347.8 mm, seat 260.5). The pad's inner edge is at 311.9 mm, outside the seat, and its underside is 139 mm over the seat's top. The tab goes with the arm; the back stays. From the hero angle it reads as a broken arm sticking out, no longer a drooping one (`hero-high-back-executive-bent.png`) |
| How a bent spine splits between sideways and back | holds | Toward halfway between +X and the back (−Z). The back's top edge moves 202 mm toward +X and 181 back, 42° from +X; the lean takes the last 3°. It hangs askew and reads as broken from the front (`hero-task-chair-bent.png`) |
| Where a loop arm starts: a sixth of the seat depth back from its front | holds | Already built there (old guess 12b, now settled). No change |
| The twin caster's stem and hood clearance | partly | The stem is now 11 mm across. The hood is 2 mm clear of the wheels at each side, and its flats are 2 mm clear of the wheels' corners above (`caster-side.png`, `caster-close.png`). But that puts the hood's top, where the leg's tip sits, at 54.2 mm, about 1.08 diameters, not the shared lists' "about 1.2". A thicker hood would meet both but costs about 80 triangles. The stem stands a trail ahead of the hood's top, where the hood slopes down, so about 5 mm of it shows between the hood and the leg. It isn't wholly hidden (the same was true on draft 0.3) |
| Broken ends on the broken-edge spot | holds | The snapped spine's 30 mm stub, both arms' ends where the tabs tore out (snapped with loop arms), and the bent arm's torn tab all end on the broken-edge spot. Damaged layout passes on all 6; no new texels |
| Triangles: every variant × arms × base under 1,500 | holds | 63 builds counted, and the base picks change nothing. Loop arms: task chair 1,420 (was 1,436), executive 1,420, mesh back 1,440 (was 1,472). Highest anywhere 1,440, so 60 to spare. Bent 1,332 / 1,436 / 1,352; snapped 1,138 / 1,202 / 1,138. The tab's sharp turns cost no more than draft 0.3's tab. Curved turns would add 64 triangles to the executive and can't fit its 5 mm step |
| The slides check and the lift margin | holds | Slides pass 33 of 33, range ends 36 of 36, corners 0 of 262,144 broken. With the caster's top lower, the column grows 5.8 mm. Spare past lift + 30 mm: task chair 85.8 (was 80), executive 66.8 (was 61), tightest corner (seat height 380, seat thickness 100, lift 127) 8.8 mm (was 3) |

### Guesses

**Settled by the draft:**
- 9: the stem (11 mm) and the hood's clearance (2 mm), though see guess 27
- 11: the knob's front flush with the mechanism's
- 12b: where a loop arm starts
- 17a: a corner point takes its square corner's texture spot (builder notes, Shared spots)
- 21: the bent spine's direction, and the 30 mm stub
- 24: the tab's path, replaced by guess 28 for what the words leave open
- 25: where and which way a bent loop arm kinks
- 26: the leg's level run counted from where its bend ends

**Still open:** 14, 17 (the rest of the layout), 18, 20, 23 (the upholstery as one material). On guess 20, the tube frame's Bend row now reads "or a flat bar's own thickness". It doesn't say whether that is once or twice the thickness; the probe keeps twice.

**New:**

| # | What the spec doesn't say | The guess |
|---|---|---|
| 27 | Where the hood's 2 mm is measured, and what that does to its top | The hood is one thin face, a half round in four pieces, its flats 2 mm clear of the wheels' corners; its top, a corner, is where the leg sits: 54.2 mm |
| 28 | Which "side" the tab meets, and how it steps in | The back's whole side, cushion and shell; the 40 mm run level, like the run before it; the tab a bracket with sharp turns, its step straight in, or a 45° joggle where the step is shorter than the bar is thick (the executive's 5 mm) |

### What still fails

- **Nothing in the checks.** Two words in the spec and shared lists don't fit together: the tab can't lie flat on "the back shell's side" (12 mm across, and the back round takes the front half of the back's side). And the caster can't be both 2 mm clear above and about 1.2 diameters tall with a thin hood.

### What the spec could add

| # | What | Goes to |
|---|---|---|
| 1 | The tab bolts to the back's side (cushion and shell), not the shell's 12 mm side. Its 40 mm run sits on the flat part behind the back round, which means the level run going back to there, not "just past the back's front". Or the tab runs on the shell's back face | Spec (arms line) |
| 2 | On the executive, whose back is as wide as the seat, the tab steps in only 5 mm: say it joggles, or keep the back a little narrower than the seat | Spec (arms line or variant) |
| 3 | The twin caster's height: a thin hood 2 mm clear tops out at about 1.08 diameters, not 1.2. Give the hood a thickness, or drop the height to about 1.1 | Shared lists (Caster row) |
| 4 | The stem stands a trail ahead of the hood's top, so about 5 mm shows: say whether that's fine, or where the stem sits | Shared lists (Caster row) |
| 5 | The column's spare length at the tightest corner is now 8.8 mm, not 3, since the caster's top is lower | Spec (Open), to update |
| 6 | Whether a flat bar bends round once or twice its own thickness | Tube frame recipe (Bend row) |
