# Cardboard box: reference

Background for the spec in [cardboard-box.md](cardboard-box.md), which is the spec. Research, sources, reasons and lessons from writing it on 2026-12-04, and from revising it the same day after the Field Guide's probe (`field-guide/probes/cardboard-box/report.md`). Nothing here needs reading to build a box. Words are defined in [words.md](../../../docs/words.md).

Everything here is proposed.

## Why this object

It was picked to test an object with no standard size. Boxes come in hundreds of sizes and printed designs, so the question was how much of that variety is shape. The answer: one box style covers most of it, sizes are ranges, and printed designs are labels. The box trade's own style codes gave the anchor.

## The box style

The box trade names its styles with codes. FEFCO 0201, called a regular slotted container (RSC) in the US, is the commonest: a tube of board closed by four flaps at each end, with every flap half the box's outside width, so the outer flaps meet in the middle. The spec covers only this style. Other styles in the same code book, such as die-cut mailers (04xx) and trays with lids (03xx), would be other objects.

## Sizes

Box sizes are measured inside the box, length by width by height, as the trade does (B). The outside is one board more on every wall, and shut, the top and bottom are each two layers of flaps, so the outside is four boards taller (the probe's guess, kept). That is a few millimeters, which doesn't change any size class.

| Size | Value | Where measured | Status | Source |
|---|---|---|---|---|
| Small moving box | 16 3/8 × 12 5/8 × 12 5/8 in (416 × 321 × 321 mm) | Inside | proposed | C |
| Medium moving box | 18 1/8 × 18 × 16 in (460 × 457 × 406 mm) | Inside | proposed | C |
| Large moving box | 18 × 18 × 24 in (457 × 457 × 610 mm) | Inside | proposed | C |
| Extra-large moving box | 24 × 18 × 24 in (610 × 457 × 610 mm) | Inside | proposed | C |
| Small shipping box | 305 × 215 × 200 mm | Inside | proposed | D |
| Appliance box | About 914 × 864 × 1829 mm, for a fridge | Inside | unchecked | None found |
| Board, single wall | B flute about 3 mm, C flute about 4 mm | Board thickness | proposed | E |
| Board, double wall | About 7 mm | Board thickness | proposed, estimated from B plus C | E |
| Packing tape | 48 mm (the 2 in roll) | Tape width | proposed | Common roll width |
| Handle hole | About 89 × 25 mm (3 1/2 × 1 in), a rounded slot | Hole length and height | unchecked, estimate | None found; F has no sizes |
| Handle hole drop | About 64 mm (2 1/2 in), wall's top edge to the hole's top | Outside of the short side | unchecked, from a search summary | F |
| Flap length | Half the outside width | From the fold to the tip | proposed | A (outer flaps meet) |

## Sources

- A. FEFCO Codes of Designs: https://www.fefco.org/sites/default/files/documents/FEFCO_Codes_of_Designs.pdf
- B. Fibre Box Association, box styles basics: https://www.iopp.org/files/Fibrebox_Association_Box-Styles_Basics.pdf
- C. U-Haul, "Buying Boxes for Moving: A Complete Guide": https://www.uhaul.com/Tips/Packing/Buying-Boxes-for-Moving-A-Complete-Guide-26929
- D. A retailer listing of a single-wall B-flute 0201 box: https://www.renubox.com/p/0201-305x215x200mm-b-bruin-nieuw/
- E. Flute thickness, from a packaging trade guide: https://www.gwp.co.uk/guides/corrugated-board-grades-explained/
- F. ASTM D6804, Standard Guide for Hand Hole Design in Corrugated Boxes: https://standards.iteh.ai/catalog/standards/astm/0ea95ca4-5b37-4eb1-9742-05cd51f8977a/astm-d6804-24 (a preview page). Paywalled; only a search summary was read. It gives no standard hole size, leaves 2 to 2 1/2 in above the hole for the tape's end, and shows an RSC with the hole 2 1/2 in below the top. The full text, or a box maker's die drawing, is the best next source.

## What writing this taught us

1. **Most variety isn't shape.** Paint a hundred boxes plain gray and few shapes are left. Printed art is labels, board color is a tint, sizes are ranges. Moved up to [words.md](../../../docs/words.md) as the gray test, proposed.
2. **One object can span size classes.** A shipping box is medium; an appliance box is large. The check already works out each variant's class, so budgets follow the variant, not the object.
3. **Wet cardboard changes shape.** Sagging was listed as aging, but it bends the box, so it is damage. Sagged was added to the shared damage shapes.
4. **States are more than sealed and opened.** A box is taped shut, open, or broken down flat. The template's "each variant" line was widened to any list of states.
5. **Real sizes can be inside sizes.** The trade measures boxes inside. The spec says so on the sizes line; the reference says where every size is measured.

### From the probe, 2026-12-04

The Field Guide built 18 boxes from draft 0.1 and listed 15 guesses. Draft 0.2 answers the six the owner picked: handle holes, the flap gap, the flat sheet, the corrugation, the label and the outside sizes.

6. **A feature on most variants is an object switch, taken away where missing.** Handle holes were in the prose by variant name, so a generator had to know the names. Draft 0.2 had each of five variants add the switch, which repeated one phrase five times. The owner agreed (2026-12-04) to put it back on the object and have the small shipping box take it away with `without`. Its sizes stay on the object, like the range's oven window. For the template: add a feature where most variants have it, proposed.
7. **A ratio of a size the block doesn't hold is a sum.** "Half the width" was half the inside width, so the flaps fell two boards short of meeting. Half the outside width is right, but the outside is a sum, so the flap length moved into the prose. For the template, as an example of sums staying out, proposed.
8. **A must-have has to read at the judging distance.** A 4 mm board edge is about 2 px at 2 m. The corrugation is now a fixed detail, seen up close. Already proposed in map part 3.
9. **A state that changes the outline needs its layout said.** The flat sheet's size is a sum, so the block can't hold it; without fold lines and slots in the prose it built as a plain board. For the template: a state whose shape isn't the box's needs a line under Goes together, proposed.
10. **Labels true needs a place.** Where a label sits is the first thing a builder asks. For the template: when `labels` is true, the prose says where, proposed.
11. **An opening state needs an angle.** Flaps open is now `flaps open at 110 degrees`, measured from shut, past upright as a used box's flaps lean. 110 is a choice from the probe, not a measurement. Already proposed in map part 3.
12. **Probe guesses that read well can be kept.** The front, the flap order, the tape run and the open angle came from the probe's guesses, which built and read at 2 m.


Format 5, 2026-12-04: recipe line in fixed words.
