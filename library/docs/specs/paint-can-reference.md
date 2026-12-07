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

## Revision from the probe, 2026-12-05

The Field Guide's probe built draft 0.2 (`field-guide/probes/paint-can/report.md`): gallon and quart, sealed and opened, crushed from the side. 384 of its 1,024 range corners couldn't be built, the paint left didn't show, and the bail was mostly guessed. Draft 0.3 moves to format 6 and takes the report's items aimed at the spec.

**The range corners, one by one.**

| Corner | Why it broke | Now |
|---|---|---|
| Lid on a narrow can (256 corners) | The lid was a share (0.935) but the seams fixed millimetres: under about 92 mm with a 3 mm seam, the seams took more than the lid left | Seam width is a share, 0.006 to 0.018 (1 to 3 mm on the gallon, the old range). The space inside the top seam is at least 0.964 of the diameter, always wider than the lid |
| Grip on a small can (256) | A 100 mm grip on a 65 mm can | Grip length 0.36 to 0.55 of the diameter (60 to 92 mm on the gallon), always shorter than the bail's run across the front. Grip diameter is a share too, 0.09 to 0.15, so the smallest grip (6 mm) is still thicker than the thickest wire (4 mm) |
| Ears on a small can | 30 mm ears on a 65 mm can | Ear width, height and depth are shares. Depth, from the body wall, is at least 0.024 against a seam of at most 0.018, so the ears always stand past the seams |
| Bail's rest | Not given | Bail drop, 0.5 of the diameter. With the ears just under the top seam (about 0.85 of the diameter up on the squattest, smallest can), the bail's middle rests about 0.35 up, well above the bottom seam |
| The band | 3.5 mm on the gallon, 1.5 on the quart | Half of (0.065 less two seam widths) of the diameter: 1.4 to 2.7% of the diameter. Under 2 mm on cans under about 100 mm, where it goes in the texture by the shared thin-part rule. Not a corner failure, so no size: a sum would be needed to hold it at 2 mm |
| Lid groove depth | New | 4 to 8 mm, in a can at least 65 mm tall |
| Paint left at every height | Hidden at tilt 30 | At tilt 60 the view reaches 1.73 × 0.84 = 1.45 times the diameter down, past the tallest can's floor (1.2) |

Seam height (2 to 4), lid below seam (0 to 4) and bail wire (2 to 4) stay in millimetres: a rolled seam and a wire don't grow with the can. None of them meets another size at any corner.

**The other report items.**

| # | Suggestion | Done |
|---|---|---|
| 1 | Seam and grip as shares | Done, above |
| 2 | The bail | Bent to follow the can, lying across the front, its middle resting on the body at the bail drop. The probe's five straight pieces were its guess; the spec doesn't fix the pieces |
| 3 | Ears and diameter | Six-sided plates, the probe's guess; height a share; depth from the body wall. The diameter's comment says ears and bail stand past it |
| 4 | Grip on the quart | The quart's `without` drops the grip and every bail, ear and grip size (format 6) |
| 5 | Hero angle | Stored: turn 20, tilt 60, like the drink can. Checked above for the paint left, and in the prose for the must-haves |
| 6 | The opened lid | Gone from the model; a lid nearby is the scene's, as with the bottle's cap. Its groove depth is a size |
| 7 | Band, groove, inside wall | The band is a fixed detail, level with the lid; the groove is printed; the inside wall drops from the opening's edge, the ledge under the band left out (the probe's count shows it would break 400) |
| 8 | Plated against painted, clean | In the label background's tint: a paper label stopping short of each seam, or print up to the seams |
| 9 | The triangle reason | The probe's count: about 100 for bail, grip and ears on a can of about 216 |
| 10, 11, 12 | Pivot, defaults, recipe page for probes | Settled in map part 3 (pivot measured at rest) and the template (format 6); the probe rules are not this spec's |

**What the revision taught us** (proposed; the manager moves them):

10. **On a can, almost every size is a share of the diameter.** Only what is made of the same sheet or wire at any size, the seam's height and the wire, stays in millimetres. Goes to: the spun profile recipe, step 1, as a note beside the drink can's rim lesson.
11. **A minimum width can't be held by shares alone.** The band stays over 2 mm only if a sum is allowed; instead the thin-part rule takes over on small cans. Fine, as long as the must-have still reads as a printed ring. Goes to: this file only, unless a third spec meets it.
12. **A stored hero angle can serve a pick, not only a must-have.** The paint left is a pick, yet it was invisible at the default angle; tilt 60 shows it and keeps the must-haves. Goes to: the template's exceptions line, as an example reason.
13. **A loose part's own sizes matter once it is off.** The lid's groove only shows when the lid lies apart, so it needed a size the sealed can never shows. Goes to: this file only.

Format 7, 2026-12-05: tints as picks. Unchecked, guessed: the label background white and the paint white.

## Revision for outline editing, 2026-12-06

From `field-guide/probes/points.md` (item 5) and the owner's go-ahead on 2026-12-06. Draft 0.4.

The Shape prose listed the six rings since draft 0.1, but as edges described in passing ("its upper edge", "the body's bottom just inside it"), so the probe gave them its own names, after the seams. The prose now names each ring the way the drink can and beer bottle do, part then edge, with the probe's names kept: the bottom seam's bottom, the bottom seam's top, the body's bottom, the body's top, the top seam's bottom and the top seam's top. `bottom seam`, `top seam` and `body` are the spec's own words, the first two its fixed details. It also says which size places each ring, so the outline editor's drag follows a named size: the diameter for the four seam rings, the seam width for the two body rings, the seam height and the height for the heights. All four have ranges, so every ring can be dragged. No block change.

14. **A ring's name should read as a name.** A list like "its upper edge, the body's bottom just inside it" places each ring but gives a builder no name to carry. Writing each as part then edge, the same way every spun profile does, gives the outline points their ids. Goes to: the spun profile recipe, Which fields it reads, beside `rings`.

## Revision from the second probe, 2026-12-06

From the second probe (`field-guide/probes/paint-can/report.md`, its findings and suggestions 1 to 5) and the spec manager's list, with the owner's go-ahead on 2026-12-06. Draft 0.5. Suggestion 6 went to the shared lists as an agreed rule: small objects are built at 12 sides, and going up skips a step that would pass the top.

| Change | What the spec now says |
|---|---|
| Lid groove depth (finding 1) | `{anchor: 6}`, no range. The groove is printed on a lid in place, and the opened can has no lid, so a slider would change nothing on the can. The anchor stays for a lid the scene lays apart; the prose says why |
| Label margin (guess 15) | A new size, `{ratio: 0.036, of: diameter}`: a plated can's paper label stops this far short of each seam, 6 mm on the gallon (the probe's guess), about 4 mm on the quart. A share, so small cans keep a margin in step. Unchecked |
| Bail drop (guess 9) | Measured from the ears' middle, where the wire hooks, down to the wire's middle line at the bail's lowest point, as the probe built it |
| The bail's straight middle (guess 9) | The grip length, with or without the grip, as the probe built it |
| The ears (guess 7) | Flat edges top and bottom, so the top lies flat against the top seam; corners front and back; the wire hooks through the middle. Unchecked |
| Tints (finding 2) | `label background: blue or red or white`, blue first. White label, white paint and bare tin were all near one tone; blue stands apart from both. Paint stays white, the commonest house paint |
| Ring ids | Kept: the probes' ids (`bottom seam bottom` to `top seam top`) follow the names one to one |

The block is 68 lines.

15. **A size with nothing to show needs no range.** The groove depth had one, but no model of the can shows it. A range is for a change someone can see. Goes to: the template's sizes rule, as a note.
16. **Default tints must stand apart from the bare material and from each other.** White on white on tin made a can that read as one tone. Goes to: the template's Tints rule.
