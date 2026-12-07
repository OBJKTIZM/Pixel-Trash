# Probe: Sandbag, second round

- **Spec:** `library/docs/specs/sandbag.md`, status "draft 0.4, 2026-12-06", format 7. The quick check at the end covers it; the sections above describe draft 0.3.
- **Spec commit:** `f19dff8`, repo at `44fd547`. The spec, shared lists, map and template had no unsaved changes. The probe tools had this round's own changes, not yet committed: `skip` for steps up that would pass the top, `rangeOf` taking a variant's own share and range, and the named parts check taking a size's whole name.
- **Why:** a re-probe on the current draft, after the owner agreed the answers on named parts, outline points and triangle steps (the owner's go-ahead, 2026-12-06). The first round was built on draft 0.2, without the recipe page.
- **Built:** 2 variants × filled and empty (4 models), 6 pick options × both states (12 pick builds), and torn, shot and melted on both (6). Each whole model at every step of its ladder. The extra shots script also builds the sand spill and the closed end. Probed 2026-12-06.
- **Evidence:** `results.json`, `picks.json`, `shots/`. To redo: `node field-guide/probes/tools/run.mjs sandbag`, then `node field-guide/probes/sandbag/picks.mjs`.
- **Pages read** beyond the spec, shared lists and map (parts 3 and 6): the [soft lump](../../../library/docs/recipes/soft-lump.md) recipe page (the spec's recipe line) and the [template](../../../library/docs/specs/template.md). The recipe now builds the pillow, neck, lumps, empty sack and texture layout. The template settles the default picks and that switches start off.
- **Earlier rounds:** [report-1.md](report-1.md). Its screenshots are in git history.

## Result

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500) | pass for the variants; **fail for folded under** | 324 filled, 528 empty. Folded under is 256, under the guide floor. Damaged 324 to 364, or 400 with the spill. |
| Texture (medium: 1024, one set) | pass | 1024: a color picture and a normal map |
| Sizes within 1 mm | pass | Filled length, width, height and neck. Flat length and width on the empty sack. The other lumps measure the recipe's moves exactly. |
| Pivot at base center, front +Z | pass | The whole bag centred, neck included (guess 6). A long side faces +Z, the neck +X. |
| One material | pass | 1 on every model |
| Readable at 2 m | pass for the pillow and square end; weak for the cord and the neck | 145 px tall. The cord is two thin green lines (`near.png`). The neck reads as a stiff spout (finding 6). |
| At 10 m | pass | 29 px: a pale block with a tail |
| Damage keeps the texture layout | pass | No new texels. Torn uses the broken-edge spot (777 squares). With the spill on, the heap uses the sand spot (`picks.json`). |
| Picks | pass, but folded under fails the triangle check | All 4 lumps and both closures |
| Named parts | pass, 22 of 22 | `body`, `neck`, and markers for the printed `tie cord` and `seam`. The check first failed on `neck`; it now takes a size's whole name, as map part 3 says. |
| Outline points | none (recipe) | The rule names no points for a soft lump |
| Triangle steps | pass, 4 of 4 | Filled: 5 steps, two under, none over. The empty sack: no step changes it. |
| Variants from sizes alone | pass, 2 of 2 | Hessian's lack of melting comes from its `without` |
| Range corners | pass | 0 of 32 |
| Range ends | pass | 0 of 10 |

Shots: `sheet.png`, `sheet-damaged.png`, `picks-lumps.png` (back row: laid and tamped, loosen, slump; front row: set hard, folded under, hessian), `picks-damage.png` (back: torn, shot, melted; front: torn and shot with the spill, hessian melted, which stays whole), `closed-end.png`, `near.png`, `near-torn-spill.png`, `near-empty.png`, `near-hessian-shot.png`, `far-10m.png`, `hero-*`, `top-*`, `texture.png`.

## What the numbers mean

**The pillow's section** follows the recipe:
- top edges rounded by half the height;
- the bottom flat over two thirds of the width (guess 24);
- a short straight side between.

The square closed end shows in the outline, and the seam is seen from behind (`closed-end.png`).

**Lumps,** woven bag, whole model in mm. The recipe gives their sizes now, and they differ at a glance (`picks-lumps.png`).

| Lump | Length (with neck) × height × width |
|---|---|
| Laid and tamped | 528 × 118 × 249 |
| Loosen (1.25 tall, 0.85 long) | 469 × 147 × 224 |
| Slump (0.6 tall, 1.15 long and wide) | 587 × 71 × 287 |
| Set hard with cement | 528 × 118 × 249: gray patches only |
| Folded under | 396 × 118 × 249 |

**The empty sack still reads flat** (`near-empty.png`). The recipe asks for folds up to a tenth of the flat width: 36 mm on a sandbag. That's under the 4 cm the recipe itself says reads as a flat sheet.

**Triangles.** A filled bag is 324:
- body 252: 224 round the 8 rings, plus a cap at each end;
- neck 72: the cone and frill 48, the frill's inside 24.

The first round's 444 had a 16-sided neck and 9 rings; the recipe gives 6 sides and about 8 rings. Folded under has no neck standing out, so it is 256.

**The ladder** on both filled bags:

| Step | What | Triangles |
|---|---|---|
| −2 | 16 sides to the class's lowest, 12 (rule 6); the neck keeps its 6 | 200, *under* |
| −1 | the body drops its middle ring, the neck the rings between root, pinch and hem (rule 2) | 256, *under* |
| **0** | as built, 16 sides, 8 rings | **324** |
| +1 | the gather to the neck gets a ring each side of its middle (rule 2) | 388 |
| +2 | the closed end's round, the same (rule 2) | 452 |

Nothing goes over, so nothing is skipped.

Rules 1, 3 and 4 have nothing to take: the cord and seam are printed, the neck is at 6 sides, and there are no insides. Rule 5 isn't used: the pillow's rounded edges are its girth, which the recipe gives the class's sides, so rule 6 takes them. A hard edge would lose the pillow (step guess).

## Range ends

Each ranged size at both ends, the rest as the woven bag. Shares follow.

| Size | Low | High |
|---|---|---|
| flat width | 300: fine | 432: fine |
| flat length | 605.2 (1.7): fine | 854.4 (2.4): fine |
| tie cord thickness | 2: fine | 6: fine |
| sand spill length | 118.8: fine | 316.8: fine |
| sand spill height | 23.5: fine | 58.7: fine |

Every end is 324 triangles. The spill's sizes are tested with the switch off and no damage, so their ends prove nothing (tool suggestion 2).

## Guesses

Numbers carry over from the first round; settled ones are gone. The code marks each (`// guess 8`); step guesses are marked `// step guess:`.

| # | What the spec and recipe didn't say | The guess |
|---|---|---|
| 1 | Which of the class's 12 to 16 sides | 16 round the body. The neck takes 6 (recipe). |
| 2 | Loosen's width; how the sand settles | Loosen 0.9 wide, a little lower toward the neck. Slump keeps its height to the middle, then falls toward the neck. |
| 3 | The rings between the recipe's points | 8 stations: a low, nearly full-width closed end, full from 0.2 to 0.5, folds at 0.96 (a third wide), neck at 1 (a quarter wide) |
| 4 | The neck's rings | A middle ring on the cone; the frill widens to a hem 2.4 pinches across, lying on the ground |
| 5 | The folded-under flap | A flat flap under the bag, on the neck's spot of the sheet |
| 6 | Whether the pivot centers the neck too | Yes. A spill is like a loose part and doesn't move it (map part 3). |
| 7 | The printed seam's look | A darker 14 mm band with stitches |
| 8 | How coarse the weave is drawn | Threads 9 mm apart |
| 9 | The printed cord's look | Two stripes as wide as its thickness, two loose ends on top |
| 10 | Where the empty sack's folds run | Four ridges, up to a tenth of the flat width (recipe) |
| 11 | The empty sack's mouth | It gapes 14 mm over a dark strip |
| 12 | The tear's ends and depth | From the ring at a fifth of the length to the one at 0.78, ragged, a 40 mm hollow with sand behind |
| 13 | The spill's width | 0.6 of its length, an oval tucked against the front |
| 14 | How many shot holes, how big | Four, 14 mm, on the front's upper round, each with a sand streak toward the ground |
| 15 | How far melted sinks | To 0.75 to 0.9 of the height, with printed beaded holes showing sand |
| 16 | What the tint words look like | Colors chosen for each word |
| 17 | What the texture set holds | A color map and a normal map |
| 18 | Where the other spots sit | End caps, broken edges and sand in a strip under the halves |
| 19 | How set hard looks | Gray stone patches with the weave pressed in |
| 20 | What counts as not fitting | Hardly a long side, the cloth running short, or the cord wider than the pinch |
| 24 | "Two thirds of its footprint" | The bottom flat two thirds across |
| 25 | How the neck joins the body | The body's end is closed by a cap, and the 6-sided neck stands on it |
| 26 | Folded under and the tie cord | No cord and no marker (the recipe: folded under has no tie) |
| 27 | The hessian bag's color | White, the block's first tint. "Brown on hessian" is only a comment, which spec.json doesn't keep. |

Step guesses: which rings only smooth; rule 6, not rule 5, for the pillow's edges; an end's print drawn a little smaller with fewer sides.

## What failed

1. **Folded under is 256 triangles,** under the guide floor of 300. The bottom of a range is a guide, but the check counts it.

Findings:
1. **The empty sack reads flat.** A tenth of the flat width is 36 mm on a sandbag, under the 4 cm the recipe warns about.
2. **Folded under and the tie cord disagree.** The recipe says folded under has no tie. The spec's fixed detail puts the cord round every bag's pinch, and the empty state keeps it hanging loose.
3. **The hessian bag is white.** Its brown and pale tan are only in comments.
4. **The spill has no width,** only a length and a height.
5. **Loosen gives no width** in the recipe (tamp does: about 1.1).
6. **The neck reads as a stiff spout.** The recipe's 6-sided cone and frill stand straight out from the end, level, so from the hero angle the bag looks like a bottle lying down (`picks-lumps.png`). A tied sandbag's neck is short cloth that flops onto the ground. The recipe could let the neck lie down or droop, or be shorter on a bag lying flat.

Weak spots in the probe's own build:
- On white cloth the creases are faint.
- At 2 m the shot holes read mainly through their sand streaks.

Not tested: looks (rot, fading, shredding), cracking on a set-hard bag, the spill at its range ends.

## Since the first probe

### Old guesses

| Old # | About | Now |
|---|---|---|
| 1 | Sides | **Partly:** the neck takes 6 (recipe). The body's count is still guessed (1). |
| 2 | What the other lumps do | **Mostly:** sizes from the recipe. Loosen's width and how the sand settles (2). |
| 3 | The pillow's shape | **Partly:** edges rounded by half the height, about 8 rings, a third and a quarter at the gather (recipe). Ring places (3). |
| 4 | The neck's shape | **Mostly:** a cone to a pinch 0.08 of the flat width, a frill a third long, on the ground (recipe). Ring shapes (4). |
| 5 | Folded under | **Mostly:** lies flat under the bag, adds no length (recipe). The flap (5). |
| 6 | Pivot with the neck | **Open** (6). The spill no longer moves it. |
| 7 | The seam | **Partly:** printed (spec). Its look (7). |
| 8 | Weave pitch | **Open** (8) |
| 9 | The cord | **Mostly:** two turns, two loose ends, printed, 4 mm (spec). Its look (9). |
| 10 | The empty sack | **Mostly:** a tenth of the flat width, three or four ridges (recipe). Too low here (finding 1). |
| 11 | The empty sack's mouth | **Open** (11) |
| 12 | Torn | **Mostly:** along the top near the front edge, about half the body, sand behind (spec). Its ends (12). |
| 13 | The spill | **Mostly:** length, height, in front under the opening, switched off by default (spec). Its width (13). |
| 14 | Shot | **Mostly:** three to five holes in the front face with sand streaks (spec). How many and how big (14). |
| 15 | Melted | **Mostly:** sinks a little (spec), hessian `without` it. How far (15). |
| 16 | Tints | **Partly:** defaults white, green and tan (spec). Colors for the words (16). |
| 17 to 20 | Texture set, layout, set hard, fits | Layout **mostly** settled: halves side by side, neck end up (recipe). The rest open. |
| 21 | Which end the neck is on | **Settled:** +X (recipe) |

### Old failures

| Old # | Failure | Now |
|---|---|---|
| 1 | The seamed end can't be seen | **Fixed in the spec:** the seam is a detail; must-have 2 asks for the square end, which shows in the outline |
| 2 | The girth sentence against the filled sizes | **Fixed:** the sentence is gone |
| 3 | One range corner makes a bad bag | **Fixed:** 0 of 32 |
| 4 | Torn and shot fail the layout check | **Fixed** in the tools for the broken-edge spot. The sand spot isn't declared, but the runner doesn't build the spill. |
| 5 | Weave and "pulled tight" hardly read | **Settled in the spec:** the weave is a detail; matte cloth and creases are the must-have |
| 6 | The lumps barely differ | **Fixed:** the recipe's moves |
| 7 | The empty sack reads flat | **Still,** at the recipe's number (finding 1) |
| 8 | "Lying on its long side" | **Fixed:** "lying flat, a long side to the front" |
| 9 | Melted only in the prose | **Fixed:** the hessian bag's `without`. The runner still builds it (tool suggestion 1). |

### New with the revision, and the agreed answers

| Change | How it landed |
|---|---|
| Flat length a share of the flat width | 0 of 32 corners broken |
| Tie cord thickness | Sets the printed cord's width |
| Sand spill sizes | The heap's length and height, when switched on |
| Printed tie cord and seam | Each leaves a marker: `tie cord` on `neck`, `seam` on `body` |
| `without: [melted]` on hessian | Left whole |
| States with their words | The empty sack is found by "empty" before the first comma |
| Picks default to the first option; switches start off | Laid and tamped, tied, no spill |
| Tints with defaults | White bag, green cord, tan sand, on both variants (guess 27) |
| The neck keeps its name | Named `neck`, and the check now takes it |
| No outline points on soft lumps | "none (recipe)" |
| Rule 5 steps four, two, one bevel, hard | Not used: the pillow's edges are its girth, under rule 6 |
| Rule 6 never under the class's lowest | 16 to 12, medium's lowest |
| Under is allowed, marked under | The two steps down are under: 256 and 200 |

## What the spec could add

Suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Give the empty sack's folds a floor that reads, such as at least 6 cm, not only a tenth of the flat width | The soft lump recipe |
| 2 | Say whether a folded-under bag has its tie cord, and where | The spec |
| 3 | Put the hessian bag's brown bag and pale tan cord in the block: a variant fixing a tint | The template, then the spec |
| 4 | Give the spill a width, or say it's round | The spec |
| 5 | Give loosen a width | The soft lump recipe |
| 6 | Say whether a soft lump's rounded edges step under rule 5 or rule 6 | Shared lists, triangle steps, or the recipe |
| 7 | Say whether "two thirds of its footprint" is across or by area | The soft lump recipe |
| 8 | Accept folded under at 256 triangles, or give the sandbag a lower floor | The spec's exceptions, or nothing: the floor is a guide |
| 9 | Let a lying bag's neck droop onto the ground, or be shorter, so it doesn't read as a spout | The soft lump recipe |

## Tool suggestions

1. The runner builds every damage on every variant. It should skip one a variant's `without` drops, like the hessian bag's melted.
2. Range ends test the spill's sizes with the switch off and no damage. They should switch it on, on a torn bag.
3. A build can name one kept spot (`brokenSpot`). The sand spill needs a second, once the runner builds switches.
4. The runner builds no switches, so this folder keeps its own `picks.mjs` for the spill.

Fixed in this round: the named parts check now takes a size's whole name, so `neck` passes.

## Quick check on draft 0.4 (2026-12-06)

Rebuilt: the tints, the neck, the empty sack's ridges, the spill's width and loosen. The rest is as above.

| Change | Landed? |
|---|---|
| Each variant sets its own colors | Yes: the woven bag is white with a green cord, the hessian bag brown with a pale tan cord (`picks-lumps.png`, front right). A color sent in the picks wins (`near-green-picked.png`). Guess 27 settled. |
| A lying neck bends down: the pinch on the ground, the frill flat beyond it, nothing level in the air | Yes: the middle ring and the pinch sit on the ground, and the frill is now flat. Along the ground the neck is 132.0 and 167.6, exact (`near.png`). |
| The tallest empty ridge never under about 6 cm | Yes: the empty sack is 58.2 mm tall (its ridges were about 36) |
| Folded under: the cord untied and tucked under, neither printed nor marked | Already built so (guess 26 settled) |
| Sand spill width, 0.6 of its length, its length along the bag | Yes: 198.0 × 118.8 × 35.2 mm, exact (guess 13 settled). The heap used to come out 5 to 7% over from its jitter; it is now scaled back. |
| Loosen: the longer size 0.85, the shorter 0.9 | Already built so (guess 2's width settled) |
| Rounded edges step under rule 6 | Already built so (step guess settled) |
| Folded under at 256 | Passes now, marked under |

Run: `sandbag: 4 models, range ends broken 0 of 12, triangles pass 4, 6 damaged, 12 pick builds (triangles pass 12), ranges broken 0 of 64, named parts pass 22 of 22, outline points none (recipe), triangle steps pass 4 of 4, 200 to 452 in 5 steps (3 in range, 2 under), errors 0`. The new spill width range adds the 2 range ends and doubles the corners.

Ladder, both bags: 200 *under*, 256 *under*, **324**, 388, 452. Folded under is 256 *under*. The empty sack is 528, and no step changes it.

New:
1. **The bag still reads a little like a bottle at 2 m.** The neck now lies down. But the body's gather tapers like a bottle's shoulder, from nearly full width at 0.78 of the length to a quarter at the end (`near.png`). The recipe could let a lying bag's gather be shorter or flatter.
2. **"Two thirds each way" against a square closed end.** Lying, the bottom is flat across two thirds of the width, but along about nine tenths of the length. The recipe could say whether the length way applies to a lying bag with a square end.
3. **The white empty sack still reads only a little crumpled** from the hero angle, though it now stands 58 mm (`near-empty.png`).

Guesses: dropped 13, 24, 26, 27, guess 2's width and the rule 5 or 6 step guess. Changed 4: the frill lies flat, 0.3 of a pinch tall and 2.8 wide. Changed 10: the ridges reach at least 60 mm.
