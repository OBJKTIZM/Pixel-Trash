# Beer bottle: reference

Background for the spec in [beer-bottle.md](beer-bottle.md), which is the spec. Research, sources, reasons and lessons from writing it on 2026-12-04, and from revising it the same day after the Field Guide's probe (`field-guide/probes/beer-bottle/report.md`). Nothing here needs reading to build a bottle. Words are defined in [words.md](../../../docs/words.md).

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
| Body height, as a share of height | 0.52 longneck (119 mm), 0.64 stubby, 0.54 bomber, 0.58 forty; range 0.5 to 0.65, just round the variants | Base to where the shoulder starts | unchecked | Estimated from product photos |
| Shoulder length, as a share of height | 0.11 longneck (25 mm), 0.10 stubby, 0.15 bomber, 0.13 forty; range 0.09 to 0.16, just round the variants | Along the axis, body top to neck base | unchecked | Estimated from product photos |
| Neck base width | 32 mm, 40 on the stubby | Outside, where the shoulder ends | unchecked | Estimated; the probe's guess was 32.5 |
| Neck top width | 23 mm | Outside, just under the finish | unchecked | Estimated, below the 26 mm finish |
| Finish height | 6 mm | The lip alone, from the underside the cap crimps under to the top | unchecked | Estimated from the crown cap's 6 mm height (D, search summary only), which the [bottle cap](bottle-cap.md) spec matches |
| Glass wall | 2 to 5 mm | Estimated | unchecked | None found |
| Labels | Body label on the middle two thirds of the body; neck label on the middle half of the neck | Along the axis | unchecked | Estimated; the probe used three fifths and two fifths |

Volumes, for naming only: longneck 355 ml, stubby 325 to 355 ml, bomber 650 ml, forty about 1.18 l.

Every range corner was worked out on 2026-12-04, with the shares' ranges (draft 0.4): 256 corners across the 8 ranged sizes. Each leaves a neck (the shortest is 21 mm: the longest body and shoulder shares at 150 mm tall with an 8 mm finish), a neck no wider than the body, a neck top under the finish, and an open bore. The four named variants come out with necks of 79 (longneck), 35 (stubby), 81 (bomber) and 81 mm (forty).

The cap's own size isn't here: it is in the [bottle cap](bottle-cap.md) spec, whose 26 mm variant fits this finish. Its inside clears the finish diameter, and its height matches the finish height, so the probe's guess for the cap is no longer needed.

## Sources

- A. Dimensions.com, "Beer Bottle - Long Neck (12 oz)": https://www.dimensions.com/element/beer-bottle-12-oz-long-neck
- B. The Cary Company, 12 oz clear long neck, crown pry-off 26-611: https://www.thecarycompany.com/12-oz-355-ml-clear-glass-long-neck-beer-bottle-crown-pry-off-26-611-24-cs
- C. The Cary Company, "Beer Bottle Dimensions": https://www.thecarycompany.com/insights/articles/beer-bottle-dimensions, and Dimensions.com for the stubby, bomber and forty.
- D. ISO 12821 (26 H 180 crown finish) and EN 17177 (26 mm crown cap). Titles only; the dimension tables were not read: https://committee.iso.org/standard/74278.html. A search summary gives the crown cap as 6 mm tall and a minimum bore of 15.5 mm, both unchecked. "180" in the name may be a finish height of 18.0 mm, counting the neck below the lip; also unchecked. **Best next source:** the ISO 12821:2019 drawing, sold by ISO and national standards bodies, which would anchor the finish height, the neck top width and the bore.

## What writing this taught us

1. **One recipe stretched to a second object.** The spun profile needs a choice for what sits on top: a lid (can) or a crown finish (bottle). Moved up to the map, part 5.
2. **See-through objects show their insides.** Glass shows its inner wall, so "insides are not modeled unless seen" means a glass bottle is modeled inside. That may not fit the small budget. Moved up to the shared lists, under Glass.
3. **Two damage shapes were missing.** Chipped (a lip or corner knocked off) and snapped (the neck broken off) are the commonest ways a bottle breaks. Chipped was added to the shared damage shapes; snapped was already there.
4. **Content is a new question.** A sealed glass bottle may show liquid. Left open on the spec.
5. **Glass color is a tint.** Brown, green and clear are one material in three tints, not three materials.

### From the probe, revision 0.2 (2026-12-04)

The probe built all four variants, sealed, opened and snapped. Six changes came from its report, all approved by the owner. Two of its failures, the triangle budget and the material count, are settled by proposals now in the shared lists (glass on top of one material, 1.5 times the triangles for glass), so the spec doesn't repeat them and its Open list no longer asks about the inner wall.

6. **A variant needs to carry a pick, and the check doesn't allow it.** Each variant now names its shoulder. The check rejects any key that isn't a size, part list, state list, era or material, so it reports 4 problems. Kept, since format 3 says a variant can change anything. Goes to `tools/check.py` and the template rules: a variant may name one of its object's picks, with a value from that pick's choices.
7. **Sizes stacked along one height must be shares of it.** Body height and shoulder length had their own ranges, and 8 of 32 corners left no neck. As shares of the height, every corner fits. This spec now follows the proposed template rule; nothing more to move.
8. **A share has no range.** With body height and shoulder as fixed shares, a bottle's proportions change only between named variants, never inside one. Goes to the template rules: let a share take a range. The paint can needed it too, and it was agreed 2026-12-04 (format 4). The shares' ranges here only span the four variants, since no source gives proportions.
9. **A state can include another object.** Sealed means the cap is on, and the cap is its own object, which had no spec at the time (it has one now, [bottle-cap.md](bottle-cap.md)). The rule used here: the state's model includes it, its size comes from that object's spec, and the host's sizes leave it out. Goes to map part 3, beside open and closed as variants. The drink can's pull ring may be the same case.
10. **Damage that removes a piece needs where and how far.** Snapped now says where it breaks, how jagged, and that the lost piece isn't in the model. Goes to the shared lists, Damage shapes, as the line for snapped that the open "how far it goes" asks for.
11. **Labels on glass are faces, not print.** The rule "print in the color texture" can't hold on see-through glass: the label needs its own faces in the opaque material. The shared lists' glass note implies it. Goes to map part 3, beside the print rule, as one clause.
12. **Probe guesses became estimates, not facts.** The neck widths, finish height and label places follow the probe's guesses where they looked right, and are marked unchecked. The longneck's shoulder was the probe's guess too (rounded); the bomber's shoulder changed from 25 mm to a long one, since its old size didn't match its sloped shoulder.
13. **A label can be a switch.** Many stubbies have no neck label, so the neck label is a switch, not a fixed detail. Agreed by the owner, 2026-12-04 (draft 0.3).

Format 5, 2026-12-04: recipe line in fixed words.

### From the second probe, revision 0.6 (2026-12-05)

The probe's second round built draft 0.5 (`field-guide/probes/beer-bottle/report.md`): four variants, sealed, opened and snapped. Its range test passed all 256 corners. Draft 0.6 moves to format 6 and takes the report's items aimed at the spec.

| # | Suggestion | Done |
|---|---|---|
| 1 | Glass at 1.75 times the triangles | Settled in the shared lists (agreed 2026-12-05). The sealed bottle, 492 by the probe's count, fits 525 with room for the cap, so the triangle failure leaves this spec |
| 2 | Snapped and the labels | The neck label goes with the neck; the body label stays |
| 3 | How far the snapped points go | Each point between a sixth and a third of the shoulder's length from its middle, alternating, no two the same, so the break isn't an even crown |
| 4 | The neck label's default | Format 6: a switch starts off, so every named variant is plain unless switched. No variant forces it, since many stubbies and some longnecks have none |
| 5 | The inside follows the outside | The shared lists' and the recipe's: skipped |
| 6 | Foot, shoulder bulge, lip underside | A foot radius, 0.07 of the body (4 mm on the longneck, the probe's guess), range 0.05 to 0.1. The rounded shoulder takes the recipe's curve default; the long one sits a little outside a straight cone. The lip's underside is a flat ledge, in the finish's phrase |
| 7 | Neck top width | The range ends at 23 mm: the lip stands out at least 1.5 mm each side, which read in the probe |
| 8 | Height over 300 | The range ends at 300, the forty, so every bottle stays small |
| 9 | How far "just proud" is | Map part 3: skipped |

**The range corners, again.** Nothing broke last time, and the new sizes were reasoned through by hand. The foot radius at its top, 0.1 of a 96 mm body, is under 10 mm, against a body height of at least 75 mm (0.5 of 150). The neck top's new top end, 23, is still under the narrowest neck base, 28. The height's new top end only removes corners.

**What the revision taught us** (proposed; the manager moves them):

14. **A curve's size belongs to what it rounds.** The foot's round is a share of the body diameter, so it shrinks on a narrow bottle instead of eating its side. Same rule as a rim on its body; nothing new to move.
15. **A switch that starts off answers "which variants have it" by itself.** Format 6 settled the neck label's default with no change in the block. A variant can add a switch but not turn one on; a variant that always has the part would list it as a detail instead. Goes to: the template, beside the switches rule, if a second spec needs a variant with a switch on.
16. **A probe that passes still finds gaps.** Every corner fit, yet the lip could shrink to half a millimetre: a range can fit and still lose a must-have. Goes to: the playbook's Done when, as a note on the range test: check each must-have at its range ends too.

