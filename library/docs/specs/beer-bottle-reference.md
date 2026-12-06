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

### Closures, revision 0.7 (2026-12-05)

From the specs backlog, in the owner's order: a sealed bottle comes with one of four closures, cork, cap, wrap and wax. The manager proposed a `closure` pick, unless a closure changes the bottle's sizes. The cork does: beer corks go on 750 ml Belgian-style bottles, whose finish is larger than the 26 mm crown. So the cork comes with a new variant, the Belgian 750 ml, which fixes the pick, and the other three closures are a pick on every bottle. Draft 0.7 also writes the labels' bands as shares and degrees, by the proposed Labels rule in the shared lists.

**Sizes.** All read from search summaries only, so every one is unchecked.

| Size | Value | Where measured | Status | Source |
|---|---|---|---|---|
| Belgian 750 ml height | 291 mm | Overall | unchecked; sources give 290 to 304 | E, F, C (11.4 in), H (304, a swing-top) |
| Belgian 750 ml body diameter | 80 mm | Widest point | unchecked; sources give 79 to 84 | E (79), F (3.13 in, 79.5), H (80.3) |
| Belgian 750 ml finish | 29 mm | The lip, read as a 29 mm crown finish that also takes a cork and cage | unchecked: my reading. A cork-finished bottle "won't take crown caps" (F, G), which fits a 29 mm finish and a home brewer's 26 mm capper; a 75 cl bottle sold as "CR 29" (I) | F, G, I |
| Belgian 750 ml body height and shoulder | 0.58 and 0.15 of the height | As for the other variants | unchecked: estimate from the champagne shape | None |
| Cork, before it goes in | 25.5 mm across, 44 long | The cork | unchecked | J |
| Cork proud | 20 mm, 15 to 25 | Its top above the lip, after it mushrooms out | unchecked: estimate, about half the cork's length | None |
| Cork top width | As wide as the finish, 0.9 to 1.05 | The mushroomed top | unchecked: estimate | None |
| Foil reach | 0.2 of the height, 0.1 to 0.3 | From the finish's top down | unchecked: estimate. No source gives a beer neck foil's length; on a longneck 0.2 reaches about halfway down the neck | K, L name beer neck foils, with no length |
| Wax reach | 0.08 of the height, 0.05 to 0.15 | From the finish's top down | unchecked. Covering the cap and about half an inch more (M) is about 0.08 on a longneck; one brewery dips to mid-neck on 375 and 750 ml bottles (N), about 0.15 on the Belgian | M, N |
| Wax thickness | 2 mm, 1 to 3 | The coat | unchecked: estimate; several coats are usual (N) | N |
| Drips | Three to six, each 0.2 to 1 of the wax reach below the edge | | unchecked: estimate from photos' look | None |

**The range corners.** Foil and wax reach from the top as shares of the height, but the neck's length is what is left, not a size, so at some corners a reach would pass the neck's base (the shortest neck plus finish is about 0.19 of the height). Their comments and the prose stop them at the neck's base, so they never cross the shoulder, where the Labels rule says a wrap can't lie. A clamp rather than a share; it needs no sum. The drips may run onto the shoulder, which is what wax does. The body label's band starts at 0.17 of the body height, at least 12.8 mm up, above the tallest foot (9.6 mm). The foil and the neck label would overlap at most corners, so the foil comes without it; wax stops at the label's top edge. The Belgian 750 ml sits inside every object range (height 291 of 300, body 80 of 96).

**Two corners don't fit the size class.** A corked Belgian 750 ml stands about 311 mm, and a cork on the tallest bottle up to 325, past the small class's 30 cm. The bottle's height leaves the closure out, as the map says of a state with another object, so the check counts 291. Left for the owner: whether a closure counts toward the class.

**Triangles,** by estimate, from the probe's count for a sealed longneck (492, with the neck label and a 36-triangle cap). The neck label now starts off, so a plain sealed longneck is about 444. A cork (about 80) replaces the cap: about 490. A foil wrap adds one ring for its edge: about 470. A wax dip adds its edge and drips (about 60) and leaves out the cap and the glass under it: about 470. All under glass's 525.

**Sources** (numbered on from D):

- E. Hauser Pack, HPB-1 Belgian 750 ml (291 mm by 79 mm, crown or cork finish): https://hauserpack.com/product-catalog/bottles/beer/hpb-1-belgian-750ml/. Search summary only.
- F. GW Kent, Belgian beer bottle 750 ml, cork finished (11.47 by 3.13 in; crown caps will not work): https://www.gwkent.com/belgian-beer-bottle-1.html. Search summary only.
- G. Northern Brewer, 750 ml Belgian-style beer bottles, cork finish, sealed with Belgian corks and hooded wires; a buyer says the larger lip won't take a crown: https://northernbrewer.com/products/750-ml-belgian-style-beer-bottles-case-of-12. Search summary only.
- H. Berlin Packaging, "burg 75cl 295mm cork 18.5", a cork-finish 75 cl bottle about 296 mm tall and 80.3 mm wide: https://berlinpackaging.eu/nl-international/products/burg-75cl-295mm-cork-18-5-amber. Search summary only.
- I. Berlin Packaging, "Kolo 75cl CR 29": https://berlinpackaging.eu/en-international/products/kolo-75cl-cr-29-flint. Title only.
- J. The Cary Company, Belgian beer cork, 44 by 25.5 mm: https://www.thecarycompany.com/belgian-beer-cork. Search summary only.
- K. Packaging Connections, a 600 ml stout with a gold neck foil: https://packagingconnections.com/news/thin-neck-foil-lable-beer.htm. Search summary only.
- L. Homebrew Talk, peeling the foil off Spaten and Franziskaner bottles: https://www.homebrewtalk.com/threads/thank-you-spaten-franziskaner-bottle-foil-now-easy-to-peel.363109/post-4530425. Search summary only.
- M. WineMaker, on wax-dipping a corked bottle: cover the cork and about half an inch more: https://winemakermag.com/?p=792. Search summary only.
- N. All About Beer, "Making the most of waxed bottles": a brewery dips the cap, then the bottle to mid-neck; several coats: https://allaboutbeer.com/making-the-most-of-waxed-bottles/. Search summary only.
- **Best next source:** a glass maker's drawing of a 750 ml Belgian bottle's cork finish, which would settle the 29 mm reading, the bore and the bead the cage hooks under.

**What the revision taught us** (proposed; the manager moves them):

17. **A closure that changes the finish is a variant; one that only covers it is a pick.** The cork needs the 29 mm finish, so it came with the Belgian 750 ml; foil and wax go over the crown cap on any bottle. Goes to: the template, beside "a pick that would change sizes is a variant", as the example.
18. **A pick's choice can bring its own sizes and parts.** Cork, foil and wax each have sizes and a part that exist only with that choice. The block marks them in comments and phrases ("only with a wax dip closure"), since nothing ties a size or part to a pick's choice. Goes to: the template, a way to tie sizes and parts to a choice, like `with: {closure: wax dip}`.
19. **A covering over glass follows the label rule, with a thickness when it has one.** Foil is thin, so it is the bottle's own faces taking the opaque material, as a label is. Wax is thick, so the same faces are pushed out by it, and what it hides is left out. Nothing overlaps either way. Goes to: the shared lists' Labels section, beside the line that calls a seal a closure.
20. **A share of the height can't hold a length on a part that is what's left.** The neck has no size of its own, so foil and wax reach are shares of the height with a stop at the neck's base. Goes to: the template's sizes rule, as a known limit: a clamp is allowed where the part is a remainder.
21. **A closure can push an object past its class.** The cork adds 20 mm on top of a 291 mm bottle. Goes to: the shared lists' size classes, or map part 3's rule that a state's other object stays out of the height.

Format 7, 2026-12-05: tints as picks. Glass brown, green or clear, as the spec says; foil gold, from source K. Unchecked, guessed: the label background and neck label white, the wax red. A closure doesn't count toward the size class (agreed 2026-12-05), so the corked Belgian 750 ml stays small and its Open question went.

### From the fourth probe, revision 0.8 (2026-12-06)

The probe's fourth round built draft 0.7 (`field-guide/probes/beer-bottle/report.md`): five variants, every option of both picks, all five damages. Draft 0.8 takes the manager's fixes for its closure findings.

| Probe item | Done |
|---|---|
| Failure 2, suggestion 2: the cap is short on a tall finish | The finish height's range ends at 6 mm, the crown cap's real height, so the skirt always reaches the lip's underside. No variant sets its own finish height, so the stubby, bomber, forty and Belgian keep the object's range. The 29 mm cap is 6 mm too. The bottle cap now takes its anchor height on a bottle, so its own 5 to 7 range can't leave it short |
| Failure 3, suggestion 3: wax on the shortest bottles | The wax reach's low end is 0.08, the anchor. At the 150 mm corner it reaches 12 mm: the finish (at most 6) plus 6 mm, more than the thickest wax (3) and room for the opened break (1 to 4 mm under the lip). At its top, 0.15 of 150 is 22.5 mm, under the shortest finish and neck together (28.5), so the stop at the neck's base isn't needed there |
| Failure 4, suggestion 4: the cap doesn't grip the lip | In the bottle cap: on a bottle, the skirt's edge tucks under the lip to the finish diameter. Below the lip the neck is at most 23 mm, so the tucked edge clears it |
| Suggestion 7: opened wax | Cracked off 1 to 4 mm under the lip's underside, the glass kept under it: the probe's guess 26, now a fact |
| Suggestion 8: drip width | One side of the bottle wide: about 15 mm at 12 sides on a 61 mm body, the narrowest a drip in the outline can be |
| Drips and the neck label | The drips stop at the label's top edge, as the wax does, so nothing overlaps the label's faces |
| Suggestion 9: the cap's side count | In the bottle cap: on a bottle it takes the bottle's sides, the probe's guess 8 |

**Left for the manager:** suggestion 1 (a closure's triangles counted apart) goes to the owner, and 5 (faces hidden by a closure left out) to the shared lists; triangles weren't trimmed meanwhile. Added on the manager's go-ahead: suggestion 6, the probe's guess 25 as an unchecked estimate: a cork depth as deep as the cork stands proud (15 to 25 mm, a share of it, so the two move together), its top flat on the lip, widest a little under halfway up and rounded over, and the bore it fills left out. Real Belgian corks are 44 mm long (J), so 20 down and 20 proud fits. And suggestion 10: shattered keeps the bottom of the body label up to the break, since the label is the glass's own faces. Suggestion 11 is the template's.

**What the revision taught us** (proposed; the manager moves them):

22. **Where one object sits on another, the host's range ends at the guest's real size.** The finish height could outgrow the 6 mm cap that crimps under it. Goes to: map part 3, beside the rule for a state that includes another object.
23. **A range's low end can break the parts it has to clear.** The wax's 0.05 was fine on a longneck and too short on a 150 mm bottle, so its low share comes from the shortest height: (finish + clearance) ÷ shortest height. Same arithmetic as the drink can's rim (lesson 8 there). Goes to: the spun profile recipe, step 1.

