# Probe: Chip bag, first round

- **Spec:** `library/docs/specs/chip-bag.md`, status "draft 0.3, 2026-12-07", format 7 (first round on draft 0.2).
- **Spec commit:** none yet, the spec is new and not committed. Repo at `710a096`. The shared lists, builder notes, map and template also have unsaved changes; the probe built from the working tree as it stands, with the soft lump recipe's new steps (the crimped seal, the puffed lump, the puffed fit rule, the 1.3 length floor, no lump pick when each state has one shape) and the builder notes' two-faced film, all marked *(proposed)*.
- **Tools:** The probe tools as committed (17b6384).
- **Why:** the first probe of the chip bag. It is the soft lump recipe's fourth object, its first lying pouch sealed at both ends and its first puffed with air, so this round tests the recipe's new puffed and crimped steps at a small object's size, two-faced film with a silver inside, the Glossy and Matte finishes, and map part 3's lying bag with its long side to the front.
- **Built:** 2 variants (snack bag, large bag) × 3 states (sealed, opened, empty): 6 models. 6 pick builds (glossy and matte in each state). Torn, flattened, shredded and melted on both variants (the runner damages only the sealed bag; torn, flattened and shredded on it are built as the opened bag, which the spec says a tear makes). Each whole model at every step of its ladder. In `extra-shots.mjs`: each state full frame at 0.6 m, both finishes at 0.6 m, the mouth from the +X side and from above, the sealed and opened bags from the side, the wad low and from +X, a white inside, black and silver bags, the large bag at 0.6 m, the lowest and highest steps, and each damage on the opened and empty bags, with their triangles and texture layout in `damage-by-state.json`. Probed 2026-12-07.
- **Evidence:** `results.json`, `damage-by-state.json`, `shots/`. To redo: `node field-guide/probes/tools/run.mjs chip-bag`, then `node field-guide/probes/chip-bag/extra-shots.mjs`.
- **Pages read** beyond the spec, shared lists, builder notes and map (parts 3, 5 and 6): the [soft lump](../../../library/docs/recipes/soft-lump.md) recipe page (the spec's recipe line) and the [template](../../../library/docs/specs/template.md). The spec names no other spec.

## Result

Every size measures right on every whole model, and every step and damage keeps the texture layout. The sealed bag reads as a chip bag at arm's length: crimped seals, a puffed pillow, bold print on shiny film. The opened bag reads almost like the sealed one from the hero angle: its mouth faces +X, away from the camera. The empty wad reads as a crumpled bag with a seal fin, its silver weak.

| Check | Result | Measured |
|---|---|---|
| Triangles (small: 100 to 300) | pass | Sealed 240, opened 228, empty 132, both variants. Picks the same. Damaged: torn 230 (opened) and 134 (empty), flattened 60 to 72, shredded 238 and 140, melted 132 to 240 (top 600). |
| Texture (small: 512, one set) | pass | 512: color, normal map, and one map of how rough and how metal each spot is |
| Sizes within 1 mm | pass | Sealed: filled length, width (at the waist), height, flat width (the seals), seal height (both seals). Opened: length, width, height, lips apart at the middle, bottom seal height. Empty: wad length, width, height. |
| Pivot at base center, front +Z | pass, with a note | Base at y = 0, outline box centred. The front point is the middle of the +Z side fold (x 0, z 54 mm on the snack bag), so the check passes, but it can't tell that the print faces up (finding 4). |
| One material | pass | One, plastic film, drawn from both sides; the silver inside is metal in the texture, not a second material |
| Readable at 0.6 m | pass, with notes | 191 px tall (sealed). Seals, puff, print and finish read. The brand mark reads turned 90°. The opened bag's mouth doesn't show (finding 1). |
| At 10 m | pass | 11 px: a blue sliver |
| Damage keeps the texture layout | pass, 8 of 8 (and 16 of 16 in extra-shots) | No new texels. Torn uses the broken-edge spot (570 squares), shredded 106 to 126. |
| Picks | pass, 6 of 6 | Glossy and matte, in every state |
| Named parts | pass, 20 of 20 | `body`, `top seal`, `bottom seal`, `mouth` (opened, a state's word), and markers `back seal`, `brand mark`, `food picture` |
| Outline points | none (recipe) | A soft lump has none |
| Triangle steps | pass, 6 of 6 | See the ladder |
| Variants from sizes alone | pass | No variant known by name |
| Range ends | fail, 1 of 6 broken | The flat length's low end: the length fit rule, 0.5 mm short |
| Range corners | fail, 2 of 8 broken | The flat length low with the seal height high, at both widths (finding 2) |

## What the numbers mean

**Sizes, snack bag:** flat width 120, flat length 180, seal height 10.8. Sealed: 165.6 long, 108 wide at the waist, 120 at the seals, 42 high. Opened: 180 × 120 × 21, lips 21 apart. Empty wad: 81 × 66 × 48, 88 long with its fin. The large bag: 220 × 320.1, seals 19.2; sealed 294.5 × 198 × 77; opened 320.1 × 220 × 38.5; wad 144 × 121 × 88.

**The film.** Round the middle, the lens of the filled width and height needs 237 mm of the film's 240 (1.2% spare: the ratios have no ranges, so always the same). Along the length, over the top's middle as built: the sealed snack bag uses 156.6 of the 158.4 mm between its seals; the large bag 279.6 of 281.7. The opened bag, at the flat length as the slump rule gives, needs 161.3 of 158.4 (large: 287.1 of 281.7): its film runs short.

**The silver inside.** On the opened bag, 60 of 228 triangles are the lips' insides (24) and the mouth's dip (36: a silver wall of 24 and a dark floor of 12; the floor would be built anyway). On the empty bag, two folded-open flaps, 8 triangles, half of them the inside. The sealed bag has none. The inside takes a spot of about 10% of the sheet, plus the silver half of the broken-edge spot.

**The ladder,** both variants:

| Step | What | Sealed | Opened | Empty |
|---|---|---|---|---|
| −3 | body to 10 sides (rule 6) | 160 | 150 | 94 *under* |
| −2 | the mouth's inner wall goes (rule 4) | 192, no change | 180 | 108, no change |
| −1 | smoothing rings go (rule 2) | 192 | 204 | 108 |
| **0** | as built: 12 sides; 9 rings sealed, 6 opened, 5 and a peak empty | **240** | **228** | **132** |
| +1 | body to 16 sides (rule 6) | 320 *over, skipped* | 304 *over, skipped* | 168 |
| +2 | a ring each side of the middle (rule 2) | 288 | 276 | 200 |

The seals and lips follow the body's side count, so 16 sides costs 80 triangles on a sealed bag and passes the top.

**Damage:** torn splits the top film down from the top seal's +Z corner, two flaps curled out with their silver up; on the wad, a split by the fin's root. Flattened lies at the flat sizes, 4 mm high, with three straight folds (crease lines printed, a net on the empty bag). Shredded cracks out a third of the top faces and a quarter of the bottom, silver behind, four or five flakes on the ground, print faded. Melted shrinks to a third of the flat length and width, half its height, its edges curled up.

## Range ends

Each ranged size at both ends, one at a time, the rest as the snack bag, sealed. 240 triangles at every end. Only the flat length's low end (162) has a problem: the arc over the body (143.1 mm) needs 0.5 mm more film than lies between the seals (142.6). The flat width's high end (230) gives a filled length of 317 mm, past the small class's 30 cm, but the probe judges it on the variant's class (finding 6).

## Guesses

The code marks each (`// guess 9`); step guesses are marked `// step guess:`. The camera (60°, 1920 by 1080) is the probes' usual guess.

| # | What the spec didn't say | The guess |
|---|---|---|
| 1 | The lens across the body; the ground patch at 12 sides | Each curve a circle's arc through the folds and the middle; the bottom points nearest the middle move to a third of the half width, flat on the ground |
| 2 | How the height falls toward the seals | (1 − \|t\|^2.4)^0.6 of half the filled height above the folds; the bottom 5% fuller, flat over the middle third of the length |
| 3 | How many rings along a pouch | 9, the two seal lines included, at 0, ±0.33, ±0.66, ±0.9, ±1 of half the body |
| 4 | The opened bag's profile | Top peaks a quarter of the way from the bottom seal and falls to 0.6 of the opened height at the mouth; folds at 0.15 of the height; the pinch at half height |
| 5 | Where the seals sit | Level, at half the filled height (the folds' height); the opened bag's bottom seal at half the opened height |
| 6 | The wad's shape | The shopping bag's heap of rings, points pushed in and out in turn for sharp creases |
| 7 | The opened bag's length and width | The slump's 1.15 of the filled sizes, capped at the flat sizes: both reach the flat sizes |
| 8 | The lips and the mouth's dip | Each lip the seal height long; the lower lip on the ground, the upper rising to half the filled height, meeting at the folds; the dip 0.3 of the opened height deep to a ring at 0.7, then 0.15 more to the floor |
| 9 | How two faces back to back are drawn | 0.4 mm apart, on a material drawn from both sides |
| 10 | Where the inside goes on the sheet | Small spots in a strip under the halves (lips, wall, flaps), not a second copy of the halves |
| 11 | How the finish and the silver are made | Roughness 0.22 glossy, 0.62 matte; a silver inside metal at 0.3; a silver ground color metal too |
| 12 | The tint words as colors | Placeholder shades |
| 13 | The brand mark's and food picture's art | A made-up "CHIPS" in an oval, one ink; a heap of golden chips |
| 14 | The crimp ridges and back seal in the normal map | Ridges every 1.5 mm from body to tip; the back seal a raised 10 mm band |
| 15 | Where torn splits on the opened bag | Down from the top seal's +Z corner over the last two bands, two columns wide, two flaps curled out |
| 16 | Shredded's pattern and flakes | A third of the top faces, a quarter of the bottom, silver behind; flakes on the ground in front |
| 17 | Where torn splits on the wad | The front of the +X end's lowest band, by the fin |
| 18 | Flattened's height and folds | 4 mm at the folds, 1 mm at the edges; two folds across, one along; the opened bag's lip lifted 3 mm |
| 19 | "A third of its flat size" and "thick" | A third of the flat length and width; half the state's height; edges curled up by a quarter of the shrunk width; the sealed bag's burst back seal not shown |
| 20 | Whether a crimped seal is a closure | No: it counts with the bag |
| 21 | Which seal pokes out of the wad, and how much | The top seal, at +X, tilted up 20°, half the flat width showing |

## What failed

1. **The opened bag's mouth doesn't show from the hero angle.** It faces +X; turn 20 sees it edge-on, so only a thin silver edge shows (`near-opened.png`). From turn 75 the silver lips, the wall and the dark floor read well (`mouth-from-plus-x.png`). The must-haves' override ("a mouth at the +X end where the silver inside shows") fails from the hero angle, and the opened bag looks nearly like the sealed one.
2. **The length fit rule fails at the flat length's low end** with a tall seal (1 range end, 2 of 8 corners, 0.5 to 1.8 mm). The filled length is a fixed 0.92 of the flat length, so the film's slack is always 0.08 of it; a short bag's arc over the same filled height needs more. It depends on guess 2: a gentler pinch would pass.
3. **The opened bag runs short of film** at the slump's sizes (2.9 to 5.4 mm).
4. **The print reads turned 90°.** Laid on the flat bag, top seal up, as the shared lists say for a soft bag, the brand mark's letters run up the screen when the long side faces the front.
5. **The silver on the wad reads as white patches**, and glossy and matte barely differ on it.
6. **Melted reads as a small bag,** not a melted one, from the hero angle.
7. **Torn's flaps look like sheets of paper** at 12 sides: one face column is a big piece of a small bag.

Not tested: looks; the sealed bag's burst back seal when melted (underneath); real models.

## What the spec could add

| # | What the probe met | Suggestion | Goes to |
|---|---|---|---|
| 1 | The mouth faces +X, edge-on to the hero angle | Tip the upper lip back so the mouth opens upward, or store a hero angle (about turn 60) for this object | spec, Shape (the mouth) or Exceptions |
| 2 | The length fit fails at the low range end | Give the filled length a range or work it out from the film; or raise the flat length's floor with the seal height | spec, sizes; soft lump recipe, fit rule |
| 3 | The opened bag's length and width | Say them (shares of the flat sizes), so its film fits | spec, Shape (the shapes) |
| 4 | The print runs sideways on a bag lying long side to the front | Say whether the print may run along the length, or accept it sideways | shared lists, Labels; map part 3 |
| 5 | The puffed profile along the length | Say how fast the pinch rises to the seals, or how many rings | soft lump recipe, Puffed |
| 6 | The large range end leaves the small class | Say whether a slider may cross a class, or cap the flat width at about 215 | template, sizes; spec |
| 7 | Whether a crimped seal is a closure | Say it counts with the bag | shared lists, closures; soft lump recipe, Crimped |
| 8 | The wad against the recipe's 6 cm ridge floor | Say the floor doesn't hold for a thin-film wad | soft lump recipe, Empty |
| 9 | Two faces back to back | Say how they are drawn: a small gap, or one-sided faces | builder notes, Thin film |
| 10 | "A third of its flat size" | Say if it is each side or the area, and how high | spec, Goes together (melted) |
| 11 | Ground patch "a third" at 12 sides | Say the nearest points move to it | soft lump recipe, Puffed |

## Tool suggestions

1. **The front check can't see a print facing up.** A lying bag passes by naming a side fold as its front. The check could take an "up" front for labels facing up (map part 3) and test that the front point's normal points +Y.
2. **Damage by state.** The runner damages only the first state; here three damages don't go on it at all. It could damage each state the build says a damage goes on, as `extra-shots.mjs` does.
3. **A per-state hero angle,** or an extra mouth shot, for opened states whose feature faces away.
4. **The class at the range ends:** the ends could report when a size moves the outline into another class.

## Quick check on draft 0.3 (2026-12-07)

Checked what draft 0.3 changed: the filled length at 0.9 of the flat length with the top's new fall and about 9 rings, the opened bag's own sizes and the top seal angle, the upper lip tipped back, the seals as the bag's own film, melted's new look, the smaller ranges, the print turned 90° accepted, the wad's height and the two-faced film, torn's tongues, and the wad's silver as slivers. Spec status "draft 0.3, 2026-12-07", spec not committed yet. Repo at `6a24fc6`. The probe tools as committed (17b6384). Shared pages read from the working tree: the soft lump recipe, builder notes, shared lists, template.

`chip-bag: 6 models, range ends broken 1 of 8, triangles pass 6, 8 damaged, 6 pick builds (triangles pass 6), ranges broken 8 of 16, named parts pass 20 of 20, outline points none (recipe), triangle steps pass 6 of 6, 160 to 288 in 6 steps (4 in range), errors 0`

All 8 broken checks (the flat width's 200 end and 8 of 16 corners) have one cause: the opened bag's girth. The sealed bag breaks none.

| Fix | Holds? | Measured or seen |
|---|---|---|
| 1. Filled length 0.9, the top near full height over the middle and falling over the last fifth, about 9 rings | Partly | Built with 9 rings, at 0, ±0.3, ±0.6, ±0.8 and the seal lines. The snack bag is 162 long; the film over the top needs 154.2 of 158.4 mm (4.2 spare); the large bag 275.6 of 281.7 (6.1 spare). **Worst corner, length:** +0.57 mm (snack bag: flat width 100, flat length 135, seal 10.8); large bag +1.03 (180, 243, 19.4). **Worst corner, girth:** +2.37 mm (flat width 100); large bag +4.26 (180). Every range end and corner passes, but only because of two choices. First, "the last fifth" is read as a fifth of the whole body, so the top falls over the outer 0.4 of each half. Read as a fifth of each half, the film runs short even at the anchor: −2.7 mm with a straight fall. Second, the fall is gentle, 1 − s^1.5. At the worst corner a parabola fall is −0.8 mm, a quarter ellipse −4.2, an S-curve exactly 0. From the side the sealed bag now reads as a flat-topped cushion with shoulders, not a dome (`sealed-from-side.png`). From the hero angle it still reads as a chip bag. |
| 2. The opened bag's own sizes, and its film fits them | Partly | All five measure right: 171 × 112.8 × 21 on the snack bag; angle 135°; the highest point 0.28 of the way from the bottom seal's tip. **Over the top:** +18.7 mm spare (worst +14.4), so the film is slack, as the recipe allows. **Under the bottom:** +5.7 (worst +3.6). **Round the girth:** −0.4 mm on the snack bag and −0.7 on the large bag (worst −0.71), about 0.3% short. The girth depends on the probe's own cross-section (guess 4: a flat-topped lens, the folds at 0.15 of the height). An opened width of about 0.93 would leave spare. |
| 3. Upper lip tipped back, the silver inside shows from the hero angle | Yes | The mouth reads now. From the hero angle the tipped-back silver lip frames a dark opening, and the lower lip lies silver on the ground (`mouth-hero.png`). At 0.6 m it plainly reads as an opened bag, not a sealed one (`near-full-opened.png`, `mouth-hero-near.png`). At 160° it reads the same (`mouth-angle-160.png`). One problem: below about 130°, the lip's tip stands above the opened height, which the spec says is at the quarter point. At the anchor seal height it is 2.3 mm over at 100°, and up to 12.2 mm at the top corner (`mouth-angle-100-side.png`). |
| 4. The crimped seals are the bag's own film, not a closure | Yes | They count with the bag, as before. Guess 20 is settled. |
| 5. Melted: puckers, a curled beaded rim, darkened print, lost gloss | Partly | Built in the texture: the rim browned over its outer 0.14, a pale bead at the edge, fine wrinkles running in from every edge in the normal map, two ragged holes on each half, gloss to 0.7 rough. The rim's points also pucker up and down a little in the model. Up close it reads as heat-damaged, not small (`hero-snack-bag-melted.png`). At 0.6 m the dark curled rim reads; the wrinkles and holes don't (`damage-melted-sealed-near.png` against `sealed-near-for-melted.png`). At 6 cm long it could still pass for a scorched wrapper. The bead is only printed and in the normal map; the model's rim isn't thickened. |
| 6. The large range end and 30 cm | Holds as a note | The sealed bag's longest at the top corners is 297 mm for both variants (draft 0.2: 317). The class holds. But the opened length is marked `outline: false`: at the large bag's anchor it is 304 mm, and 313.5 at the top corners. Flattened lies at the flat length: 320 at the large bag's anchor, 330 at the top corner. Neither counts toward the class. |
| 7. The print turned 90°, accepted | Yes | No longer a failure. The spec's Shape now says the print reads turned 90° from the hero angle, as on a real bag. |
| 8. The wad's height against the 6 cm floor, and two-faced film 0.4 mm apart | Yes | The recipe now limits the 6 cm floor to a low sheet, and lets thin film wad "at its spec's own height": the wad stays 48 mm high (large bag 88). The builder notes say "about 0.4 mm apart": guess 9 is settled. |
| Also changed: torn's flaps split into tongues | Partly | Opened bag: three tongues folded back over the top, two laid out at the +Z side, each creased across. Wad: two tongues. Torn is now 262 triangles on the opened bag (was 230) and 146 on the wad (was 134), both inside 600. They read as stiff strips, not sheets of paper, but regular and blocky (`damage-torn-opened.png`, `damage-torn-opened-near.png`). |
| Also changed: the wad's silver as slivers deep in the folds | Partly | Two thin lips along most of a crease's edge, about 2 mm out, painted dark silver. No more white patches. They read as dark silver lines up close; at 0.6 m they are nearly invisible. Glossy and matte barely differing on the wad is now in the spec. |

Shots: the runner's shots and the first round's extra shots remade, plus `mouth-hero.png`, `mouth-hero-near.png`, `mouth-angle-100.png`, `mouth-angle-160.png`, `mouth-angle-100-side.png`, `sealed-from-side-short.png`, `damage-torn-opened-near.png`, `damage-torn-empty-near.png`, `damage-melted-sealed-near.png`, `damage-melted-opened-near.png`, `damage-melted-empty-near.png`, `sealed-near-for-melted.png`. `damage-by-state.json` now holds the film margins and each state's longest side at every range corner.

**Guesses.**
- **Settled and dropped:**
  - 3: about 9 rings, the seal lines among them (recipe, Puffed).
  - 7: the opened bag's length and width (the spec's opened sizes).
  - 9: two faces about 0.4 mm apart (builder notes).
  - 20: a crimped seal is not a closure (spec and recipe).
- **Narrowed:**
  - 2: only these are left: what "the last fifth" is a fifth of, "near full height" as 0.95 of the rise, and the fall's curve, 1 − s^1.5.
  - 4: the peak, the 0.6 at the mouth and the flat bottom are now in the spec. Only the flat-topped cross-section and the folds' height are left.
  - 8: the lips are now set by the top seal angle. Only the mouth's dip is left.
  - 19: the melted sizes are now in the spec. Only the curl's shape and the puckers in the model are left.
  - 21: the top seal pokes out of the wad (spec). Only its 20° tilt and how much shows are left.
- **New:**
  - 22: the mouth leans back so it faces halfway between up and +X. The upper lip's root stays at about 0.6 of the opened height and sits that far back from the lower lip's root. The top's last band runs straight up to it: "the top film's last stretch lifts with it".
  - 23: torn's tongues. Three over the top and two at the side on the opened bag, two on the wad. Each creased across at about half its length, with narrow gaps between, the tip narrower, and lengths 0.8 to 1.15 of each other.
  - 24: the wad's slivers. The middle 0.7 of a crease's edge, about 0.035 of the wad's height out, silver painted dark: darkest at the fold.
  - 25: melted's texture. The rim browned over its outer 0.14 with a pale bead 0.02 wide, wrinkles every 1.5% of the edge running 0.1 to 0.3 in, two ragged holes on each half, 0.7 rough, the silver half metal.

**Still fails, or is weak**
1. The opened bag's girth runs 0.3% short (0.4 to 0.7 mm). It breaks the flat width's 200 end and 8 of 16 corners.
2. At the top seal angle's low end the upper lip stands above the opened height, up to 12 mm at the top corner, so the opened bag's highest point is the lip's tip, not the quarter point.
3. The sealed film fits every corner only with a gentle fall (+0.57 mm at the worst corner). The other reading of "the last fifth" runs short at the anchor.
4. Looks: from the side the sealed bag is a flat-topped cushion. Torn's tongues are blocky. Melted at 0.6 m reads only by its dark rim. The wad's slivers hardly show at 0.6 m.
5. The opened length (304 mm on the large bag) and flattened (320 mm) pass 30 cm, but neither is counted for the class.

### What the spec could add

| # | What the probe met | Suggestion | Goes to |
|---|---|---|---|
| 1 | "The last fifth": of the body, or of each half? Of each half runs the film short even at the anchor | Say "the last fifth of the body's length, seal line to seal line" | Chip bag spec, Shape (Sides and rings); soft lump recipe, Puffed |
| 2 | At the worst corner (ratio 1.35, seal 0.08) only a gentle fall fits: a parabola is −0.8 mm, a quarter ellipse −4.2 | Say the fall is gentle, close to straight, or raise the flat length's low end to about 1.4 | Chip bag spec, sizes or Shape; soft lump recipe, Puffed |
| 3 | An opened width of 0.94 leaves the girth 0.3% short with a flat-topped slack section | Use about 0.93, or say how round the opened top is and how high its folds sit | Chip bag spec, sizes |
| 4 | Below about 130° the upper lip stands above the opened height | Start the angle's range near 130°, or say the lip may stand above the body's highest point | Chip bag spec, sizes (top seal angle) |
| 5 | "The top film's last stretch lifts with it" doesn't say where the upper lip's root sits | Say how far back and how high the root sits, or how far the mouth leans back | Chip bag spec, Shape (The mouth) |
| 6 | The opened length (outline: false) and flattened pass 30 cm on the large bag | Say whether a state's or a damage's outline counts for the class | Template, sizes; map part 3 |
| 7 | Torn's tongues: no width, length or crease position | Give rough shares (for example each a third of the split long, creased at half) | Chip bag spec, Goes together |
| 8 | Melted's "beaded rim": a modeled bead or only texture? | Say which | Chip bag spec, Goes together |
