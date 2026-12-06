# Probe: Beer bottle, second round

- **Spec:** `library/docs/specs/beer-bottle.md`, status "draft 0.5, 2026-12-04", format 5
- **Spec commit:** `55b9e32`, repo at `164d0af`. The spec, shared lists, map and template had no unsaved changes. The probe tools did.
- **Built:** 4 variants × sealed and opened (8 models), plus "snapped" on all 4. Probed 2026-12-04.
- **Evidence:** `results.json` (every measurement), `shots/`. To redo: `node field-guide/probes/tools/run.mjs beer-bottle`. To look by hand: `http://localhost:4173/probes/tools/probe.html?object=beer-bottle` with the Field Guide's server running.
- **First round:** [report-1.md](report-1.md). What changed is under "Since the first probe".
- **Not read:** the recipe page, the bottle cap's spec, the template and the reference file. The probe rules leave them out, so some guesses below may already be answered in the first two.

## Result

| Check | Result | Measured |
|---|---|---|
| Triangles (small: 100 to 300; glass may use 1.5 times, so 450) | fail | 492 sealed, 456 opened. The plain backs of the labels (48) push it over: without them, 444 and 408. Snapped: 240, under the damage limit. `results.json` shows limits of 300, because the tools miss both allowances (see "For the probe tools"). |
| Texture (small: 512, one set) | pass | 512, one texture set shared by both materials |
| Sizes within 1 mm | pass | All 9 sizes on all 4 variants, diameters at the corners as the shared lists say. Across the flats the body is 2.1 to 3.2 mm under. |
| Pivot at base center, front +Z | pass | Base at y = 0, centered. Front is the label's middle. |
| One material unless glass | pass | 2: glass, and one opaque material for the labels and cap |
| Readable at 0.6 m | pass | 373 px tall on a 1920 × 1080 frame. Shape, label, neck band and cap all read. |
| At 10 m | pass | 22 px: brown glass, white label and red neck band read as a bottle |
| Damage keeps the texture layout | pass | Snapped adds only the small spot for broken edges, which the map now asks for (30 texture pixels on the check's 128 × 128 grid). `results.json` says fail, because the check doesn't know about that spot. |
| Variants from sizes alone | pass for 4 of 4 | Sizes and shoulder both come from each variant's block. The build never asks a variant's name. |
| Range corners | pass | 0 of 256 corners broken, with both shoulders. The shortest neck at any corner is about 20 mm. |

Shots: `sheet.png` (all variants, sealed and opened), `sheet-damaged.png`, `near.png` (0.6 m), `far-10m.png`, `hero-*` and `top-*` for every variant, `hero-longneck-12-oz-snapped.png`, `texture.png`.

## What the numbers mean

**Why the triangles still don't fit.** The new glass allowance (450) would have covered the first probe's bottle (444). The same revision also asks for a plain back on labels. A single sheet in a game model shows the same picture on both sides, so a plain back needs a second sheet facing inward.

| Part | Triangles |
|---|---|
| Glass outside: base, wall and lip | 204 |
| Glass inside, and its base | 156 |
| Body label and neck label | 48 |
| Their plain backs | 48 |
| Cap (sealed only, a guess) | 36 |
| **Sealed** | **492** |
| **Opened** | **456** |

Glass alone takes 360 of the 450. That leaves 90 for everything else, and a sealed bottle with both labels needs 132. Two ways fit today: leave off the neck label (444 sealed, 408 opened), or leave off the backs, which breaks the plain-back rule. The real cap may also cost more than the guess: it is a tiny object, and that class allows up to 100.

**The plain back works.** Through the glass, the far side of each label now reads as blank paper. The first probe's backward letter is gone (`hero-longneck-12-oz-sealed.png`).

**Snapped looks like a crown.** Taking the full "third of the shoulder" up and down on alternate corners gives even, tall teeth: about 17 mm from low point to high on the longneck. It reads as broken, but very regular.

## Guesses

Each guess is the smallest one that let the build go on. The code marks each one (`// guess 3`).

| # | What the spec didn't say | The guess |
|---|---|---|
| 1 | How big the rounded foot is | 4 mm up and 4 mm in, as one slanted band, shaded smooth |
| 2 | Where the shoulder's middle ring sits, and how far each shoulder bulges | Halfway up. From the neck's base out toward the body: 80% of the way for rounded, 55% for long and sloped |
| 3 | The shape of the lip's underside. The rings list the neck's top and the lip's underside apart, with no height between them | A flat ledge, both rings at one height |
| 4 | How the inside of the glass is shaped | The outside's rings, one wall in, measured sideways. The base is one wall thick with the same round. The bore runs straight up through the lip (17 mm), and the top is a flat ring |
| 5 | How far "just proud" is | 0.3 mm |
| 6 | How a label gets a plain back | Its own faces, in the same place, turned inward, on a plain spot of the texture |
| 7 | Whether the neck label switch is on or off when nothing says | On, for every variant, the stubby too |
| 8 | The cap's size and shape. The spec points to the bottle cap's 26 mm variant | 28 mm wide, from the lip's underside (given) to 1 mm above the top; 12 sides, side and top only |
| 9 | The texture layout | Body label on the top half; neck label, glass, lip and inside below; base, cap, broken-edge spot and plain back along the bottom |
| 10 | Tints, art and how the glass is drawn | Placeholders: brown glass, cream label with 25 mm letters, grey-cream backs, red neck label, gold cap, pale broken edge |
| 11 | How far each snapped point goes within "up to a third", and what the break's faces look like | The full third, up from the shoulder's middle on one corner and down on the next, following the shoulder's surface. A flat band across the glass's thickness |
| 12 | What happens to the neck label when the neck breaks off | It goes with the neck |

## What failed

1. **The triangle budget.** No whole bottle with a neck label and plain backs fits 450. See the table above.
2. **Snapped contradicts itself on labels.** "The broken-off neck is not in the model. The labels stay." The neck label sits on the neck.
3. **The cap is out of reach.** The spec now says exactly which cap to use, but a probe builds only from this spec, the shared lists and the map. The sealed bottle's cap is still a guess.
4. **The lip can nearly vanish.** The finish is fixed at 26 mm and the neck's top may be up to 25 mm, so the lip then stands out 0.5 mm a side, under one pixel at 0.6 m. Must-have 3, "a thick lip ring", stops reading. At the usual 23 mm it stands out 1.5 mm and reads.
5. **The tallest bottles aren't small.** The height range ends at 305 mm, and the small class ends at 30 cm. A 301 to 305 mm bottle would get the medium class's budget and texture. The first draft had the same range.

Not tested: liquid (open in the spec), normal maps (bump detail), looks, green and clear glass, and the other four damages. Bottles the generator makes between the named ones were checked for fit only, not drawn.

## What the spec could add

Each says where it belongs, using the map's "How we keep it clean" table. These are suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Raise the glass allowance to 1.75 times (525 for small), so plain label backs fit. The sealed bottle then has 33 to spare. | Shared lists, under Glass |
| 2 | Say "the body label stays; the neck label goes with the neck" | The spec, under Goes together |
| 3 | Say whether "up to a third" is measured each way from the middle, and whether the points vary, such as "between a sixth and a third" | The spec, under Goes together |
| 4 | Give the neck label switch a default, and say which named variants have it | The spec |
| 5 | Say again that the inside follows the outside's rings one wall in (draft 0.3 said it, 0.5 doesn't), and how thick the base is | Shared lists under Glass, or the recipe |
| 6 | Give the foot's round a size and each shoulder its bulge, and call the lip's underside a flat ledge | The spec or the recipe |
| 7 | End the neck top width's range at 23 mm, so the lip always stands out at least 1.5 mm | The spec |
| 8 | End the height range at 300 mm, or say the tallest are medium | The spec |
| 9 | Say how far "just proud" is, once for every label on glass | Map part 3 |

## For the probe tools

Seen while probing. The probe changed no tool; these are for the build manager.

| # | Problem | Suggestion |
|---|---|---|
| 1 | `read-spec.mjs` looks for the words "twice the triangles". The shared lists now say "twice the top of their class's triangle range", so every probe reads the damage allowance as none (`damageFactor: 1`). | Match the new wording |
| 2 | The triangle check doesn't apply the 1.5 times allowance for glass | Apply it when the object has glass |
| 3 | The range test hands `fits` a ratio size's share (0.65) where other sizes are in mm, and `resolve` takes it as mm. This build converts them itself. | Have `resolve` read a pick on a ratio size as a share |
| 4 | The layout check fails any damage that uses the reserved broken-edge spot | Let a build name that spot, and leave it out of the check |
| 5 | The rules don't say whether a probe may read the recipe page, or another spec this one points to | Allow both when the spec names them, or say no, so specs know to be complete |

## Since the first probe

All 11 of the first probe's suggestions were acted on.

### Old guesses

Numbers are from [report-1.md](report-1.md).

| Old guess | Now |
|---|---|
| 1 diameters, 2 rings, 4 neck widths, 6 neck and finish, 8 body height, 10 materials, 16 front, 17 camera, 18 neck sides | **Settled** (9) |
| 5 the crown finish | **Mostly settled:** the finish height is given. The underside's shape is not (new guess 3) |
| 7 shoulders | **Mostly settled:** each variant names its shoulder, and the two are described. No numbers for the bulge (new 2) |
| 11 labels | **Mostly settled:** where both labels sit, and a plain back. Not how far proud, or how to make the back (new 5, 6) |
| 12 the cap | **Partly settled:** sealed includes it, height leaves it out, the skirt ends under the lip, and its spec is named. Its size is still a guess here (new 8) |
| 15 snapped | **Mostly settled:** where it breaks, how jagged at most, what stays. Not the amount per point or the break's look (new 11) |
| 3 rounded foot, 9 the inside, 13 texture layout, 14 tints and art | **Still guessed** (new 1, 4, 9, 10). The layout now has to hold a broken-edge spot. |

### Old failures

| Old failure | Now |
|---|---|
| 1 Triangle budget | **Still fails, for a new reason.** The glass allowance fixed the old bottle; the plain backs added with it use up the room |
| 2 Shoulder picks not in the block | **Settled.** All four blocks carry one |
| 3 Ranges that leave no neck (8 of 32) | **Settled.** Shares with ranges: 0 of 256 |
| 4 Material count | **Settled.** Glass plus one opaque material |
| 5 Sealed bottle borrows a cap with no spec | **Partly settled.** The cap has a spec now; this probe couldn't use it |
| Label printed backward through the glass | **Settled** |
| Broken edge with nowhere on the texture | **Settled** |

### New with the revision

- The plain-back rule and the 1.5 times allowance don't add up (failure 1).
- "The labels stay" on a snapped bottle can't hold for the neck label (failure 2).
- The neck label became a switch with no default (guess 7).
- The spec now leans on two pages outside the probe rules: the bottle cap's spec and, through its recipe line, the recipe page.
- Shares gained ranges, which the probe tools don't read yet (tool problem 3).
