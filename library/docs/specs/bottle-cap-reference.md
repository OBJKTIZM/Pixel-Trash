# Bottle cap: reference

Background for the spec in [bottle-cap.md](bottle-cap.md), which is the spec. Research, sources, reasons and lessons from writing it on 2026-12-04, in manager mode. Nothing here needs reading to build a cap. Words are defined in [words.md](../../../docs/words.md).

Everything here is proposed.

## Why this object

The sealed [beer bottle](beer-bottle.md) includes its cap, but had to guess the cap's size because the cap had no spec. This spec gives the bottle a real cap to point to. It also tests breadth: a tiny object, from a group with no spec yet (Scrap), on an existing recipe (the spun profile), aiming for no new lessons.

"Bottle cap" here means the crown cap: the fluted steel cap on beer and glass soda bottles. Plastic screw caps on plastic bottles have another shape and aren't covered (see Open in the spec).

## Sizes

Measured on a new 26 mm crown, before crimping, unless the row says otherwise.

| Size | Value | Where measured | Status | Source |
|---|---|---|---|---|
| Uncrimped diameter | 32.05 mm (1.262 in, ±0.012), rounded to 32 | Outside of the skirt, a new cap before crimping | proposed | A; B gives 32.1 mm, search summary only |
| Height | 5.99 mm (0.236 in, ±0.005), rounded to 6 | Top to the skirt's edge, a new cap | proposed. That crimping leaves it the same is unchecked | A; B gives 6 mm in its title |
| Inside diameter | 26.80 mm (1.055 in, ±0.005), rounded to 27 | "Internal crown diameter" in the sheet's table. Taken as the inside of the shell just under the top; the sheet's drawing, which would show the point, was not read | unchecked | A |
| Crimped diameter | 29 mm | Outside, across the flute tips, after crimping onto a bottle | unchecked: estimate. It must clear the 26 mm finish plus the sheet and the flute depth. The beer bottle probe guessed 28 | None found |
| Shoulder radius | 2 mm | Outside, where the top turns down into the skirt | unchecked: estimate from photos | None |
| Flutes | 21 | Count round the skirt | proposed | A, C |
| Steel | 0.24 mm standard, 0.18 thin, down to 0.14 | The sheet | proposed. Not in the block: under 1 mm | C |
| Top thickness | 0.41 mm (0.016 in), steel and liner together | The middle of the top | proposed. Not in the block: under 1 mm | A |
| 29 mm crown, finish | 29 mm | The bottle's finish it fits | proposed | C, D |
| 29 mm crown, other sizes | Uncrimped 35, crimped 32, inside 30 | As above | unchecked: the 26 mm sizes plus 3 mm, the difference in finish | None found |

Steel gauge on the sheet A is 75 to 85 lb base box, and the steel is tinplate or tin-free (chrome-coated) steel. The liner is PVC or PVC-free plastic.

How it fits the beer bottle: the bottle's finish diameter is 26 mm, and the cap's inside diameter of 27 clears it. The bottle's finish height (6, unchecked) and the cap's height (6) are the same, so the crimped skirt's edge tucks just under the lip, and the cap's top sits on the lip with only the sheet and liner above it. That matches the probe's guess that the cap reaches about 1 mm above the lip.

Triangle estimate, not in the spec: 8 sides, 3 rings and the inside come to about 70 to 80 triangles, inside the tiny class's 20 to 100.

## Eras

| Fact | Date | Status | Source |
|---|---|---|---|
| Crown cap patented | 1892 | proposed | D, E |
| Original cap had 24 flutes; modern ones have 21 | Change undated | proposed, date open | D, C |
| Solid cork liners until about 1915, then composite cork | about 1915 | proposed | D |
| Plastic liners replace cork | 1950s (E) or 1960s (D) | sources disagree | D, E |
| Shallower shell and shorter skirt, to save steel | 1950s | proposed, one source | E |

The spec covers the shallow, plastic-lined, 21-flute crown, so its era starts in the 1950s. The early tall crown is in the spec's Open list.

## Sources

- A. Tapón Corona, S.A. de C.V., technical data sheet "Corona de 26 mm PRY OFF", document EPAC-05, revision 01, 2022: https://beermex.odoo.com/web/content/product.template/7382/x_studio_binary_field_1kikp?download=1. A PDF; its text was read, its drawing (an image) was not. Rounded facts only.
- B. EN 17177:2019, the 26 mm crown cap, 6 mm high, lined: https://standards.iteh.ai/catalog/standards/cen/1c7c3b4c-4d99-4e6d-9dfd-5d436ed83651/en-17177-2019. Title and a search summary only. **Best next source:** its dimension table, sold by CEN and national standards bodies. It would check the uncrimped diameter and give the crimped one.
- C. Sacmi, crown cap production lines: https://sacmi.com/en-US/metals/metal-caps-production/crown-closures-production-lines. Finish sizes 26 and 29 mm, sheet thicknesses, "the current 21-tooth standard".
- D. Brew Your Own, "Crowning glory: a brief history of crown caps": https://byo.com/articles/crowing-glory-a-brief-history-of-crown-caps/. 24 flutes originally, liners, 26 mm against 29 mm.
- E. Wikipedia, "Crown cork": https://en.wikipedia.org/wiki/Crown_cork. 1892, the 1950s shallower shell and plastic liners.
- Best next source for the crimped diameter: a crimp gauge's spec sheet, or ISO 12821 (the 26 mm crown finish), also named as the beer bottle's best next source. For the 29 mm crown: NF H 35-029.

## What writing this taught us

1. **The spun profile carried a third object with no new option.** The cap is a thin shell spun with its inside, like the bottle's glass wall, and its flutes go in the normal map. Goes to: this file only. It's further evidence for map part 5.
2. **A count that isn't a size fits in a part's phrase.** The 21 flutes live in the fluted skirt's phrase, and no field is needed. Goes to: this file only.
3. **Sizes under 1 mm can't be anchors.** The sheet (0.24 mm) and the top (0.41 mm) round to 0, so the block says only that the inside sits one sheet in. A builder picks the gap. Goes to: the template rules, one line: a sheet thinner than 1 mm is left out of the sizes, and a part phrase says the inside follows the outside one sheet in. The drink can's wall is the same case, unstated.
4. **A label that faces up has no front.** The map's rule puts a round object's front at the middle of its label, which works when the label faces sideways. The cap's print is on its top. Used here: the print's top points to −Z, away from the front, so it reads upright from the hero angle. Goes to: map part 3, beside the front rule.
5. **A state that changes the outline, a second time.** The unused cap's skirt flares to the uncrimped diameter, which is marked `outline: false` because it isn't the outline when crimped. The sandbag's empty state was the first case. Both stay tiny or in one class, so nothing breaks yet. Goes to: the template rules' known limit, now with two specs behind it.
6. **The early crown couldn't be carried.** A tall, cork-lined crown with 24 flutes (1892 to the 1950s) would be a real variant, but its height has no source, cork isn't in the shared materials, and a variant can only replace the material, not one of several (the check would also fail on a list there). Goes to: the shared lists (cork, which the cork object in Litter and the wine bottle will need too) and the template rules (a variant swapping one of its object's materials). Left in Open meanwhile.
7. **Printed tinplate ages like paint.** The cap's lacquer and print chip and scratch, and rust starts at the chips, the crimp and the creases. Goes to: the shared lists, Finishes, one clause beside powder coat: printed or lacquered tinplate counts as painted.
8. **A tiny round object may be all outline.** At arm's length the cap is about 45 pixels wide on the judging frame, and the whole object is one round part. Whether the tiny class's 8 sides read round is open, for the probe. Goes to: the shared lists, Size classes, only if a probe shows 8 sides fail.

Format 5, 2026-12-04: recipe line in fixed words.
