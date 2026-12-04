# Probe: Cardboard box

- **Spec:** `library/docs/specs/cardboard-box.md`, status "draft 0.1, 2026-12-04"
- **Spec commit:** `8da4283`, repo at `8d271e8`. The spec had one unsaved change, its format from 2 to 3; its facts were the same. The shared lists, map and template had unsaved changes, some from the can and bottle probes.
- **Built:** 6 variants × taped shut, flaps open and broken down flat (18 models), plus "sagged" on all 6. Probed 2026-12-04.
- **Evidence:** `results.json` (every measurement), `shots/`. To redo: `node field-guide/probes/tools/run.mjs cardboard-box`. To look by hand: `http://localhost:4173/probes/tools/probe.html?object=cardboard-box` with the Field Guide's server running.

## Result

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500; the appliance box is large: 500 to 3,000) | can't tell | 56 taped shut, 76 flaps open, 12 flat: far under the bottom of the range. Sagged: 2,016. |
| Texture (medium 1024, large 2048, one set) | pass | 1024, and 2048 for the appliance box |
| Sizes within 1 mm | pass | Inside length, width, height and board, measured on the open box. Flap length and tape width on the shut one. |
| Pivot at base center, front +Z | pass, except the flat sheet | Base at y = 0, centered. A long side faces +Z (guess 2). A flat sheet has no front. |
| One material | pass | 1 on every model |
| Readable at 2 m | pass, except must-have 2 | 312 px tall. Shape, tape, handle hole and 25 mm letters read. The corrugated edges are a 2 px dotted line. |
| At 10 m | pass | 62 px: a brown box with a tape line |
| Damage keeps the texture layout | pass | All 6 sagged boxes cover exactly the same texels as their whole ones |
| Variants from sizes alone | fail for 6 of 6 | Every size comes out right, but handle holes are given to variants by name in the prose |
| Range corners | pass | All 32 corners build a box whose parts fit. They span three size classes, from small (150 mm) to large (1.9 m). |

Shots: `sheet.png` (all variants and states), `sheet-damaged.png`, `near.png` (2 m), `far-10m.png`, `hero-*` and `top-*` for the medium moving box, the appliance box and the small shipping box, `hero-medium-moving-box-sagged.png`, `texture.png`.

## What the numbers mean

**Too few triangles.** A box is flat panels, so it needs very few: 56 taped shut. The medium range starts at 300, so every box fails the bottom of the range. Nothing a box needs would add the other 244. The ranges' bottom ends look like a guide, not a rule, but the shared lists don't say which.

**Twice what?** "Damaged models may use up to twice the triangles." Sagging needs the flat panels split so they can bend: 2,016 triangles, 36 times the whole box, but under twice the class's top (3,000). The probe read it as twice the class's top. Read as twice the whole model, sagged fails by far. The can (232 to 328) passed either way, so this didn't show before.

**Corrugation at 2 m.** A 4 mm board edge is about 2 px tall at the medium class's judging distance, so must-have 2 can't be seen there. It shows in the close hero shots. On the appliance box (7 mm, judged at 3 m) it is no better.

## Guesses

Each guess is the smallest one that let the build go on. The code marks each one (`// guess 3`).

| # | What the spec didn't say | The guess |
|---|---|---|
| 1 | The outside sizes, since the spec gives inside ones | A board more on every wall. Shut top and bottom are two layers of flaps, so the outside is 4 boards taller (422 mm on the medium box). |
| 2 | Which way the box faces | Length along x, a long side is the front (+Z) |
| 3 | Handle holes: size, shape and place | A 90 × 30 mm oval, 70% up each short side, printed dark rather than cut |
| 4 | Which flaps lie on top when shut | The long flaps over the short ones, since they "meet in a seam" |
| 5 | Where the flap length is measured | From the fold, half the inside width as the ratio says. The long flaps then stop two boards short of meeting: an 8 mm gap on the seam (14 mm on the appliance box). |
| 6 | Where a label goes (`labels: true`) | None placed |
| 7 | The glued corner joint: where and how wide | A 35 mm band at the back of the right side, printed |
| 8 | How the corrugation shows | A wavy line printed on every board edge |
| 9 | What shows when the flaps are open | The inside walls, the floor and the board's top edge, all modeled |
| 10 | The texture layout | Outside walls wrap the top half; inside walls below; flaps, bottom, floor, edges and tape fill the rest, with gaps |
| 11 | How far open the flaps are | 110° from shut, leaning 20° past upright. The spec has no field for angles. |
| 12 | What "broken down flat" looks like | Two layers, front and right panels side by side, flaps out above and below: 933 × 871 × 8 mm on the medium box. No fold lines or slots. |
| 13 | Where the tape runs, and whether it is modeled | Along the top seam and 60 mm down each short side, modeled. The bottom's tape is printed. |
| 14 | Tints and art | Placeholders: brown board, tan tape, 25 mm letters on the front |
| 15 | How far "sagged" goes | The top bows in by 8% of the width, the sides belly out by 4%. Every face is split 6 × 6 to bend. |

## What failed

1. **Handle holes go by name.** "Handle holes are on the two short sides only, and only on moving boxes and the appliance box." That's in the prose, so every variant has to be known by name. Format 3 lets a variant add switches, so the object could leave handle holes out and the moving boxes and appliance box add them.
2. **The corrugation must-have can't be seen at 2 m.** It needs a closer distance, or it isn't a must-have at game distance.
3. **The long flaps don't quite meet.** The ratio is half the inside width, so the flaps stop 8 mm apart. The prose says they meet. Under tape it shows only as a dark notch at the top edge; with the tape switched off it would be a visible slit (not built).
4. **The flat sheet doesn't read as a box.** With no fold lines, slots or flap shapes, it's a plain board (`hero-medium-moving-box-broken-down-flat.png`). Its size is a sum of the box's sizes, which the agreed rules leave to the prose, and the prose doesn't give it.
5. **The triangle ranges don't fit flat objects.** A box fails "300 to 1,500" by being too simple.

Not tested: the other four damages, a label, and the tape switch turned off.

## What the spec could add

Each says where it belongs, using the map's "How we keep it clean" table. These are suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Say that a class's lower triangle limit is a guide, not a rule | Shared lists, size classes |
| 2 | Say whether "twice the triangles" for damage means twice the class's top or twice the whole model | Shared lists, defaults for every class |
| 3 | Move handle holes into the variants that have them, now that a variant can add switches | The spec |
| 4 | Make the flap length "half the outside width", or say that the long flaps leave a gap | The spec |
| 5 | Say where the handle holes sit and how big they are | The spec |
| 6 | Say how the flat sheet is laid out (which panels show, fold lines, slots), since its size is a sum the block can't hold | The spec, under Goes together |
| 7 | Move the corrugation from must-haves to something seen up close, or name the distance a must-have is judged at | The spec, or map part 3 for must-haves in general |
| 8 | Say which side is the front for objects with no label, like a plain box | Map part 3, beside the new rule for round objects |
| 9 | Say where a label goes, since `labels: true` | The spec |
| 10 | Say how far "open" is for flaps. It's a third object with an angle, after the fridge door and the cart's gate. | Map part 3, the waiting field for angles |
| 11 | Say whether the outside is inside plus the board, and how many flap layers the shut top has | The spec, on the sizes line |

The first two are the most useful: they hold for every flat or hard-surfaced object, and they decide whether a probe passes or fails.

## Across the three probes

- **Every spec decided some variants in the prose.** The can's tab, the bottle's shoulder, and the box's handle holes. Format 3 now lets a variant's block say each one, and none of the three uses it yet.
- **The size class budgets fit the can only.** The bottle is over its range because of the glass inside, and the box is under its range because it's flat.
- **Damage kept the texture layout in all three.** For the bottle, that held only because its break borrowed the glass's spot on the texture.
