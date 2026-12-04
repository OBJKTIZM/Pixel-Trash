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
| Filled height | 0.75 of the flat length | Full bag standing, ground to the top of the knot | unchecked, estimated | Worked out below |
| Neck | 0.15 of the flat length | From where the folds gather to the knot | unchecked, estimated | Worked out below |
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
