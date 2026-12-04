# Beer bottle: reference

Background for the spec in [beer-bottle.md](beer-bottle.md), which is the spec. Research, sources, reasons and lessons from writing it on 2026-12-04. Nothing here needs reading to build a bottle. Words are defined in [words.md](../../../docs/words.md).

Everything here is proposed.

## Why this object

It was picked to test whether two objects can share one recipe. The drink can and the beer bottle are both a profile spun around an axis. If the bottle needed a new recipe, the generator idea would have a gap. It didn't: it needs the same spun profile, with a different choice at the top (a crown finish instead of a lid). It is also the first glass object.

## Sizes

All overall sizes are measured on the outside: height from the base to the top of the finish, diameter at the widest point of the body.

| Size | Value | Where measured | Status | Source |
|---|---|---|---|---|
| Longneck height | 228.6 mm (9.0 in) | Overall | proposed | A, B |
| Longneck body diameter | 60.6 mm (2.387 in) | Widest point | proposed | A, B |
| Finish diameter | 26 mm | The crown finish, which a 26 mm crown cap fits | proposed | B, D |
| Stubby | 157 mm tall, 66 to 67 mm wide | Overall | proposed, sources disagree slightly | C |
| Bomber, 22 oz | 280 mm tall, 74 mm wide | Overall | proposed | C |
| Forty, 40 oz | 300 mm tall, 95 mm wide | Overall | proposed | C |
| Body height, shoulder length | 120 mm and 25 mm on the longneck | Estimated from product photos | unchecked | None found |
| Glass wall | 2 to 5 mm | Estimated | unchecked | None found |

Volumes, for naming only: longneck 355 ml, stubby 325 to 355 ml, bomber 650 ml, forty about 1.18 l.

## Sources

- A. Dimensions.com, "Beer Bottle - Long Neck (12 oz)": https://www.dimensions.com/element/beer-bottle-12-oz-long-neck
- B. The Cary Company, 12 oz clear long neck, crown pry-off 26-611: https://www.thecarycompany.com/12-oz-355-ml-clear-glass-long-neck-beer-bottle-crown-pry-off-26-611-24-cs
- C. The Cary Company, "Beer Bottle Dimensions": https://www.thecarycompany.com/insights/articles/beer-bottle-dimensions, and Dimensions.com for the stubby, bomber and forty.
- D. ISO 12821 (26 H 180 crown finish) and EN 17177 (26 mm crown cap). Titles only; the dimension tables were not read: https://committee.iso.org/standard/74278.html

## What writing this taught us

1. **One recipe stretched to a second object.** The spun profile needs a choice for what sits on top: a lid (can) or a crown finish (bottle). Moved up to the map, part 5.
2. **See-through objects show their insides.** Glass shows its inner wall, so "insides are not modeled unless seen" means a glass bottle is modeled inside. That may not fit the small budget. Moved up to the shared lists, under Glass.
3. **Two damage shapes were missing.** Chipped (a lip or corner knocked off) and snapped (the neck broken off) are the commonest ways a bottle breaks. Chipped was added to the shared damage shapes; snapped was already there.
4. **Content is a new question.** A sealed glass bottle may show liquid. Left open on the spec.
5. **Glass color is a tint.** Brown, green and clear are one material in three tints, not three materials.
