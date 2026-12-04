# Probe: Beer bottle

- **Spec:** `library/docs/specs/beer-bottle.md`, status "draft 0.1, 2026-12-04"
- **Spec commit:** `8da4283`, repo at `8d271e8`. The spec had one unsaved change, its format from 2 to 3; its facts were the same. The shared lists, map and template had unsaved changes too, some of them from the drink can probe. Where one of those settles a guess, the guess says so.
- **Built:** 4 variants × sealed and opened (8 models), plus "snapped" on all 4. Probed 2026-12-04.
- **Evidence:** `results.json` (every measurement), `shots/`. To redo: `node field-guide/probes/tools/run.mjs beer-bottle`. To look by hand: `http://localhost:4173/probes/tools/probe.html?object=beer-bottle` with the Field Guide's server running.

## Result

| Check | Result | Measured |
|---|---|---|
| Triangles (small: 100 to 300) | fail | 444 sealed, 408 opened. The inside of the glass alone is 156. Snapped: 216, under the 600 allowed. |
| Texture (small: 512, one set) | pass | 512, one texture set shared by both materials |
| Sizes within 1 mm | pass | Every size, measured at the corners as the unsaved proposal in the shared lists says. Across the flats the body is 2.1 to 3.2 mm under. |
| Pivot at base center, front +Z | pass | Base at y = 0, centered. Front is the label's middle. |
| One material unless glass | can't tell | 2: glass, and one opaque material for the labels and cap. The spec says "one glass material", which leaves the labels and cap nothing. |
| Readable at 0.6 m | pass | 373 px tall on a 1920 × 1080 frame. Shape, label, neck band and cap all read. |
| At 10 m | pass | 22 px: brown glass, white label and red neck band read as a bottle |
| Damage keeps the texture layout | pass, with a catch | Snapped uses no texels the whole bottle doesn't. But the break's own faces had to borrow the glass's spot, since the layout has none for a broken edge. |
| Variants from sizes alone | fail for 4 of 4 | Every variant's sizes come out right, but its shoulder pick lives in the prose, and the longneck has none |
| Range corners | fail for 8 of 32 | A body height of 190 with a height of 150 leaves no room for a neck |

Shots: `sheet.png` (all variants, sealed and opened), `sheet-damaged.png`, `near.png` (0.6 m), `far-10m.png`, `hero-*` and `top-*` for every variant, `hero-longneck-12-oz-snapped.png`, `texture.png`.

## What the numbers mean

**Why the triangles don't fit.** Glass is see-through, so the shared lists say its inside is modeled too. That nearly doubles the bottle:

| Part | Triangles |
|---|---|
| Glass outside: base, 8 rings, lip and top | 204 |
| Glass inside: 6 rings and its base | 156 |
| Body label and neck label | 48 |
| Cap (sealed only) | 36 |
| **Sealed** | **444** |

With no inside at all it would be 288, just under 300. The spec's own Open list asked "whether the inner wall fits the small-class triangle budget": at 12 sides, it doesn't. At 8 sides everything scales down to 296 sealed, which fits, but a 61 mm bottle on 8 sides looks clearly faceted at 0.6 m.

**The label shows backward through the glass.** Looking through the bottle, you see the inside of the label on the far side, and the probe draws it with the print mirrored (the backward letter above the label in `hero-longneck-12-oz-sealed.png`). A real label's back is plain paper. It's the probe's choice, but the spec says nothing about it, and every labeled glass object will meet it.

## Guesses

Each guess is the smallest one that let the build go on. The code marks each one (`// guess 3`).

| # | What the spec didn't say | The guess |
|---|---|---|
| 1 | Where a diameter is measured on a 12-sided polygon | At the corners. Now an unsaved proposal in the shared lists, from the can probe. |
| 2 | What `rings: 8` counts | Foot edge, body bottom, body top, shoulder middle, neck base, neck top, lip bottom, lip top. Matches the unsaved proposal in the template. |
| 3 | What "a rounded foot" is | A 4 mm round where the side meets the base |
| 4 | How wide the neck is at its base and top | 32.5 mm at the base (1.25 × the finish), 23 mm at the top |
| 5 | How tall the crown finish is | A 6 mm lip at the finish diameter, with a 1 mm step under it |
| 6 | Whether the neck's length includes the finish | No: the neck is what's left after body, shoulder and finish |
| 7 | Which shoulder the longneck takes, and what the two shoulders look like | Longneck rounded. Rounded bulges out; long and sloped is nearly a straight cone. |
| 8 | Where body height is measured from | From the base to where the shoulder starts |
| 9 | How the inside is shaped | The outside's rings, a wall's width in. The base is as thick as the wall. The bore is the neck top less the wall (17 mm). |
| 10 | How many materials, when glass is "its own material" | Two: glass, and one opaque material for the labels and cap, sharing one texture |
| 11 | Where the labels sit, and whether they have a back | Paper sleeves 0.3 mm proud. Body label on the middle 60% of the body, neck label on the middle 40% of the neck. Drawn on both sides. |
| 12 | Whether a sealed bottle includes its cap, and the cap's size | It does. 28 mm wide, from just under the lip to 1 mm above it. The height (229) is measured on the glass, without the cap. |
| 13 | The texture layout | Label on the top half; glass, lip and inside below; base and cap along the bottom; a small gap between parts |
| 14 | Tints and art | Placeholders: brown glass, cream label with 25 mm letters, red neck label, gold cap |
| 15 | Where "snapped" breaks, how jagged, and what the break's faces show | Round the shoulder's middle ring, 3 mm up and down on every other side. The break's faces borrow the glass's spot on the texture. |
| 16 | Which side of a round bottle is its front | The label's middle faces +Z. Now an unsaved proposal in the map, from the can probe. |
| 17 | The camera for the judging distance | 60° field of view on 1920 × 1080, as for the can |
| 18 | Sides on the neck, which is thinner than the body | 12 on every ring. One spun profile can't change its number of sides partway. |

## What failed

1. **The triangle budget.** No whole bottle fits 300. The inside of the glass is the reason. See the table above.
2. **Shoulder picks aren't in the block.** The prose gives the forty and bomber the long sloped shoulder and the stubby the rounded one. The longneck gets none. A build has to know the variants by name.
3. **The ranges don't fit together.** Body height goes to 190 and height down to 150, so 8 of the 32 range corners leave no neck at all. Ranges are written as if each size were free, but these depend on each other.
4. **Material count.** The spec says "one glass material", but its labels and the sealed cap aren't glass. The rule "one material unless glass" doesn't say whether glass replaces the one material or comes on top of it.
5. **The sealed bottle borrows another object.** "Sealed has a cap on", but the cap is its own object with no spec yet, so its size and material are guesses.

Not tested: liquid (open in the spec), normal maps, looks, and the other four damages.

## What the spec could add

Each says where it belongs, using the map's "How we keep it clean" table. These are suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | A triangle allowance for glass insides, such as "glass objects may use 1.5 times the triangles". Every jar and bottle will hit this. The other way out, 8 sides, costs a visibly faceted bottle. | Shared lists, size classes |
| 2 | Say that glass comes on top of the one material, so a labeled bottle has glass plus one opaque material | Shared lists, defaults for every class |
| 3 | Put each variant's shoulder in its block, now that a variant can change anything (format 3), and give the longneck one | The spec |
| 4 | Make body height and shoulder length depend on height, as ratios, or narrow the ranges so every corner leaves a neck | The spec |
| 5 | Give the neck's width at its base and top, and the finish's height | The spec |
| 6 | Say whether a sealed bottle's model includes the cap, and whether height includes it | The spec |
| 7 | Say where the labels sit on the body and neck | The spec |
| 8 | A spot on every texture layout for broken edges, so damage that opens the shape has something to show | Map part 3, beside "every damage keeps the whole object's texture layout" |
| 9 | Say that labels on see-through objects have a plain back | Map part 3, or the shared lists under glass |
| 10 | Say whether the thinner parts of one spun profile still take its main number of sides | Shared lists, beside sides on round parts |
| 11 | Say where "snapped" breaks on a bottle, and how jagged | The spec, under Goes together |

The first two would settle most of what failed, and they hold for every glass object, not just this one.

## Compared with the drink can

- **Already moving:** three of the can's suggestions now sit in the library as unsaved proposals: diameters at the corners, a round object's front, and what `rings` counts. The bottle followed them, so those weren't guesses this time.
- **Same pattern:** in both specs, prose decides what a variant gets (the can's tab, the bottle's shoulder). Format 3 now lets a variant's block say it. Neither spec uses that yet.
