# Probe: Cardboard box, third round

- **Spec:** `library/docs/specs/cardboard-box.md`, status "draft 0.6, 2026-12-06", format 7. The quick check at the end covers it; the sections above describe draft 0.5.
- **Spec commit:** `f19dff8`, repo at `44fd547`. The spec, shared lists, map and template had no unsaved changes. The probe tools had this round's own changes, not yet committed: `skip` for steps up that would pass the top, `rangeOf` taking a variant's own share and range, and the named parts check taking a size's whole name.
- **Why:** a re-probe on the current draft, after the owner agreed the answers to the named parts, outline points and triangle steps findings. The last round built draft 0.4.
- **Built:** 6 variants × taped shut, flaps open at flap angle and broken down flat (18 models), and "sagged" on all 6, taped shut. Probed 2026-12-06.
- **Evidence:** `results.json`, `shots/`. To redo: `node field-guide/probes/tools/run.mjs cardboard-box`.
- **Pages read** beyond the spec, shared lists and map (parts 3 and 6): the [folded sheet](../../../library/docs/recipes/folded-sheet.md) recipe page (the spec's recipe line) and the [template](../../../library/docs/specs/template.md). The recipe settles ten of the last round's guesses.
- **Earlier rounds:** [report-1.md](report-1.md), [report-2.md](report-2.md). Their screenshots are in git history.

## Result

Every size comes out right and every range corner fits. What is left is the triangle count, still far under its class, and small gaps in the recipe.

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500; large: 500 to 3,000) | under, as before | Taped shut 60, open 94, flat 112 on every variant. The tool marks all 18 as failing; the shared lists call the floor a guide. Sagged 960, under 3,000 (appliance 6,000). |
| Texture (medium 1024, large 2048, one set) | pass | 1024, and 2048 for the appliance box: a color sheet and a normal map for the fold lines |
| Sizes within 1 mm | pass | 108 of 108. Inside sizes, board and flap angle (110.0) on the open box; outside sizes and flap length shut; the sheet's three sizes flat. Tape width and the three handle hole sizes are read from the texture: worst miss 0.58 mm. |
| Pivot at base center, front +Z | pass upright; can't tell flat | Base at y = 0, centered, on all 18. A long side faces +Z. The flat sheet's label faces up and has no front, so the tool marks the 6 flat sheets as failing. |
| One material | pass | 1 on every model |
| Readable at 2 m | pass | 312 px tall. Shape, tape, the handle hole and the label read. |
| At 10 m | pass | 62 px: a brown box with a tape line and a label |
| Damage keeps the texture layout | pass | All 6 sagged boxes use no new texel |
| Named parts | pass, 24 of 24 | `body`, `corrugated edges`, and the printed `handle holes 1` and `2`, `tape` and `glued strip` |
| Outline points | none (recipe) | The rule names no points for a folded sheet |
| Triangle steps | none | No ladder (below) |
| Variants from sizes alone | pass, 6 of 6 | The small shipping box drops its handle holes by `without` |
| Range corners | pass | 0 of 512 (was 32 of 256 failing) |
| Range ends | 1 of 18 | Length at 150 with the width left at 457. The width's range ends at the length, but the tool doesn't hold it there (tool suggestion 3). |

Shots:
- `sheet.png` and `sheet-damaged.png` (rows overlap, a tool limit), `ends.png`;
- `hero-*` and `top-*` for the medium moving box, the appliance box and the small shipping box, all three states;
- `hero-medium-moving-box-sagged.png`, `near.png`, `far-10m.png`, `texture.png`.

Removed: the six shots named "flaps-open-at-110-degrees", since the state has a new name, and `back-2m.png`, taken by hand from the old build.

## What the numbers mean

**Still far under the class.** A box of flat panels is 60 triangles shut, 94 open and 112 flat, against the medium floor of 300 and the large one of 500. Nothing can step:
- **Down:** the folds are must-haves, there are no rings or rounded edges, and the recipe already prints the tape, holes and glued strip.
- **Up:** must-have 1 forbids rounded corners, and the recipe says tape is "printed, never modeled" and holes are printed unless the spec says cut.

So the build has no ladder, and the browser's slider can't reach the class's range from it.

**The long walls stand a board taller,** as the recipe now says. Shut, the long flaps lie flat on the short ones, and last round's fill face under them is gone (`hero-small-shipping-box-taped-shut.png`). The short flaps meet only on the large box, where length equals width. Elsewhere they stop short under the long flaps: 3 mm apart on the medium box, 153 mm on the extra-large. That is normal for this style.

**Handle holes.** As shares of the width they now fit every box:

| Box | Hole |
|---|---|
| Medium moving | 89 × 25 |
| Small moving | 80 × 22 |
| Appliance | 104 × 29 |

At the narrowest width (100 mm) the hole is 54.8 mm long. The recipe's fit rule leaves it out on a box too low or narrow for it.

**The flat sheet** keeps each piece's size, so it is the long panels' height plus two flaps: 933 × 883 × 8 mm on the medium box. It was 933 × 871 last round.

## Guesses

Numbers carry over from the last round; settled ones are gone. The code marks each (`// guess 15`).

| # | What the spec didn't say | The guess |
|---|---|---|
| 11 | The label's art | "PROBE" in letters about 25 mm tall, inside the recipe's frame |
| 12 | What the tint words look like | Brown board and tan tape as before. The inside is lighter; the holes are near black. |
| 15 | How the short flaps fit between the long walls' extra board | The whole slot is cut from the short flaps, so they are the inside width across in every state. Each slot is still one board wide. |
| 16 | Whether a hole's fit uses its wall's inside or outside sizes | Inside, so it fits both faces |
| 17 | Whether an open box's shut bottom keeps its tape | No. The spec says the other two states have no tape; the recipe says only a shut end carries it. |
| 18 | How the wave counts when every cut edge shares one strip | Counted for the longest cut edge, the long flap's free end, at one wave per two boards. Shorter edges show it squeezed. |
| 19 | Where each printed detail's marker sits | At the middle of each hole; on the top and bottom seams; on the glued strip, halfway up |
| 20 | Where the long walls' extra board goes | At the top fold only. The bottom is still the outer flaps' faces on the ground. |

## What failed

No check fails because of the build. Findings:

1. **The triangle count against the class.** It is 60 to 112 against a floor of 300 (500 for the appliance box), and the box has no steps to climb. The lower end is a guide, but the browser's slider can't reach the range at all.
2. **Spec and recipe disagree on an open box's tape.** The recipe tapes every shut end, and an open box's bottom is shut. The spec says an open box has no tape. The probe followed the spec (guess 17).
3. **The taller long walls leave the slot's place open.** For the short flaps to fit between the long walls' extra board, they must be a board narrower each side. The probe took the whole slot from them (guess 15). The recipe says only that a slot is one board wide.

Smaller points:
- At the medium box's 4 mm board, the slots and the long walls' extra board are too small to see at 2 m. They matter only up close.
- The glued strip, now a detail, sits on the back right corner and hardly shows from the hero angle, as the spec says.

Not tested: crushed from the side, crushed end-on, flattened and torn; a shipping label on the top flaps; product art all over the appliance box; sag on an open or flat box.

## Since the last probe

### Old guesses

| Old # | About | Now |
|---|---|---|
| 1 | How round the hole's ends are | **Settled** by the recipe: fully round |
| 2 | How far the tape runs down | **Settled** by the recipe: 50 mm |
| 3 | The glued strip's corner and width | **Settled** by the recipe: back right, 35 mm |
| 4 | The flat sheet's height | **Settled** by the recipe: each piece keeps its size |
| 5 | Which panels face up flat | **Settled** by the recipe: front and right |
| 6 | Slots at the outer folds; fold lines | **Settled** by the recipe: a slot at every panel boundary, a shallow groove |
| 7 | How low is "very low" for the holes | **Settled** by the recipe's fit rule. Which sizes it uses is open (16). |
| 8 | Tape on a flat sheet | **Settled:** none |
| 9 | The wave's size | **Mostly:** one wave per two boards (18) |
| 10 | The texture layout | **Settled** by the recipe: the flat sheet |
| 11 | The label | **Mostly:** the recipe's frame. The art is open (11). |
| 12 | Tints | **Partly:** brown and tan (12) |
| 13 | How far sagged goes | **Settled** by the recipe and shared lists |
| 14 | How the long sides close | **Settled** by the recipe: the long walls stand a board taller |

### Old failures

| Old # | Failure | Now |
|---|---|---|
| 1 | Narrow boxes couldn't take the handle hole | **Fixed:** the hole is a share of the width, and the fit rule leaves it out where it can't go. 0 of 512 corners. |
| 2 | The step under the long flaps | **Fixed** by the recipe's taller long walls |
| 3 | The glued strip, a must-have, faced away | **Fixed:** now a detail |
| 4 | The thin-part rule against the board | **Fixed** in the shared lists: a sheet with its own size keeps its thickness |

### New with the revision

| Change | How it landed |
|---|---|
| Handle holes as shares of width and length | Measured from the texture within 1 mm. The small moving and appliance boxes set their own shares. |
| Flap angle as a size in degrees | The open state reads it from the sizes. Measured 110.0. |
| Handle holes and tape are fixed details, not switches | Read from the fixed details; the small shipping box drops its holes |
| The recipe's style word, "regular slotted" | Nothing to change: the build makes only this style |
| Tints with defaults | Brown board, tan tape |
| Named parts (agreed answer) | `body` and `corrugated edges`, the cut edges now their own pieces |
| Printed fixed details leave markers (agreed answer) | `handle holes 1` (left) and `2`, `tape` (top and bottom seams), `glued strip`, each over `body` |
| No points on a folded sheet (agreed answer) | "none (recipe)" |
| Triangle steps (agreed answer) | None: nothing to step (above) |

## What the spec could add

Suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Say what the triangle slider does for an object with no steps, or give flat folded objects their own floor | Shared lists, size classes and triangle steps |
| 2 | Say whether an open box keeps the tape on its shut bottom, and make the spec and recipe agree | The spec, Goes together, and the recipe, step 5 |
| 3 | Say which flaps the slot is cut from, now that the long walls stand a board taller | The recipe, step 2 |
| 4 | Say whether a hole's fit uses its wall's inside or outside sizes | The recipe, step 5 |
| 5 | Say whether the long walls' extra board is at the top only or at both ends | The recipe, step 3 |
| 6 | Say how the wave counts when cut edges of different lengths share one strip, or give each its own | The recipe, steps 5 and 6 |
| 7 | Give the main label's art, or say a probe's placeholder is enough | The spec, Labels |

## Tool suggestions

1. The triangle check fails a model under the floor, which the shared lists call a guide. The steps check already marks it "under".
2. The front check can't be told that a face-up sheet has no front.
3. The range ends test moves one size and leaves the rest, even past a range that names the moved size (width up to length). Clamp the others to their ranges.
4. A renamed state leaves its old shots behind. They were removed by hand.
5. `sheet.png` spaces its rows too close, so boxes overlap.

## Quick check on draft 0.6 (2026-12-06)

Rebuilt: the open box's tape and the tints. The rest is as above.

| Change | Landed? |
|---|---|
| Flaps open keeps the tape on its shut bottom | Yes: 48 mm tape, read from the texture at the foot of the right wall, on all 6 open boxes, with a `tape` marker there (guess 17 dropped) |
| A triangle range's bottom is a guide; no steps, just the count | Yes: all 18 pass, marked under: 60 shut, 94 open, 112 flat |
| Colors: picked, then the variant's own, then the object's | Read in that order. No variant sets its own, so the board is brown and the tape tan, as before. |
| The main label: a placeholder is enough | Already built so (guess 11) |
| Recipe: the slot cut from the short flaps; a hole's fit against the wall's inside sizes | Already built so (guesses 15 and 16 settled) |
| Recipe: the long walls' extra board at the bottom too | Not rebuilt in this quick check: the bottom is still the outer flaps' faces (guess 20) |
| Recipe: one cut-edge strip, the wave the same size on every edge | Not rebuilt: shorter edges still show the wave squeezed (guess 18) |

Run: `cardboard-box: 18 models, range ends broken 1 of 18, triangles pass 18 (18 under), 6 damaged, 0 pick builds (triangles pass 0), ranges broken 0 of 512, named parts pass 24 of 24, outline points none (recipe), triangle steps none, errors 0`

The one broken range end is the same as before: length at 150 with the width left at 457 (tool suggestion 3). The flat sheet still has no front for the tool's pivot check. Nothing new is wrong.

Guesses: dropped 15, 16 and 17. Kept 11, 12, 18, 19 and 20. 18 and 20 now have answers in the recipe, for the next re-probe.
