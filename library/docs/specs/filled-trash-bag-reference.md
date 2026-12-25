# Filled trash bag: reference

Background for the spec in [filled-trash-bag.md](filled-trash-bag.md), which is the spec. Research, sources, reasons and lessons from writing it on 2026-12-04. Nothing here needs reading to build a bag. Words are defined in [words.md](../../../docs/words.md).

Everything here is proposed.

## Why this object

It was picked as the first irregular object, the one complexity the first three specs didn't cover ([goals.md](../goals.md), Next step). The question was whether the template works for a shape with no real sizes of its own. The answer: partly. The bag has real sizes only when empty and flat, so the filled shape is worked out from them, and the variety sits in a few hand-described lumps.

It is one object under the catalog's pile rule ([catalog.md](../catalog.md), rule 5): a filled bag reads as one lump, so it is not built from other objects.

## Sizes

Bags are sold by capacity in US gallons and measured flat, width by length: the width is the opening laid flat, so half the way round (A, C). Kitchen bag sizes differ a little by brand. The filled sizes are not published anywhere, so they are worked out and unchecked.

| Size | Value | Where measured | Status | Source |
|---|---|---|---|---|
| Kitchen bag, 13 gal | About 24 × 27 in (610 × 686 mm); brands run 23¾ to 24⅜ in wide and 25⅛ to 28 in long | Flat, empty | proposed | A |
| Large bag, 33 gal | 33 × 39 in (838 × 991 mm) | Flat, empty | proposed | B |
| Contractor bag, 42 gal | 33 × 48 in (838 × 1219 mm); one brand 45½ in long | Flat, empty | proposed | D |
| Filled width | 0.75 of the flat width | Full bag standing, at the widest point | unchecked, estimated | Worked out below |
| Filled depth | 0.5 of the flat width | Full bag standing, front to back | unchecked, estimated | Worked out below |
| Filled height | 0.6 of the flat length (0.75 before 2026-12-04 revision, with the neck inside) | Full bag standing, ground to where the neck's folds gather; body only | unchecked, estimated | Worked out below, and the revision |
| Neck | 0.15 of the flat length | From where the folds gather to the top of the knot; outside the filled sizes | unchecked, estimated | Worked out below |
| Film | Kitchen bags under 1 mil (0.025 mm); contractor bags 3 mil (0.076 mm) | The film | proposed for contractor bags (D); kitchen unchecked | D |

**How the filled sizes were worked out.** A full bag's girth is the whole way round the flat bag, twice the flat width. A full bag sits squat, wider than deep, so the girth was fitted to an oval: 0.75 by 0.5 of the flat width goes round about twice the flat width (for the kitchen bag, about 1,207 mm against 1,220 mm). The length loses the tie-off at the top and the rounding at the bottom, so about three quarters of it stands. All four ratios are guesses to check against photos or a real bag.

Film thickness is recorded but is not a size in the spec: the model is one closed surface, so the film has no modeled thickness.

## Era

The polyethylene garbage bag was invented in Canada around 1950, first for a hospital, and the business was bought by Union Carbide, which sold Glad bags for home use from the late 1960s (E, F). The spec's era starts there. Drawstring bags came later; when is unchecked.

## Sources

- A. Safeway, "Trash Bag Size Chart: What Size Do You Need, and What Does Mil Mean?": https://www.safeway.com/shopping-guides/paper-cleaning-and-home/trash-bag-size-chart-what-size-do-you-need-and-what-does-mil-mean-6lbvad
- B. Uline, how to measure a poly bag, and its drum liner listing (32 to 33 gal, 33 × 39 to 40 in): https://www.uline.com/customerservice/uline_faq_ans?faq_id=127
- C. Go Foodservice, trash can and liner sizing guide (width is half the rim's distance round): https://www.gofoodservice.com/guides/trash-can-and-liner-sizing-guide
- D. Retailer listings of 42 gal, 3 mil contractor bags, 33 × 48 in, for example: https://www.homedepot.com/p/322078841
- E. Wikipedia, Harry Wasylyk: https://en.wikipedia.org/wiki/Harry_Wasylyk
- F. CBC, "Canadians invented the garbage bag. Can we solve the mess they made?": https://www.cbc.ca/2017/canadians-invented-the-garbage-bag-can-we-solve-the-mess-they-made-1.4024908

## What writing this taught us

1. **An irregular object's real sizes may not be its shape's sizes.** The only published sizes are of the empty flat bag. The filled shape is worked out from them as ratios, which the check accepts but can't give a range. Moved up to the template's sizes rules, proposed.
2. **The check takes the size class from every anchor, not from the outline.** Here the flat length is longer than the filled bag, so a size that is not an outside size decides the class. It gives the same class this time, but a long flat bag could be pushed up a class. The box had the same hint with its inside sizes. Moved up to map part 3 as a proposal: mark which sizes are outside sizes, or let the class come from those only.
3. **"A few hand-described models" has no field.** The shared lists say an irregular object adds hand-described models, but the template has nowhere to put them. They went in as a pick (lump) and are described in the prose. Moved up to the template as a proposal.
4. **A new recipe: soft lump.** Neither the spun profile nor the folded sheet fits. A squashed sphere gathered into a tied neck, with folds in the normal map, could also cover the sandbag, flour sack, cement bag and bulk sack. Moved up to map part 5, proposed.
5. **Contents are not part of the bag.** What's inside shows only as bulges; spilled trash is the pile builder's work. This keeps one object one lump.
6. **No new materials or damage shapes were needed.** Plastic film, torn, flattened and melted were all on the shared lists already.
7. **The check misread the damage list.** It read the dated note under the shared damage shapes as part of the list, so "melted", the last name, was rejected. The check now reads only the list's own paragraph. A note under any shared list should not change what the check reads.

## Revision, 2026-12-04: format 5

Draft 0.2. No probe report; the owner approved four changes: the format 5 recipe line, the neck outside the filled sizes, lumps named by the moves on the [soft lump](../recipes/soft-lump.md) page, and dropping what that page now holds.

**The neck.** The filled height used to run from the ground to the top of the knot, with the neck inside it. Now the filled sizes measure the body only, as the sandbag's do, and the neck stands above it. Re-derived from the same sources: the flat length still stands at about three quarters, once the rounding under the bottom is taken off. The neck takes 0.15 of that, as before, so the body is 0.6 of the flat length. The bag's whole height is unchanged; only what "filled height" names moved. Width and depth come from the girth, which the neck doesn't touch, so they stay.

A rough volume check for the kitchen bag: a body 412 high, 458 wide and 305 mm deep holds between about 30 L, as an egg shape, and 57 L, as a box. A rounded lump sits between, about 44 L, against the 49 L (13 gal) the bag is sold for; a tied bag holds a little less than its rating. This checks only that the numbers are of the right size. The filled height and the neck stay unchecked estimates.

**Lumps.** Full and round stays the first lump, in its own words: the filled sizes measure it, so it is no move. Lumpy with hard things inside became press out, slumped half full became slump, and overstuffed became overstuff. The recipe's moves carry the shapes the prose used to describe.

**Dropped, now on the recipe page:** wider at the bottom (the widest point), sitting flat where it meets the ground (the ground patch), the gathered folds at the neck (the neck's cone), the open neck folded down with no knot, and the size class taken from the flat sizes, which the check no longer does. The Open question on where lumps sit in the block is settled by the template and the recipe, so it left Open. A new Open item: whether the open mouth, printed as a dark dip, reads from above.

8. **Moving the neck out moved no number in the whole bag.** The body is the old height less the neck. What changed is what the words mean, which matters more than it looks: with "folded under" or an overstuffed bag's short neck, a size that held the neck would have had to change too. Reference only.
9. **The first lump is not a move.** The moves are changes from the filled sizes, so the lump those sizes measure needs words of its own, here "full and round". The recipe page says the first lump is the one the filled sizes measure, but not what to call it. Proposed for the soft lump page, step 3: the first lump keeps a short name of the spec's own, and is never named by a move.
10. **The outline of a standing bag is body plus neck, but the check takes the longest single size.** With the neck outside the filled sizes, a standing contractor bag is about 914 mm tall (731 plus 183), while the check reads 731. It stays medium either way, but a bag near a class edge would be judged short. Proposed for the soft lump page, step 1, and the check: standing, the outline height is the filled height plus the neck.
11. **The knot is written twice, in a way.** The closure pick decides the knot (bow, knotted flaps or twist tie), and the fixed details also list a knot, because the recipe page reads the knot from the parts and details. Kept both. Proposed for the soft lump page: say whether the closure pick makes the knot, so a spec needn't list it.
12. **Dropping what the recipe holds cut the prose by about a tenth; the block stayed the same length.** Most of the shrinking was in the lump descriptions. Reference only.

## Revision 0.3, 2026-12-05: probe report and format 6

Draft 0.3. From the probe report (`field-guide/probes/filled-trash-bag/report.md`, built from draft 0.2) and the rules the owner agreed on 2026-12-05: format 6, ranges that fit at every corner, must-haves that show from the hero angle, and facts in the block.

**The open state** (report suggestion 1, one of the top two). The probe stood the open neck at its full length, with the mouth's floor a bit over halfway down. From the hero angle the front edge hid the floor (29 px seen), and the bag looked like a tied one with a frill. A shallower mouth showed about 16 times as much (475 px). The recipe now builds the open neck folded down round a shallow mouth that shows from the hero angle, so the spec only names the state and says it has no closure. The Open item on whether the mouth reads left. One catch stays open: on black film the printed floor is only a little darker than the film round it (61 against 75 on the probe's 0 to 255 scale, shallow mouth), so on a black bag the rim's shape does most of the work.

**The knot** (suggestion 2, the other top one). The fixed detail `knot` is gone. The closure pick alone decides what closes the neck, and the open state says it has no closure and no knot. This also settles lesson 11.

**Goes together, into the block** (suggestions 3 and 4 of What failed). The contractor bag fixes its closure to knotted, so a builder can't give it a drawstring. The tints now carry the colors, by variant where they differ. The corner switch's phrase says it goes with press out only. Lost on the way: a twist tie on a contractor bag, since a variant can fix a pick to one choice but not narrow it to two. The template half of suggestion 3 is the manager's.

**The corner** (suggestion 6). A new size, `corner reach`, a share of the filled width, at the probe's 0.125 (guess 10); its range is a guess, unchecked. The switch's phrase says where: on the right side (+X) at the widest point, the side the hero angle turns toward, so it shows in the outline. It may pass the filled width. The point is one hard thing inside, like a box corner.

**The range corner** (suggestion 4; the one corner that failed). A bag 965 mm wide and 430 mm long had too little film. Now the flat length is a share of the flat width, from 1.05 to 1.55, so a bag is never wider than it is long. Worked by hand with the probe's own fit rules: from the middle of the bottom to the top of the neck the film needs half the filled depth (0.25 of the width) plus the filled height and the neck (0.75 of the length), so it fits whenever the length is at least the width. The probe's two other rules, a bag taller than deep and a knot narrower than the neck is tall, need only 0.83 and 0.5 of the width, so they hold too.

| Flat width | Length share | Flat length | Filled height × width × depth | Neck | Film needed |
|---|---|---|---|---|---|
| 430 | 1.05 | 452 | 271 × 322 × 215 | 68 | 446 |
| 430 | 1.55 | 666 | 400 × 322 × 215 | 100 | 607 |
| 965 | 1.05 | 1013 | 608 × 724 × 482 | 152 | 1001 |
| 965 | 1.55 | 1496 | 897 × 724 × 482 | 224 | 1363 |

The shares come from the sources: 686 / 610 = 1.125 for the kitchen bag (A), 991 / 838 = 1.183 for the large bag (B) and 1219 / 838 = 1.455 for the contractor bag (D). The top, 1.55, keeps the old longest bag: a 38 × 58 in drum liner is about 1.53 (unchecked, general knowledge). The bottom, 1.05, is a small wastebasket liner of about 17 × 18 in (unchecked) and leaves a margin over the fit limit of 1.0. The flat length's reach is about what it was, 452 to 1496 mm against 430 to 1470.

**Smooth against the third must-have** (suggestion 7). The default bag showed folds and no shapes, and press out read only as lumpy. Decided: the first lump stays smooth, the shapes of what's inside belong to press out, and must-have 3 is now the folds, which read on black film in the probe.

**Format 6 defaults.** The first lump is full and round, as before. The closure's first choice is now the drawstring bow: the probe found a red bow on black film the clearest detail of all. Knotted, the probe's own default (guess 14), comes second and is the contractor bag's only one. The corner switch starts off, so the default bag has none. Black film is the first color named (guess 13). No angle sizes and no `without` were needed.

**Damage.** How far each goes is now in the shared lists, so the spec says only where and what keeps each readable: torn low on the front right, ragged rather than cut; flattened with the neck lying toward the front; melted with the neck still standing. The probe found flattened and melted read as dark puddles.

**Skipped from the report:** suggestion 5, where the neck starts and what it includes, which the recipe now answers (step 4); 8, how far flattened and melted go, now in the shared lists' damage table; 9 and 10, whether probes read recipe pages, for the probe rules; and every item under For the probe tools.

13. **A range that ends at another size can still allow a bag nobody makes.** The report offered "the width's top is the length". That fixes the film, but lets a 1470 mm square bag through. A share with a range keeps both the fit and the real proportions. Proposed for the soft lump page, step 1: the flat length is a share of the flat width, at least about 1 for a standing bag and about 1.7 for a lying one (the sandbag's numbers), so the film reaches.
14. **A variant can fix a pick to one choice, but not narrow it to two.** The contractor bag lost its twist tie for it. Proposed for the template: a variant may list the choices it allows, like `closure: knotted or twist tie`.
15. **The recipe and the shared lists disagree on melted.** The recipe's step 7 gives melted "beaded holes"; the shared damage table says "no holes". This spec doesn't need holes, so it stays out of the clash, but the sandbag needs them. Proposed for the soft lump page: drop the holes there, or let the table say a filled sack differs.
16. **Tints can say their colors, by variant where they differ,** as phrases like the bottle cap's. Probes 13 and 16 guessed colors because the old block named only the zones. Proposed for the template: a tint's phrase names its usual colors.
17. **A switch that works with one pick choice only** says so in its phrase. It could have been a lump choice instead ("press out with a corner"), but the recipe reads a corner as a switch. Reference only.
18. **On black film, printing an opening adds little.** The inside of a black bag is already dark, so the mouth reads by its shape, the folded-down rim. On light film the print makes it. Proposed for the soft lump page, step 4: the open neck's rim must read on its own.

Format 7, 2026-12-05: tints as picks, film and tie as the old tints said; which film colors go with which bag is a comment, since a variant can't fix a tint. The contractor bag now has `without: [drawstring tied in a bow]` in place of `closure: knotted`, so it is knotted by default and can take a twist tie, which settles lesson 14 and its Open item.

## Revision 0.4, 2026-12-06: the second probe

Draft 0.4. From the second probe (`field-guide/probes/filled-trash-bag/report.md`, built from draft 0.3, every check passing) and the answers the owner agreed on 2026-12-06.

| Change | What the spec now says |
|---|---|
| Film colors by variant (suggestion 4; agreed: a variant may set its own colors) | The comment became each variant's `tints`: the kitchen bag black, white or gray, the large bag black or dark green, the contractor bag black. The object's `film` line keeps every color any bag has, as the materials line keeps every material. The contractor bag being black only is what the old comment implied; unchecked |
| Where the corner reach is measured (suggestion 1, finding 1) | From the filled width, the first lump's side, not from the surface. With press out the surface at +X is dented in, so a reach measured from it passed the filled width by 39 mm instead of 57. Now the point always passes the filled width by the corner reach, so the size a slider sets is the size the outline gains |
| The tie or knot counts apart (suggestion 3; agreed, now in the shared lists) | Nothing in the block. Exceptions says the knotted contractor bag may now come in under medium's lowest count, which needs no exception, since a range's bottom is a guide (agreed) |
| The open mouth on black film (finding 3) | Taken off the Open list: the probe found the folded-down rim reads, so the print adding little doesn't matter |
| Open | New: whether the corner shows from the hero angle; the probe found it barely did at the old base |

**Went to the soft lump page,** proposed 2026-12-06: what `neck` measures on an open bag, and that a wide mouth takes the body's sides (suggestion 2, finding 2); two thirds of the footprint read across (suggestion 5); the gather from a third of the width to the neck's start at a quarter (suggestion 6); and, agreed, the body steps under rule 6.

**Skipped:** the sheet's overlapping rows, the collar where the neck meets the lump, and the three tool suggestions, all for the probe tools.

19. **A size measured from a surface another pick moves has no fixed size.** The corner reach was "out from where the corner sits", and press out moves that spot. Measuring from a size, the filled width, keeps it the same on every lump. Goes to: the template's rules for sizes, proposed: a size measures from another size or a fixed point, never from a surface a pick can move.
20. **An object's tint line is every color, and each variant narrows it.** With variant colors, the object's own line could have been only the default variant's colors, with other variants adding theirs. Kept as the union, so the texture panel for the object still offers every color, as the materials line lists every material; the default variant, the kitchen bag, then sets its own too, so it is no longer `{}`. Goes to: the template's tints rule, proposed: say whether the object's line is the union or the default's.
21. **Counting the closure apart can drop the smallest build under its class.** The knot was part of the contractor bag's 322 triangles; without it the bag may fall under 300. The agreed guide-floor rule covers it, so no spec needs an exception for this. Goes to: this file only.

## Revision 0.5, 2026-12-06: the lighter rebuild

Draft 0.5. From the quick check on draft 0.4 (`field-guide/probes/filled-trash-bag/report.md`, its last section) and the fix the owner agreed on 2026-12-06. Every change in 0.4 landed. The open bag's rim, built from the recipe's "the rest hangs outside as the rim" with the probe's guess 29, hung straight down 0.72 of the neck outside the gather, a little wider than the body, and read as a stiff collar.

| Change | What the spec now says |
|---|---|
| How the open rim hangs (new finding 2, guess 29) | The open state's phrase: the rim lies close against the gather and follows it down in soft, uneven folds, not standing off it like a collar. Its length is still the recipe's: the neck's film less the quarter that stands |
| The kitchen bag's first step down under 300 (new finding 1) | Nothing: the shared lists' rule allows it |

22. **"Hangs outside" reads as hanging free.** Film folded over a gather lies on it; the recipe's words let a builder hold it off like a collar. Only the trash bag has an open state, so the fix stays in its phrase. Suggested for the soft lump page's open state, not written, if a second open bag comes: a folded-down rim lies on the gather. Proposed.

## Revision 0.6, 2026-12-24: medium starts at 200

Medium's triangle range now starts at 200, not 300 (agreed by the owner, [shared lists](../shared-lists.md#size-classes)). So the knotted contractor bag, 322 triangles with a knot of at most 100, stays inside the range without its knot, and the spec's Exceptions no longer says it comes in under. No size, pick or part changed.
