# Cardboard box: reference

Background for the spec in [cardboard-box.md](cardboard-box.md), which is the spec. Research, sources, reasons and lessons from writing it on 2026-12-04. Nothing here needs reading to build a box. Words are defined in [words.md](../../../docs/words.md).

Everything here is proposed.

## Why this object

It was picked to test an object with no standard size. Boxes come in hundreds of sizes and printed designs, so the question was how much of that variety is shape. The answer: one box style covers most of it, sizes are ranges, and printed designs are labels. The box trade's own style codes gave the anchor.

## The box style

The box trade names its styles with codes. FEFCO 0201, called a regular slotted container (RSC) in the US, is the commonest: a tube of board closed by four flaps at each end, with the outer flaps each half the box's width so they meet in the middle. The spec covers only this style. Other styles in the same code book, such as die-cut mailers (04xx) and trays with lids (03xx), would be other objects.

## Sizes

Box sizes are measured inside the box, length by width by height, as the trade does (B). The longest outside side is a few millimeters more, which doesn't change any size class.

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

## Sources

- A. FEFCO Codes of Designs: https://www.fefco.org/sites/default/files/documents/FEFCO_Codes_of_Designs.pdf
- B. Fibre Box Association, box styles basics: https://www.iopp.org/files/Fibrebox_Association_Box-Styles_Basics.pdf
- C. U-Haul, "Buying Boxes for Moving: A Complete Guide": https://www.uhaul.com/Tips/Packing/Buying-Boxes-for-Moving-A-Complete-Guide-26929
- D. A retailer listing of a single-wall B-flute 0201 box: https://www.renubox.com/p/0201-305x215x200mm-b-bruin-nieuw/
- E. Flute thickness, from a packaging trade guide: https://www.gwp.co.uk/guides/corrugated-board-grades-explained/

## What writing this taught us

1. **Most variety isn't shape.** Paint a hundred boxes plain gray and few shapes are left. Printed art is labels, board color is a tint, sizes are ranges. Moved up to [words.md](../../../docs/words.md) as the gray test, proposed.
2. **One object can span size classes.** A shipping box is medium; an appliance box is large. The check already works out each variant's class, so budgets follow the variant, not the object.
3. **Wet cardboard changes shape.** Sagging was listed as aging, but it bends the box, so it is damage. Sagged was added to the shared damage shapes.
4. **States are more than sealed and opened.** A box is taped shut, open, or broken down flat. The template's "each variant" line was widened to any list of states.
5. **Real sizes can be inside sizes.** The trade measures boxes inside. The spec says so on the sizes line; the reference says where every size is measured.
