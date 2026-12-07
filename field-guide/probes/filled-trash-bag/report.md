# Probe: Filled trash bag, second round

- **Spec:** `library/docs/specs/filled-trash-bag.md`, status "draft 0.4, 2026-12-06", format 7. The quick check at the end covers it; the sections above describe draft 0.3.
- **Spec commit:** `f19dff8`, repo at `44fd547`. The spec, shared lists, map and template had no unsaved changes. The probe tools had this round's own changes, not yet committed: `skip` for steps up that would pass the top, `rangeOf` taking a variant's own share and range, and the named parts check taking a size's whole name.
- **Why:** a re-probe on the current draft, after the owner agreed the answers on named parts, outline points and triangle steps (the owner's go-ahead, 2026-12-06). The first round was built on draft 0.2, without the recipe page.
- **Built:** 3 variants × tied and open (6 models), 7 pick options × both states (14 pick builds), and torn, flattened and melted on all 3 (9). Each whole model at every step of its ladder. The extra shots script also builds the corner switch, white film and the open mouth's measures. Probed 2026-12-06.
- **Evidence:** `results.json`, `picks.json`, `shots/`. To redo: `node field-guide/probes/tools/run.mjs filled-trash-bag`, then `node field-guide/probes/filled-trash-bag/picks.mjs`.
- **Pages read** beyond the spec, shared lists and map (parts 3 and 6): the [soft lump](../../../library/docs/recipes/soft-lump.md) recipe page (the spec's recipe line) and the [template](../../../library/docs/specs/template.md). The recipe now builds the lump, neck, open mouth, lumps and texture layout. The template settles the default picks and that switches start off.
- **Earlier rounds:** [report-1.md](report-1.md). Its screenshots are in git history.

## Result

Every check passes.

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500) | pass | 416 tied with a bow, 322 knotted (the contractor bag), 368 open. Picks 322 to 416. Damaged 322 to 418. |
| Texture (medium: 1024, one set) | pass | 1024: a color picture and a normal map (a second picture that fakes small bumps) |
| Sizes within 1 mm | pass | Filled height, width, depth and neck on every model. The other lumps measure the recipe's moves exactly. The neck isn't measured when it's folded down (open) or tipped (slump). |
| Pivot at base center, front +Z | pass | The middle of the ground patch, base at y = 0. Press out's box sits 13 mm off it, since its bulges are uneven. |
| One material | pass | 1 on every model |
| Readable at 2 m | pass | 312 px tall. The lump, the neck, the red bow and the folds read (`near.png`). Open: the folded rim and the mouth's dark floor both read (`near-open.png`). |
| At 10 m | pass | 62 px: a dark teardrop with a red dot on top |
| Damage keeps the texture layout | pass | No new texels. Torn uses the kept broken-edge spot (537 squares). |
| Picks | pass | All 4 lumps and 3 closures, tied and open |
| Named parts | pass, 29 of 29 | `body`, `neck`, `drawstring tied in a bow` or `knotted`, and the twist tie's marker. The check first failed on `neck`; it now takes a size's whole name, as map part 3 says. |
| Outline points | none (recipe) | The rule names no points for a soft lump |
| Triangle steps | pass, 6 of 6 | 5 steps each, none over. The open and contractor bags' lowest steps are under 300, marked under. |
| Variants from sizes alone | pass, 3 of 3 | The contractor bag's knot comes from its `without`, not its name |
| Range corners | pass | 0 of 8 |
| Range ends | pass | 0 of 6 |

Shots: `sheet.png`, `sheet-damaged.png`, `damage-all.png`, `picks-lumps.png`, `picks-closures.png`, `near.png`, `near-open.png`, `near-open-deep.png`, `near-knotted.png`, `near-twist-tie.png`, `close-drawstring.png`, `close-open.png`, `far-10m.png`, `far-drawstring-white.png`, `hero-*`, `top-*`, `texture.png`, `texture-normal.png`.

## What the numbers mean

**The open mouth reads now.** The first round's deep mouth hid behind its own front edge. The recipe's shallow mouth, tipped toward the camera, shows its floor.

| View of the open kitchen bag | Mouth floor seen | Brightness: printed dark, not printed, film around |
|---|---|---|
| Black film, 2 m, hero angle | 2,627 px (was 29) | 72, 86, 108 |
| Black film, 2 m, tilt 60 | 3,791 px | 56, 70, 89 |
| Black film, 10 m, hero angle | 92 px | 67, 82, 121 |
| White film, 2 m, hero angle | 2,627 px | 72, 208, 183 |
| Black, the first round's deep mouth | 1,606 px | 38, 47, 110 |

On black film the print adds little, as the spec's Open list feared. The folded-down rim's shape is what tells it from a tied bag, and it does.

**Lumps,** kitchen bag, in mm. The recipe gives their sizes now.

| Lump | Height × width × depth | Neck |
|---|---|---|
| Full and round | 412 × 458 × 305 | 103 |
| Press out | 412 × 458 × 305 | 103 |
| Press out, corner on | 412 × 496 × 305 | 103 |
| Slump (0.6, 1.15) | 247 × 526 × 351 | tipped |
| Overstuff (1.15, 0.95, half the neck) | 474 × 435 × 290 | 51 |

**Damage:** flattened is 0.19 of the height and 1.32 as wide, with the neck lying toward the front. Melted is 0.45 of the height, with the neck standing. Both still read as bags (`damage-all.png`).

**Triangles.** A tied bag is 416:
- body 256: the lump 224, the bottom 16, the cap on its top 16;
- neck 72: the cone 24, the frill outside 24 and inside 24;
- the bow 88.

The first round's 442 had a 16-sided neck; the recipe's neck takes 6.

**The ladder** on the kitchen and large bags, tied:

| Step | What | Triangles |
|---|---|---|
| −2 | 16 sides to the class's lowest, 12 (rule 6); the neck keeps its 6 | 304 |
| −1 | the lump drops the rings halfway up the side and just under the folds (rule 2) | 352 |
| **0** | as built, 16 sides, 8 rings | **416** |
| +1 | the curve from the widest ring to the folds gets a ring each side of its middle (rule 2) | 480 |
| +2 | the curve from the ground to the widest ring, the same (rule 2) | 544 |

Open: 228 *under*, 304, **368**, 432, 496. Contractor, knotted: 210 *under*, 258 *under*, **322**, 386, 450. Nothing goes over, so nothing is skipped.

Rules 1, 3, 4 and 5 have nothing to take:
- the closure is a must-have, and the twist tie is printed already;
- the neck and the bow's band are at 6 sides already;
- there are no insides or rounded edges.

Going up, rule 6 has nothing to give: the lump is built at the top count, 16.

## Range ends

Each ranged size at both ends, the rest as the kitchen bag. Shares follow.

| Size | Low | High |
|---|---|---|
| flat width | 430: fine | 965: fine |
| flat length | 640.5 (1.05): fine | 945.5 (1.55): fine |
| corner reach | 36.6: fine | 91.5: fine |

Every end is 416 triangles. The corner reach is tested with its switch off, so its ends prove nothing (tool suggestion 2).

## Guesses

Numbers carry over from the first round; settled ones are gone. The code marks each (`// guess 8`); step guesses are marked `// step guess:`.

| # | What the spec and recipe didn't say | The guess |
|---|---|---|
| 1 | Which of the class's 12 to 16 sides | 16 round the lump. The neck takes 6 (recipe). |
| 3 | The lump's rings between the recipe's points | 8 rings. Ground edge 0.67, a curl at 0.06 high, widest at 0.25, then 0.48, 0.68, 0.84, folds at 0.94 (a third wide), neck at 1 (a quarter wide). |
| 5 | The neck's cone | One ring between the top and the pinch. Knotted, the pinch sits halfway. |
| 7 | Where press out's bulges go | Three bulges and two flat spots, kept to the first lump's sizes |
| 8 | How slump sags | The top half leans right (+X), the neck tipped 60° |
| 9 | How much rounder and shinier overstuff is | A little rounder, half the folds |
| 11 | The knot's shape | A six-sided blob over the pinch, two pointed ears to the neck's top |
| 12 | The bow, the frill and the twist tie | The bow is a 14 mm band, two loops and two tails in a 12 mm strap. The twist tie is printed, a 16 mm band. |
| 13 | What the tint words look like | Colors chosen for each word |
| 15 | The open neck's sizes | The film rises a quarter of the neck, folds down outside, the floor 0.26 of the neck below the rim, tipped 14° to the front. It's wide, so it takes the lump's 16 sides. The neck size isn't measured on it. |
| 16 | Where the other spots sit | Bottom, mouth, knot, string and broken edge in a strip under the halves |
| 17 | How shiny the film is | One shine, shinier when overstuffed |
| 18 | Where folds run, and how deep | Long folds down from the neck, creases, wrinkles near the ground, in the normal map |
| 20 | How big the tear is | From the curl above the ground to halfway up, two faces wide |
| 22 | How many melted holes | Four on each half, printed with a beaded ring |
| 24 | "Two thirds of its footprint" | Two thirds across |
| 25 | How the neck joins the lump | The lump's top is closed by a low cap, and the 6-sided neck stands on it |
| 26 | Whether the bag's closure counts apart, like a bottle's | No: the shared lists' closures are caps, corks, foil and wax |
| 27 | Whether a printed pick piece leaves a marker | Yes: the twist tie, on `neck` (the map now gives printed fixed details markers) |
| 28 | Where the corner reach is measured from | Out from the surface where the corner sits |

Step guesses: which rings only smooth (halfway up the side, and just under the folds). A round spot drawn with fewer sides shrinks inside the 16-sided one, so no step uses a new texel.

## What failed

No check fails. Findings:

1. **The corner's reach depends on where it's measured from.** The switch puts the point "out by the corner reach". With press out, the surface at +X is pushed in, so the point passes the filled width by 39 mm, not 57 (`picks-lumps.png`). It also barely shows from the hero angle.
2. **The open neck has no size of its own.** `neck` is the tied neck's length. Folded down, it stands about a quarter of that, and the recipe's "the neck takes 6 sides" would make a wide mouth six-sided.
3. **On black film the printed floor is barely darker** (72 against 86 unprinted). The rim carries it.

Smaller points:
- The sheet's rows overlap: the contractor bags hide each other.
- The join between the lump and the 6-sided neck shows as a small collar close up.

Not tested: looks, film colors other than black and white, the picks on the large and contractor bags, damage with other lumps.

## Since the first probe

### Old guesses

| Old # | About | Now |
|---|---|---|
| 1 | Sides | **Partly:** the neck takes 6 (recipe). The lump's count is still guessed (1). |
| 2 | The fixed knot against the closure pick | **Settled:** no fixed details; open has "no closure and no knot" |
| 3 | The lump's shape | **Partly:** widest point, ground patch, ring count, gather (recipe). Ring places guessed (3). |
| 4 | How narrow the pinch is | **Settled:** 0.08 of the flat width (recipe) |
| 5 | The neck's shape | **Partly:** a cone to the pinch, a frill a third of the neck long (recipe). Guessed: its middle ring (5). |
| 6 | Where the neck starts | **Settled:** a quarter of the width, tip and bow included (recipe) |
| 7 | Press out | **Mostly:** same sizes, three to six bulges (recipe). Which ones (7). |
| 8 | Slump | **Mostly:** sizes from the recipe. How it sags (8). |
| 9 | Overstuff | **Mostly:** sizes and a half neck from the recipe. Roundness (9). |
| 10 | The corner | **Settled:** right side, widest point, by `corner reach`. Where it's measured from (28). |
| 11 | The knot | **Partly:** the bag's own ends, two ears (recipe). Its shape (11). |
| 12 | Bow and twist tie | **Partly:** a band and a frill (recipe). Their shapes (12). |
| 13 | Tint colors | **Partly:** defaults black and red (spec). Colors for the words (13). |
| 14 | Default closure | **Settled:** the first option (template); the contractor bag drops the drawstring |
| 15 | The open neck | **Mostly:** folded down round a shallow, wide mouth facing the camera (recipe). Its sizes (15). |
| 16 | Texture layout | **Mostly:** halves side by side (recipe). The other spots (16). |
| 17, 18 | Shine, folds | **Open** (17, 18) |
| 19 | Pivot on a lopsided bag | **Settled:** the middle of what touches the ground (map part 3) |
| 20 | Torn | **Mostly:** low on the front right, a flap hanging by one end (spec). Its size (20). |
| 21 | Flattened | **Settled:** a fifth of the height, 1.3 wide (shared lists); the neck toward the front (spec) |
| 22 | Melted | **Mostly:** under half the height, beaded holes (shared lists), the neck standing (spec). How many holes (22). |
| 23 | Whether the corner switch starts on | **Settled:** off (template), with press out only (spec) |

### Old failures

| Old # | Failure | Now |
|---|---|---|
| 1 | The open bag doesn't read | **Fixed:** 2,627 px of the floor seen at 2 m, was 29 |
| 2 | The block contradicts itself on the knot | **Fixed** |
| 3 | The open state is never described | **Fixed:** the state's words and recipe step 4 |
| 4 | Rules only in the prose | **Mostly fixed:** the contractor bag's `without`, the corner with press out, tint defaults. Colors per variant are still only a comment. |
| 5 | Only one lump has sizes | **Fixed:** the recipe's moves, and the corner reach is a size |
| 6 | One range corner impossible | **Fixed:** 0 of 8 |
| 7 | Contents barely press through | **Fixed in the spec:** the first lump is smooth; shapes belong to press out |
| 8 | Flattened and melted barely read as bags | **Mostly fixed:** the neck lies out or stands up, melted has holes |
| 9 | Torn fails the layout check | **Fixed** in the tools: the build names its broken-edge spot |

### New with the revision, and the agreed answers

| Change | How it landed |
|---|---|
| Flat length a share of the flat width | 0 of 8 corners broken |
| `corner reach` | The corner's point, when switched on |
| `without` drops a pick's option | The contractor bag is knotted by default |
| Picks default to the first option; switches start off | A drawstring bow, the corner off |
| Tints with defaults | Black film, red tie |
| The neck keeps its name | Named `neck`, and the check now takes it |
| No outline points on soft lumps | "none (recipe)" |
| Rule 5 steps four, two, one bevel, hard | Nothing to take: the lump has no rounded edges |
| Rule 6 never under the class's lowest | 16 to 12, medium's lowest |
| Under is allowed, marked under | The kitchen bag no longer goes under (304). The open and contractor bags' lowest steps do: 228, and 210 and 258. |
| Printed fixed details get markers | The twist tie's marker, printed on `neck` |

## What the spec could add

Suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Say where the corner reach is measured from: the filled width, or the surface | The spec |
| 2 | Say what `neck` measures on an open bag, and whether a wide mouth takes the neck's 6 sides | The soft lump recipe |
| 3 | Say whether a bag's closure counts apart, like a bottle's | Shared lists, size classes |
| 4 | Put the film colors per variant in the block: a variant fixing a tint, as it can fix a pick | The template, then the spec |
| 5 | Say whether "two thirds of its footprint" is across or by area | The soft lump recipe |
| 6 | Say that the gather runs from a third of the width on the body to the neck's start at a quarter | The soft lump recipe |

## Tool suggestions

1. The runner builds every damage on every variant. It should skip one a variant's `without` drops.
2. Range ends test sizes only a switch uses, like the corner reach, with the switch off. They should switch it on.
3. The sheet still overlaps deep bags: rows could space by depth.

Fixed in this round: the named parts check now takes a size's whole name, so `neck` passes.

## Quick check on draft 0.4 (2026-12-06)

Rebuilt: the tints, the tie counted apart, the corner's reach and the open rim. The rest is as above.

| Change | Landed? |
|---|---|
| Each variant sets its own film colors | Yes: all three start black, their first word. A color sent in the picks wins: white, and dark green on the large bag (`picks-closures.png`). |
| The tie or knot counts apart, like a closure, up to 100 | Yes: the bow is 88, the knot 42. The tied kitchen bag is 328 without its bow. The knotted contractor bag is 280, marked under, and passes. |
| Corner reach measured from the filled width | Yes: 514.7 wide = 457.5 + 57.2 (was 496.3). It now shows plainly at the hero angle (`picks-lumps.png`). Guess 28 settled. |
| Pressed flat two thirds each way; the gather is part of the body | Already built so (guess 24 settled) |
| Open: `neck` is the film; a quarter stands, the rest hangs outside as the rim; the mouth takes the body's sides | Yes: the rim now hangs 0.72 of the neck down outside the gather (it was 0.18), on 16 sides. The floor still shows: 2,627 px at 2 m (`close-open.png`). |
| A lying neck droops; deeper empty folds | Not met here: this bag stands and has no empty state |

Run: `filled-trash-bag: 6 models, range ends broken 0 of 6, triangles pass 6 (1 under), 9 damaged, 14 pick builds (triangles pass 14), ranges broken 0 of 8, named parts pass 29 of 29, outline points none (recipe), triangle steps pass 6 of 6, 216 to 456 in 5 steps (3 in range, 2 under), errors 0`

Ladders, ties counted apart:
- Tied: 216 *under*, 264 *under*, **328**, 392, 456.
- Open: 228 *under*, 304, **368**, 432, 496.
- Knotted contractor bag: 168 *under*, 216 *under*, **280** *under*, 344, 408.

Nothing goes over or is skipped.

New:
1. With the bow counted apart, the kitchen bag's first step down is under 300 (264). The rule allows it.
2. How the open rim hangs isn't given (guess 29).

Guesses: dropped 24, 26 and 28. Narrowed 15: now only the rim's rise (0.28 of the neck), the floor's depth and its tilt. Added 29: the rim hangs straight down outside the body's gather, the rest of the film's length below the fold, a little wider than the body there, and isn't tipped with the mouth, so it clears the body.

`picks.mjs` now sends colors as the browser does, in the picks by zone name.
