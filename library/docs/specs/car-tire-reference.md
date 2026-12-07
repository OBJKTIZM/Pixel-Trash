# Car tire: reference

Background for the one-page spec in [car-tire.md](car-tire.md), which is the spec. Research, sources, reasons and lessons from writing it on 2026-12-07, in manager mode, in the first wave of specs on the slimmer rules. Words are defined in [words.md](../../../docs/words.md).

## Why this object

The car tire is the junkyard's commonest single object and a symbol of the setting: heaped, burned, floating in ditches, stacked into walls. It is in [objects.md](../objects.md) under Vehicles, Wheels. It is the tire alone; the steel rim, alloy rim and wheel with tire are their own objects there. It tests how far the spun profile stretches: a ring with a hole through it, sidewalls that bulge, and tread that can't be in the mesh.

**Gray test.** A truck tire, tractor tire, motorcycle tire and bicycle tire stay their own objects in objects.md: painted gray, a tractor's lugs, a motorcycle's round crown and a bicycle's thin round section still read as something else. Passenger, SUV, light truck, space saver and bias ply tires don't: they are one black ring at different sizes and treads, so they are variants here.

**Complexity and recipe.** Single shape: sizes inside ranges, a tread pick and a whitewall. Spun profile, turned round the axle; no top word fits (lesson 1).

## Sizes

How to read a code is in the spec's Shape. Inches are converted at 25.4 mm. The listings give section width and overall diameter as measured on the tire's measuring rim, inflated; a loose tire is close to that, since it is stiff enough to hold its shape.

| Size | Value | Where measured | Status | Source |
|---|---|---|---|---|
| Passenger 205/55R16, outer diameter | 25.0 in (635 mm); 25.1 in (638 mm) | Overall, across the tread | proposed; anchor 635 | B, A |
| Passenger, by the code | 632 mm | Worked out: 406.4 + 2 × 0.55 × 205 | nominal | C |
| Passenger, section width | 8.40 in (213 mm); 8.5 (216 mm) | Sidewall to sidewall, at the bulge | proposed; share 0.34 gives 216 | B, A |
| Passenger, hole | 16 in (406 mm) | Bead seat, the rim size | proposed | C |
| Passenger, measured rim width | 6.5 in (165 mm), range 5.5 to 7.5 in | The rim the tire is measured on | proposed; bead width share 0.77 | A |
| Passenger, tread depth new | 11/32 in (8.7 mm) | Groove depth | proposed; anchor 9 | B, A |
| Tread width | 0.78 of the section width | Edge to edge of the flat band | unchecked estimate: one search summary gives 8.3 in on a 265/70R17 (0.78), one review 9 in on a 285/75R16 (0.8) | D, E |
| Light truck LT285/75R16, outer diameter | 32.8 in (833 mm) | Overall | proposed | E |
| Light truck, section width | 11.3 in (287 mm) | At the bulge | proposed; share 0.34 | E |
| Light truck, measured rim | 8 in (203 mm), range 7.5 to 9 in | Rim width | proposed; bead share 0.71 | E |
| Light truck, tread depth | 15/32 in (11.9 mm) | Groove depth | proposed; 12 | E |
| SUV and pickup 265/70R17, outer diameter | 31.8 in (808 mm) | Overall | unchecked, search summary only | D |
| SUV and pickup, section width | 10.7 in (272 mm) | At the bulge | unchecked, search summary only | D |
| SUV and pickup, tread depth | 15/32 in (11.9 mm) | Groove depth | unchecked, search summary only | D |
| Space saver T125/70R16, outer diameter | 22.9 in (582 mm) | Overall | proposed | F |
| Space saver, section width | 5.2 in (132 mm) | At the bulge | proposed; share 0.23 | F |
| Space saver, measured rim | 4 in (102 mm), range 3 to 4.5 in | Rim width | proposed; bead share 0.77, the object's | F |
| Space saver, tread depth | 5/32 in (4.0 mm) | Groove depth | proposed | F |
| Bias ply F78-14, outer diameter | 27.06 in (687 mm) | Overall | unchecked, search summary only (the listing refused) | G |
| Bias ply, section width | 7.90 in (201 mm) | At the bulge | unchecked, as above | G |
| Bias ply, tread width | 5.25 in (133 mm), 0.66 of the section width | Across the tread | unchecked, as above | G |
| Bias ply, whitewall | 2 3/8 in (60 mm) wide | Across the white band | unchecked, as above; the spec's band of 0.4 of the sidewall is near it | G |
| Worn bald | 2/32 in (1.6 mm) | Groove depth, the common legal least | unchecked, general knowledge | — |
| Bead face, wall thickness, where the bulge sits, lettering and whitewall places | 20 mm; 10 mm and 20 mm; halfway out; shares in the spec | — | unchecked estimates | — |
| Eras | Pneumatic car tires from about 1900; radials common on US cars from the 1970s; space savers from about the 1980s; whitewalls fading by about 1990 | — | unchecked, general knowledge | — |

**Ranges.** The passenger's outer diameter runs from a 1970s small car's 155/80R13 (about 578 mm) and a 12 in micro car's (about 510 to 540) to a 275/40R20 (about 728). The shares cover a narrow 155/70R19 (width about 0.22 of the outer diameter, hole 0.69) to a wide low 305/30R20 (0.45, 0.73), and a 13 in hole at 0.57. The ranges were tried at their corners by working the code backwards: a 540 mm tire with a 0.72 hole and 0.42 width is a wide low tire on a 15 in hole; a 730 mm tire with a 0.56 hole and 0.24 width is a tall narrow one on 16 in, like an old light truck's; both read as tires. Each variant gives its own outer diameter range and shares, since a light truck's tall sidewall at a passenger's width share would come out taller than wide.

## Sources

- A. Pirelli Cinturato P7 205/55R16 91W listing: https://www.tires-easy.com/205-55-16/pirelli-tires/cinturato-p7/tirecode/2041500 (opened 2026-12-07; overall 25.1, section 8.5, measured rim 6.5, rim range 5.5 to 7.5, tread depth 11.0, units only in the table header)
- B. Yokohama Avid Ascend LX 205/55R16 91H: https://www.kaltire.com/en/tires/avid-ascend-lx/338387.html (opened 2026-12-07; overall 25 in, section 8.40 in, tread 11/32 in)
- C. Tire code, Wikipedia: https://en.wikipedia.org/wiki/Tire_code (opened 2026-12-07; how the metric code reads, the P, LT and T prefixes; the overall diameter formula came only from a summary of the page)
- D. Search summaries of 265/70R17 listings at tires-easy.com and kaltire.com, like https://www.kaltire.com/en/tires/geolandar-ht-g056/284540.html (not opened; overall 31.8 in, section 10.7 in, tread 15/32 in, and one tread width of 8.3 in on a Yokohama G015)
- E. BFGoodrich All-Terrain T/A KO2 LT285/75R16: https://tiresize.com/tires/BFGoodrich/All-Terrain-TA-KO2-285-75R16.htm (opened 2026-12-07; overall 32.8 in, width 11.3 in, measured rim 8 in, range 7.5 to 9 in, tread 15/32 in; a reader's review gives the tread width as 9 in)
- F. Continental sContact T125/70R16: https://tiresize.com/tires/Continental/sContact-125-70R16.htm (opened 2026-12-07; overall 22.9 in, width 5.2 in, measured rim 4 in, range 3 to 4.5 in, tread 5/32 in)
- G. Coker Classic F78-14 wide whitewall: https://www.jegs.com/i/coker-tire-257-54820-coker-classic-wide-whitewall-bias-ply-tire-f78-14-5-25-x-27-06-14 (refused, 403; figures from a search summary only). Best next source: Coker Tire's own F78-14 page at cokertire.com.
- Best next source for the tread width and the bead faces: a maker's data book, like the Tire and Rim Association yearbook or a maker's PDF spec sheet with tread width, which no opened page gave.

## What writing this taught us

1. **The spun profile needs a ring top.** A tire's profile is a closed loop that never touches the axis, so the spin makes a ring with a hole through it: no lid, no bottom, no open shell. None of the four tops fits. Proposed word: `hole through the middle`, for the tire, inner tube, life ring, tire swing and roll of tape. Goes to the shared lists' Recipes table and the spun profile page, step 3, with a line in step 1 that the profile may close on itself. *(proposed)*
2. **The curve default assumes a profile that runs up the axis.** "Halfway up, three quarters out" bows a tire's sidewall the wrong way, since a sidewall runs across the axis. Read across the tire, "up" along the curve's run and "out" away from the profile's inside, it gives the right bulge and shoulder. Goes to the spun profile's Defaults: say "up" means along the curve between its two rings, and "out" away from the inside of the profile. *(proposed)*
3. **A size code is three nominal numbers whose ranges don't mix.** Written as width, aspect and rim, every corner can't be believable: narrow and low on a big rim is a rubber band. Anchoring the outline and making the code's other numbers shares of it keeps every corner a tire, and the prose says how to read a code. Goes to the spun profile's What the spec writes, beside Shares. *(proposed)*
4. **Burned is a damage shape.** Rubber, wood, cardboard and fabric burn; a burned tire is its steel left behind, bead wires and belt mesh. Melted doesn't fit: rubber doesn't puddle into a skirt. The wood pallet asks for `burned` too. Goes to the shared lists' Damage shapes: what burns goes, what doesn't, like steel, stays and sags; charred lumps cling. *(proposed)*
5. **Deflated needs a rim.** A loose tire holds no air. The shared row already speaks of the rim dropping; it could say so outright, so a tire spec doesn't list it. Goes to the shared lists' Damage shapes, one clause. *(proposed)*
6. **Molded labels are relief, not print.** A tire's lettering is molded in its own rubber, so it is in the normal map in the part's color; so are a glass bottle's embossing and cast iron's letters. The Labels rule says a label on anything opaque is print. Goes to the shared lists' Labels: a molded label is relief in the normal map, written as a label phrase like any other. *(proposed)*
7. **A big round outline needs more sides than its class gives.** Medium gives 12 to 16 sides, but a tire is one round part about 0.6 m across, and at 16 its corners show about 3 pixels at 2 m. Goes to the shared lists' Size classes defaults: a main round part takes the sides of the class its own diameter would fall in, and a round part over about half a meter takes 24. Until then, an exception. *(proposed)*
8. **A variant's own range for an anchor.** The SUV and light truck sit above the passenger's outer diameter range, so they write `{anchor, range}`. The template says a variant gives its own range for a changed share, but not for an anchor. Goes to the template's Variants: a variant may write a size with its own anchor and range, which replace the object's. The check reads the object's range for it anyway: a check bug, in the report. *(proposed)*
9. **Where "wears differently" is written.** The map's part 6 says a spec writes nothing about wear unless its object wears differently, but no field or section says where. This spec puts a short Wear paragraph in Shape. Goes to the template's prose rules. *(proposed)*
10. **Tread finer than the sides stays in the normal map.** Tread blocks repeat about every 30 mm, finer than 24 sides can notch, so even deep all terrain blocks can't change the mesh; darkening the grooves in the color texture keeps them reading at 2 m, where a normal map alone fades. Goes to the spun profile page, step 4, beside flutes and beads. *(proposed)*
11. **A one-color object.** The tint rule wants default colors that stand apart, but a tire is black all over and reads by relief and shape. Goes to the template's Tints: an object of one material and one color is fine; it reads by relief. *(proposed)*
12. **Should this be the one shared tire?** Recommendation: share the profile, not the spec. The car tire's section, two beads, two bulges, two shoulders and a flat tread band, written from the outer diameter with shares, fits every pneumatic tire; only the shares differ (a small wheel's tread band is 0.3 of its width in the tube frame's defaults, a car's 0.78, a bias ply's 0.66). Move it to the spun profile page as a tire section, which the wheel with tire, truck, motorcycle and trailer tires and the shared Wheel row borrow, and point the tube frame's tire-section default at it. The wheel with tire then pairs this spec with a rim by host and guest: the rim's diameter ends where the tire's hole begins. A bicycle tire is its own object, but borrows the section with a round crown and no shoulder. Goes to the spun profile page and the tube frame's Defaults. *(proposed)*
13. **Texture halves when the label faces up.** The recipe gives the top half to the label when it faces up. A tire's lettering faces up but is relief, while the tread band is the straight body and the main pattern; this spec gives the tread the top half. Goes to the spun profile's step 6: when both apply, the main pattern wins. *(proposed)*
14. **The poses rule did its job.** Lying flat is at rest and how the recipe spins, so it is the model; standing on the tread is a pose. The rules already said so, in map part 3. Nothing to move.

## Revision 0.2, 2026-12-07

No probe yet. The spec manager moved lessons 1 to 8, 10, 12 and 13 into the shared docs, and the owner agreed four answers. Draft 0.2 aligns with them:

- The recipe line's `hole through the middle` and the `burned` damage are now shared words, so the check passes.
- The rings now follow the spun profile's tire section. Text the recipe page now holds was dropped: where the bulges sit, how the curve rings bow across the axis, the inside's rings, the tread's normal map and darkened grooves, and the tread taking the top half of the sheet.
- The size-code rule is on the recipe page; the spec keeps only how to read this tire's code.
- `labels` is now false: molded lettering is relief, not a label (shared lists, Labels). The lettering stays a fixed detail, with its tint.
- Burned and deflated now live in the shared Damage shapes, so the Goes together lines on them were dropped.
- The owner's answers: torn covers a sidewall gash, so it is no damage of its own; the light truck's shoulder blocks stay in the normal map; the `sides: 24` exception stays until a probe shows whether it is needed; the lower sidewall shares the upper's spot on the sheet. All four left the Open list.

15. **A spec shrinks when its lessons move up.** Draft 0.2's prose is about a third shorter than 0.1's, with nothing lost to the builder: what the recipe page now says is read there.

## Revision 0.3, 2026-12-07

From the probe report (`field-guide/probes/car-tire/report.md`, probed 2026-12-07 on draft 0.2) and the owner's answers the same day. Nothing failed; the bulge and all terrain read weakly.

- **Sides.** The probe measured 12 to 24 sides at 2 m and 1 m: 16 shows corners, above all on the hole's rim; 24 reads round. The owner kept 24. The triangle count is 864, not the 770 estimated: the inner liner keeps the bulges and shoulders.
- **Hole.** A hole is now measured at its flats (builder notes, being added), so the hole diameter's comment says so. Its value doesn't change: the bead seat is the rim size, and at its flats a rim of the code's size fits, where at the corners it was 3.5 mm too small.
- **Tread pitch.** At about 30 mm, all terrain read as stripes. Each pick now has its pitch, all terrain 45 to 60 mm with wide gaps. The grooves' widths are the probe's guesses, taken on as unchecked estimates.
- **Lettering.** The letters' tops face the tread, as on real tires, which put the front brand upside down from the hero angle. The brand now sits at the back, where it reads upright across the hole, and the size code a quarter turn toward +X. The 1 mm relief is the probe's guess.
- **Whitewall and the shared spot.** The lower sidewall shares the upper's spot, so it can't stay black under a whitewall. Settled by accepting both sides: the whitewall switch now puts a band on each sidewall, and the lettering is on both, as on real tires. The lower strip runs round the other way so its letters aren't mirrored.
- **Burned.** Now all the rubber goes, leaving the bead wires and the steel belt as see-through mesh. The shared row keeps a thick part's outline, but a tire fire burns until only steel is left, and that is how a burned tire is known. The bead bundle (about 8 mm) and belt (about 0.9 of the tread width) are estimates.
- **Torn.** The strip is about one and a half tread depths thick, the tread and the rubber under it. The probe's place for it, from the front toward +X, and the way it hangs are taken on.
- **Bulge.** It stands about 24 mm past the tread's edges on a passenger tire, and reads weakly at 2 m. No size can make it read more without leaving real tires: it is the section width less the tread width, and both are measured. Moving the bulge ring along the sidewall doesn't change how far it stands out, and no share keeps it between the hole and the tread at every corner. So it left the must-haves; the ring and hole, and the tread, are enough.
- **Inner liner.** Its phrase now says it runs from toe to toe, open between them, as the probe guessed. Which inner rings it keeps is for the recipe's tire section (report row 9).

16. **A pattern in the normal map needs its pitch.** A normal map can show a tread only at the scale it repeats; too fine and blocks read as stripes. A spec that picks a pattern gives its pitch. Goes to the spun profile page, step 4, beside tread. *(proposed)*
17. **Burned can take a whole part.** The shared row keeps thick parts' outlines, but some things burn until only what can't burn is left, like a tire. Goes to the shared lists' Burned row: a spec may say all of a material goes. *(proposed)*
18. **Molded lettering facing up has a way up.** The map's rule that a label facing up reads upright from the hero angle holds for molded lettering too, but its tops are fixed by how it is made, so the rule decides where it sits, not which way it turns. Goes to map part 3, Labels facing up. *(proposed)*
19. **A shared spot on a mirrored face runs the other way.** Two faces that mirror each other, like a tire's sidewalls, can share a spot if one's strip runs round the other way, so print on both reads right. Goes to the builder notes, Texture layout and faces. *(proposed)*

## Revision 0.4, 2026-12-07

From the quick check of draft 0.3 at the end of the probe report. Every 0.3 fix held, with no failures; this draft settles the six small points it raised.

- **Lettering band** moves in to 0.25 to 0.55 of the way out, inside the bulge, so the brand's tops no longer curl out of sight at the back from the hero angle.
- **Whitewall** moves out to 0.6 to 0.9, clear of the lettering, so white letters never sit on a white band. On the bias ply's 154 mm sidewall it is about 46 mm wide, near the 60 mm whitewall in the sizes table: unchecked.
- **Torn** stays on at its front end and peels from its +X end, as the probe built it.
- **Highway ribs** get a pitch: the zigzag repeats about every 30 mm, the probe's guess, taken on as an estimate.
- **The lower size code** lands at −X, since the lower strip runs the other way. Accepted: nobody sees both sidewalls at once.
- **Burned** remains take the steel's material, the belt its own see-through one, since no rubber is left. The lumps of char sit on the steel's material.

20. **A damage can change an object's main material.** When a damage burns away all of the main material, what is left takes the material of what stays. The one-material rule assumes the whole object keeps its own. Goes to the shared lists' Burned row, or the builder notes' Damage. *(proposed)*
21. **Print on a face that curves away stays inside the turn.** Relief or print on a sidewall that bulges and curves away is cut off past the bulge when seen from the hero angle. Goes to the spun profile page, beside the tire section, or the shared lists' Labels. *(proposed)*
22. **Bands of print on one part keep apart.** Two zones on one face, like lettering and a whitewall, mustn't overlap, or one hides the other. Goes to the template's Tints, as a line on zones. *(proposed)*
23. **A mirrored strip moves off-center print.** Lesson 19's shared spot puts anything placed a quarter turn round on the opposite side underneath. Goes to the builder notes, with lesson 19. *(proposed)*
