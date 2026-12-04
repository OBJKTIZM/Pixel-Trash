# Paint can: reference

Background for the spec in [paint-can.md](paint-can.md), which is the spec. Research, sources, reasons and lessons from writing it on 2026-12-04, in manager mode. Nothing here needs reading to build a paint can. Words are defined in [words.md](../../../docs/words.md).

Everything here is proposed.

## Why this object

It was picked to test breadth: the first object from the Containers group, on a recipe that already exists. The spun profile carries the drink can and the beer bottle; the question was whether it carries a third object from another group with nothing new.

The answer, in short: it does. The paint can is a cylinder with a seam at each end and a lid on top, like the drink can's steel variants. What the block found harder was a proportion that holds across sizes, the triangle cost of a wire handle, and two small gaps in the shared lists' wording.

By the gray test it is its own object: painted gray, nobody calls it a drink can or a bucket. It is squat, its lid is nearly as wide as the body, and the gallon has a bail. A five-gallon bucket is a separate object in objects.md (Containers > Crates).

## Sizes

All sizes in mm, rounded to 1 mm. Can makers name sizes in inches and sixteenths, diameter first: 610 × 708 is 6 10/16 by 7 8/16 inches (A). In can-making, the diameter in these names is taken across the seams, the widest point; that convention is general knowledge, not read from an opened source, so where each size is measured is marked as it was read.

| Size | Value | Where measured | Status | Source |
|---|---|---|---|---|
| Gallon diameter | 6.6 in, 168 | "Diameter", read as across the seams, by the can-size name 610 | proposed; measuring point from the naming convention | A |
| Gallon height | 7.49 in, 190 | Overall, can size 708 | proposed | A |
| Gallon height to diameter | 1.13 | 190 over 168 | proposed | Worked out from A |
| Height to diameter, range | 1.0 to 1.2 | Height over diameter, across the cans found: 1.13 and 1.155 (A), 1.15 (C, D), 1.17 (G), 1.04 (a Basco gallon, 7 1/8 × 6 7/8 in, search summary only) | proposed; the ends are rounded out from these | A, C, D, G |
| Tall gallon | 6.6 × 7.65 in, 168 × 194 | As above, can size 610 × 710.5 | proposed; not a variant (see below) | A |
| Gallon, another maker | 6 5/8 × 7 3/4 in, 168 × 197 | "Overall" | unchecked, search summary only | G |
| Gallon lid | 6.2 in, 157 | "Lid (Diameter)", across the lid's edge | proposed | B |
| Gallon lid to diameter | 0.935 | 157 over 168 | proposed | Worked out from A and B |
| Gallon opening | 5.53 in, 140; 0.84 of the diameter | The hole in the ring the lid plugs into | unchecked, search summary of B's spec sheet only | B |
| Gallon height, spec sheet | 7.65 in | "Total height" | unchecked, search summary only; it may be the taller can | B |
| Quart | 4.183 × 4.804 in, 106 × 122 | "Diameter" and "Height", point not stated | unchecked, measuring point unclear | C |
| Quart, by can size | 404 × 414, 108 × 124 | Can-size name, across the seams | unchecked, search summary only | D |
| Seam width | 2 | How far each seam stands out from the body | unchecked, estimated | Half the gap between C and D is 1; real seams look wider in photos |
| Seam height | 3 | The rolled seam, bottom edge to top | unchecked, estimated | General knowledge of double seams |
| Lid below seam | 2 | The lid's edge below the top seam's top | unchecked, estimated | Photos |
| Ear width and depth | 22 and 6 | Across the ear, and how far it stands out | unchecked, estimated | Photos |
| Bail wire | 3 | Wire thickness | unchecked, estimated | Photos |
| Grip | 76 long, 19 across | The tube round the bail | unchecked, estimated | Photos |

**The quart in the spec** takes 108 across, from the can-size name, so it is measured at the same point as the gallon. Its height then comes out at 122 from the gallon's proportion, which matches C. Both the quart's sources are unchecked.

**Pint and half pint.** No source with sizes could be opened. The diameter's range (65 to 175) covers them for now, and the proportion holds them near square. Best next source: a can maker's size sheet, like Mauser Packaging's metal paint can sheet (D), whose link was dead.

**The taller gallon** (610 × 710.5) is 4 mm taller than the standard, which is about 2% and hard to see at arm's length. Source A says makers are "starting to standardize" on it. It is left out as a variant; if it becomes the common gallon, the height ratio moves from 1.13 to 1.155.

## Era

The friction-top can, a lid pressed into a ring, was patented for the American Can Company in 1905 (E). When paint cans took it up, and when the bail and ears came in, is not sourced: the era's start, about 1905, is unchecked. Plastic paint cans exist today (F) but are left out; see the spec's Open.

## Finish

Paint cans come two ways. Plain cans are bare tinplate (B), with a paper label. Store-brand cans are printed all over the body. The shared lists' Finishes have plated as "chrome or zinc", which fits tinplate in how it ages, and printed steel ages like paint, so the spec picks plated or painted.

## Sources

- A. The Compliance Center, "A tale of two paint cans" (610 × 708 as about 6.6 × 7.490 in; 610 × 710.5 as 6.6 × 7.65 in): https://www.thecompliancecenter.com/help-center/articles/a-tale-of-two-paint-cans/
- B. Uline, Unlined Metal Paint Can with Lid, 1 Gallon, S-7342 (lid diameter 6.2 in; tin-plated steel; mallet to close): https://uline.com/product/detail/S-7342. Its spec sheet, https://img.uline.com/is/content/uline/RS-7342pdf, opened but its text couldn't be read. **Best next source** for the opening and the height.
- C. Container and Packaging, 1 Quart Silver Uncoated Steel Round Paint Can, C055 (diameter 4.183 in, height 4.804 in): https://www.containerandpackaging.com/products/round-steel-can/C055
- D. Mauser Packaging, metal paint can sheet (quart 404 × 414). Read only as a search summary; the PDF link was dead.
- E. US patent 795,126, Friction-top can, American Can Co., filed 1904, patented July 18, 1905: https://patents.google.com/patent/US795126
- F. The Cary Company, "Paint can sizes" (capacities; a bail that swings freely on larger cans; plastic cans of polypropylene): https://www.thecarycompany.com/insights/articles/paint-can-sizes-all-standard-non-standard-sizes
- G. Polar-Tech HAZ1026 paint can, 1 gallon, on Zoro. Read only as a search summary.

## What writing this taught us

1. **The spun profile carries a third object, from another group, with nothing new.** A plug lid in a ring is the same "lid on top" choice as the drink can's, and seams at both ends are the drink can's steel variants. For map part 5: the spun profile now carries three objects (can, bottle, paint can). Note only.
2. **A share needs a range, a second time.** Paint cans are nearly as tall as wide at every size, so height is a share of the diameter, as the template asks when ranges must fit at every corner. But a share can't have a range, so the generator can't make a slightly taller or squatter can. The beer bottle hit the same gap; the map said it waits for a second spec, and this is it. For the template and map part 3: let a share have a range. Agreed 2026-12-04 as format 4; the spec's height now takes a range from the cans found.
3. **A wire handle on a small object breaks the small budget.** The bail, a thin loop with a grip, costs about as many triangles as the can, and an opened can adds its inside and a loose lid. The spec asks for 400. Buckets, pails and camp lanterns will meet the same. For the shared lists, size classes: a note that a thin wire handle may add about 100 triangles to its class's top.
4. **Tin is a plating the Finishes don't name.** Plated reads "chrome or zinc"; tinplate ages the same way. Printed steel, as on a store-brand can, ages like paint. For the shared lists, Finishes: "chrome, zinc or tin", and "printed counts as painted", as powder coat already does.
5. **Dried contents fit as a pick.** Paint left inside an opened can doesn't pour and isn't an object, so it is neither the damaged model's nor the pile builder's. A pick of a few words carried it. For map part 3, next to the rule on poured contents: solid leftovers inside an opened container are a pick. Proposed, since it is the first.
6. **A moving part's rest position can stand in for a state.** The bail moves but stays on, so by words.md its positions are states. A can on the ground always has its bail down, so the spec gives that one position and leaves standing up open, rather than doubling every state. Note only, unless a scene needs a carried can.
7. **A damage can imply a state.** A crushed paint can has burst its lid off. Goes together carries it, so nothing moves up.
8. **The default variant writes nothing.** `gallon: {}` is the object's own sizes, like the hand truck's standard 50 in. The template's rule that a variant needs something of its own reads as if this breaks it. For the template: say the default variant is exempt.
9. **The template shows no example of a budget exception.** The spec writes `triangles: [100, 400]`; the check accepts any exception. For the template: one example line, so specs write it the same way.

Format 5, 2026-12-04: recipe line in fixed words.
