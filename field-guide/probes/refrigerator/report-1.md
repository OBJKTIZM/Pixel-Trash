# Probe: Refrigerator

- **Spec:** `library/docs/specs/refrigerator.md`, status "draft 0.2, 2026-12-04"
- **Spec commit:** `55b9e32`, repo at `164d0af`. The spec, shared lists, map and template had no unsaved changes. The shared probe tools had unsaved changes; the probe ran on them as they were.
- **Built:** 5 variants × closed and door open (10 models), plus "snapped" and "crushed from the side" on all 5. Probed 2026-12-04.
- **Evidence:** `results.json` (every measurement), `shots/`. To redo: `node field-guide/probes/tools/run.mjs refrigerator`, then `node field-guide/probes/refrigerator/shots.mjs` for the extra shots. To look by hand: `http://localhost:4173/probes/tools/probe.html?object=refrigerator` with the Field Guide's server running.
- **Not read:** the panel box recipe page. The spec's recipe line points to it, but the probe rules name only the spec, the shared lists and map part 3. Some guesses below may already be answered there.

## Result

| Check | Result | Measured |
|---|---|---|
| Triangles (large: 500 to 3,000; the early single door is medium: 300 to 1,500) | pass | Whole: 388 to 670. Five of the ten whole models are under the large range's bottom, which is a guide. Damaged: 482 to 3,486, all under twice the top (6,000 large, 3,000 medium). `results.json` wrongly marks three crushed models as failing (see For the probe tools, 1). |
| Texture (large 2048, medium 1024, one set) | pass | 2048, and 1024 for the early single door |
| Sizes within 1 mm | pass, one size can't tell | Width, height, depth, door thickness, edge round, handle length, toe grille height and freezer door all come out exact. Depth passes only because of guess 2. The early single door has a "freezer door" size (442 mm) and no freezer door. |
| Pivot at base center, front +Z | pass closed; can't tell with the door open | Closed: base at y = 0, centered. An open door swings the outline off center; the probe kept the pivot under the cabinet (guess 14). |
| One material | pass, using the see-through exception | 2 on every model: one painted, and one see-through for the coil, toe grille and wire shelves. Glass shelves would make a third (not built). |
| Readable at 3 m | pass, except part of must-have 2 | 609 px tall. Box, split, handles, plain sides, badge and the early door's round top read. The dark seam reads down the sides, along the top and between side-by-side doors, but **between stacked doors it is only a pale groove**. |
| At 10 m | pass | 183 px: a white box with its split and handles |
| Damage keeps the texture layout | crushed: pass 5 of 5; snapped: can't tell | Crushed covers exactly the same texels as whole. Snapped is marked failing: it uses 1,974 texels the closed model doesn't, all on the inside it reveals. Against the open-door model it differs by 0. |
| Variants from sizes alone | pass, with two catches | No variant is known by name. But the build reads the layout line as an English sentence (guess 1), and gives the latch handle by a rule that is only in the prose (guess 8). |
| Range corners | **fail: 96 of 128 broken** | Handle length at its top (1,000 mm) never fits the freezer door. Edge round at its top (120 mm) is more than any door is thick (this one depends on guess 5). Only the top freezer layout is tested. |

Shots: `sheet-closed.png` and `sheet-open.png` (all variants), `sheet-damaged.png` (snapped), `near-whole.png` (3 m), `far-10m-whole.png`, `hero-*` and `top-*` for the top freezer, side by side, French door and early single door, `hero-top-freezer-snapped.png`, `hero-french-door-snapped.png`, `hero-top-freezer-crushed.png`, `side-top-freezer.png` (the seam from the side), `back-early-single-door.png` (the coil), `texture.png`. The tool's own `sheet.png`, `near.png` and `far-10m.png` overlap or crop the fridge.

## What the numbers mean

**The outline passes; the details are invented.** The spec gives the box well: every size it names comes out exact, and the five fronts are different and recognizable from the layout lines alone. Almost everything on or inside the box had to be made up: how far a handle sticks out, how wide a seam is, the gasket, the hinge covers, the coil, and the whole inside. Two builders would make two quite different fridges from the same spec.

**Why the seam between stacked doors doesn't read.** The hero angle looks down. Into a 10 mm gap between an upper and a lower door, the eye sees the white top edge of the lower door, not the dark gasket behind it. Vertical seams and the side seams read, about 3 px wide. To read everywhere, the seam has to be printed dark on the door edges.

**Triangles are comfortable.** A closed fridge is about 400 to 600, mostly the rounded doors. An open door adds about 100 to 150 for the inside. Crushing needs the flat faces split so they can bend, which takes it to 2,000 to 3,500.

## Guesses

Each guess is the smallest one that let the build go on. The code marks each one (`// guess 3`).

| # | What the spec didn't say | The guess |
|---|---|---|
| 1 | How a script reads a layout line | As English: "over" splits rows from the top, "beside" or "two ... side by side" splits a row, the words in brackets are the kind. "On the left" is the viewer's left. |
| 2 | What "depth, usually with handles" covers, and how far a handle stands out | From the back of the coil to the front of the handles. A handle stands out 45 mm. |
| 3 | How wide the seam is | 10 mm, between doors and between a door and the body |
| 4 | What the freezer door ratio measures, and how wide doors are | The freezer door's own height (width on the side by side); the other door takes the rest. Doors are as wide as the body. |
| 5 | Which edges the edge round rounds | The cabinet's two top corners seen from the front, the door corners that follow them, and each door's front edge as far as 80% of its thickness allows (48 mm on the early single door). Other door corners 15 mm at most. 2 segments per quarter round, 4 from 50 mm up. |
| 6 | Hinge covers: size, place, and whether the height includes them | 60 × 15 mm, at the fridge's top and bottom on each hinged side. The top door stops 15 mm short, so the cover stays within the height. |
| 7 | Hinge side where two doors share a row | Each hinges on its outer side; the drawer has none |
| 8 | Which picks a variant gets | Wire shelves, painted, coil on the back, hinged on the viewer's right, bar handle. A latch handle for the variant whose era ends by the 1950s. |
| 9 | Handle shape and place | A 25 × 20 mm bar on two posts, 45 mm in from the opening edge, near the other door's seam (55% up on a full-height door; level near the top on the drawer). Latch: a 35 mm lever on a block. |
| 10 | The toe grille: see-through or printed, and where | See-through, as the map says for grilles; set back level with the backs of the doors; upright slots |
| 11 | The gasket | A 25 mm strip flush with the door's edge, filling the gap |
| 12 | The coil: size, place, and whether depth includes it | A see-through panel, 70% of the width and 60% of the height, 15 mm behind the back, inside the depth. "Under the body" not built. |
| 13 | Which door opens or snaps | The main door; of two, the right one |
| 14 | How far "door open" is, and where the pivot goes then | 90 degrees. The pivot stays under the cabinet. |
| 15 | Everything inside | Modeled only behind the moved door: walls 45 mm, back 60 mm, 3 wire shelves, 2 crisper drawers 190 mm tall, 3 door bins 80 mm deep. The freezer compartment stays shut and unmodeled. |
| 16 | How "snapped" hangs | The bottom hinge breaks. The door hangs from the top one, swung 25 degrees, its free edge dropped until it nearly touches the floor (30 degrees at most). |
| 17 | The freezer box's size | 60% of the inside's width, 230 mm tall, 65% of its depth, its small door shut |
| 18 | The texture layout | Door fronts and door insides as flat front views; cabinet sides, back and front; liner; small strips; four see-through patches, with gaps between |
| 19 | Which materials draw together | Steel, hard plastic and rubber in one; see-through panels in a second that shares the texture |
| 20 | Tint colors | Placeholders: white body, gray handles and trim, white liner, black gasket. No era colors. |
| 21 | The maker's badge and energy sticker | 25 mm letters, 120 mm below the top of the main door (the left one of two). No sticker: "newer" has no date. |
| 22 | How far "crushed from the side" goes | The right side pushed in by a fifth of the width, deepest just above the middle |
| 23 | The ice dispenser: size, place, shape | Left off |

## What failed

1. **The handle length range doesn't fit the doors.** The top freezer's freezer door is 360 to 609 mm tall across the height range, and a handle may be 1,000 mm. The build shortens it to fit.
2. **Edge round has no stated edges.** The early single door's 100 mm round can't go round the front edge of a 60 mm door. As built, its top corners are soft from the front, its front edge is less so, and its back top edge is sharp (`back-early-single-door.png`).
3. **Must-have 2's seam doesn't read between stacked doors.** See "What the numbers mean".
4. **The block gives variants things the prose takes back.** All five variants get the ice dispenser switch, though the prose allows it only on the side by side and French door. The latch handle, and the early single door's wire shelves and back coil, are only in the prose.
5. **The early single door keeps a freezer door size.** A variant can't drop a size.
6. **"Door open" says neither which door nor how far.** Map part 3 already asks for the angle in the state's name.
7. **The inside is empty in the spec.** Shelves, drawers and bins are listed with no number, size or place, yet "door open" is a state of every variant.
8. **The coil is only a pick.** It isn't a part or fixed detail, so nothing says its size or whether the depth includes it.
9. **Snapped can't pass the layout check as measured**, because the whole closed model shows no inside.

Not tested: dented, bent, shot and melted; doors missing; glass shelves; stainless; full-length pull and recessed grip; left hinges; the coil under the body; the ice dispenser; era colors; looks; normal maps; range corners for the other four layouts.

## What the spec could add

Each says where it belongs, using the map's "How we keep it clean" table. These are suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Say that a handle is never longer than its door less a margin, or tie handle length to the door it is on | The spec |
| 2 | Say which edges the edge round rounds, and what happens when it is more than the door is thick | The spec; if it holds for the range too, the panel box recipe (map part 5) |
| 3 | Give the seam a width and say it is printed dark on the door edges, so it reads from above | The panel box recipe (map part 5), or the door gasket row in the shared details |
| 4 | Give a handle's stand-off, thickness, distance from the opening edge and height on the door, and the latch's shape | Shared details, Handle; places on this fridge in the spec |
| 5 | Fix the early single door's picks in its block (`handle: latch handle`, `shelves: wire`, `coil: on the back`) | The spec |
| 6 | Move the ice dispenser switch to the side by side and French door blocks, with its size and place | The spec |
| 7 | Let `without` take away a size too, so the early single door can drop `freezer door` | The template |
| 8 | Rename the state `main door open at 90 degrees` (and say which door on the French door) | The spec |
| 9 | Give the inside a wall thickness, a shelf count, crisper drawer height, door bin count and depth, and the freezer box a size | The spec |
| 10 | Make the coil a fixed detail with a size and place, and say whether depth includes it and the handles | The spec |
| 11 | Say that hinge covers sit within the height, and give their size | Shared details, Hinge cover |
| 12 | Say that doors sharing a row hinge on the outer sides, so the hinge side pick is for single doors | The spec |
| 13 | Say whether a toe grille falls under the see-through grille rule or is printed | Shared details, Toe grille |
| 14 | Give the layout line a fixed pattern (rows, columns, kinds), or write rows as a list, so a script doesn't parse English | The template |
| 15 | Say that a damage which opens the shape may use the spot the layout keeps for the inside | Map part 3, beside the texture layout rule |
| 16 | Say which hinge usually breaks and how far the door hangs | The spec, or the damage shapes in the shared lists |
| 17 | Say whether recipe pages are a source for probes | Probe rules (`field-guide/probes/README.md`) |

The most useful two: number 3, because a must-have fails without it, and numbers 1 and 2 together, because they cause every broken range corner.

## For the probe tools

Not changed by this probe.

1. `read-spec.mjs` looks for "twice the triangles", but the shared lists now say "twice the top of their class's triangle range", so `damageFactor` is 1 and damaged limits are halved. Other sessions saw this too.
2. `resolve()` returns neither a variant's `layout` nor its `recipe`; this build merged the layout itself.
3. `run.mjs` crops the judging distance to 480 × 360 and 10 m to 160 × 120, which cuts a fridge (609 and 183 px tall). Crop to the object's height.
4. The sheet puts rows 0.16 m apart, so deep objects overlap. Space rows by the models' depth.
5. The layout check compares damage with the first state only. Comparing with all states together would let a damage that shows the inside be judged.
6. `fits` is only given the object, so variants' layouts are never tried at the range corners.
7. A model under its class's lowest triangle count is still marked failing, though the shared lists call that end a guide.
8. `shots.mjs` here covers 3 and 4 for this object; it could move into the shared tools.
