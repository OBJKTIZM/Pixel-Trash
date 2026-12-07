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

- A. FEFCO Codes of Designs (FEFCO 0201 is the style the spec calls regular slotted): https://www.fefco.org/sites/default/files/documents/FEFCO_Codes_of_Designs.pdf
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

## Revision to format 6, 2026-12-05

From the second probe (`field-guide/probes/cardboard-box/report.md`) and the rules the owner agreed on 2026-12-05. Draft 0.5.

| Change | What the spec now says |
|---|---|
| Recipe line | `{name: folded sheet, style: regular slotted}`, in the style words agreed 2026-12-05. The trade code, FEFCO 0201, stays here and on the recipe page |
| Handle holes (report 1, the 32 broken corners) | The hole's length is a share of the width, 0.195 (89 mm on the medium box), and its height a share of its length, 0.28 (25 mm). A hole can't outgrow its wall: its length plus twice its height is at most 0.45 of the width, inside the recipe's fit rule at every corner. The small moving box sets 0.25 (80 mm) and the appliance box 0.12 (104 mm), so their holes stay hand-sized, inside the old 76 to 114 mm. The drop stays in mm, 51 to 76, so the hole sits under the tape's 50 mm run on every box; a wall too low for drop plus hole leaves the hole out, by the recipe |
| Handle holes as a detail | Format 6 starts switches off, so the holes moved from the switches to the fixed details, and the small shipping box keeps `without: [handle holes]` |
| Tape (report 5 and 7) | The tape switch went: the taped shut state brings the tape, and the recipe says it is printed, runs 50 mm down each wall and stays off open and flat states. Tape is a fixed detail, across each shut end's seam |
| Flap angle | `flap angle: {anchor: 110, range: [95, 160], unit: degrees}`, from shut, and the state is `flaps open at flap angle` |
| Must-haves (report 6) | The glued strip, on a back corner, didn't show from the hero angle, so it is a detail. Must-haves are now the plain brown box with sharp folds, and the seam with its tape or the flaps standing open. The handle hole is a third on the variants that have it |
| Left to the recipe | The long walls one board taller under the long flaps (report 2), the flat sheet's sizes, faces and slots (3, 4), the tape run (5), the glued strip's width and corner (6) and the label frame (8) are on the folded sheet page now, so the spec's prose about the flat sheet and flap length went |

Corner by corner (report: a box 100 mm wide can't take a 114 mm hole): at the narrowest box, 100 mm, the hole is 12 to 25 mm long and 2 to 10 mm tall, a finger slot, so it fits. At the widest, 1,000 mm, it is 120 to 250 mm long and at most 100 mm tall, well inside the wall. At the lowest height, 50 mm, the drop alone (51 mm) passes the wall, so the recipe leaves the hole out, as the probe guessed (guess 7). The other sizes broke no corners in the probe.

Skipped report items: 9 (the thin-part rule) and 11 (how far sagged goes) are settled in the shared lists; 10 (texture layout, wave, fold lines) is on the recipe page.

**What the revision taught us** (proposed; the manager moves them):

13. **A share keeps a hole on its wall, but not hand-sized.** As a share of the width, a handle hole never outgrows its wall, but on a narrow box it shrinks to a finger slot, and on a wide one it grows past a hand. Variants with real sizes set their own share. Goes to: the template's sizes rule, as a note that a share can need a variant's own share where the real part has a fixed size, like a hand hole or a handle grip. Proposed.
14. **Switches starting off turn a common feature into a fixed detail.** Under format 5 the holes were an object switch that one variant took away. With switches off by default, a feature most variants have is a fixed detail, and the variants without it use `without`. Lesson 6 still holds, in the new form. Goes to: the template's Switches rule, as an example. Proposed.
15. **A state can bring a detail.** The tape belongs to the taped shut state, so a tape switch either repeated the state or contradicted it. Goes to: the template's Switches rule: a switch is never what a state already says. Proposed.
16. **Once the recipe page exists, the spec's prose shrinks.** The flat sheet, the flap length and the closing of the long sides were three paragraphs of the spec; the folded sheet page holds them for every style. Goes to: nowhere; the playbook already says not to repeat the recipe.

Format 7, 2026-12-05: tints as picks. Board brown, as must-have 1 says. Unchecked, guessed: the tape tan.

## Revision from the third probe, 2026-12-06

From the third probe (`field-guide/probes/cardboard-box/report.md`, built at commit b027428 on draft 0.5) and the answers the owner agreed on 2026-12-06. Draft 0.6. Every size fit, and 0 of 512 range corners broke, so no size changed. The answers that hold for every folded sheet went to the [recipe page](../recipes/folded-sheet.md), marked proposed; the spec took only the box's own.

| Report item | Answer | Where |
|---|---|---|
| Failure 1, triangles under the class | Shut 60, open 94 and flat 112, against a floor of 300 (500 for the appliance box), with nothing to step. The floor is a guide (shared lists, agreed 2026-12-06), so no exception; with no steps the slider just shows the count | Spec, Exceptions |
| Failure 2 and suggestion 2, tape on an open box | Flaps open keeps the tape on its shut bottom. A box being packed or unpacked is taped underneath, and the recipe already tapes every shut end. The probe followed the old spec line (guess 17); the spec now agrees with the recipe | Spec, Goes together; recipe, step 5 |
| Failure 3 and suggestion 3, the slot | The whole slot is cut from the short flaps, so they are the inside width across and fit between the long walls' extra board. The probe's guess 15, which built cleanly | Recipe, step 2 |
| Suggestion 5, the extra board | At both ends. The bottom closes as the top does, so without it the long flaps underneath would leave the same slit. The outside stays four boards taller. The probe put it at the top only (guess 20); the bottom was never seen | Recipe, step 3 |
| Suggestion 4, hole fit | Against the wall's inside sizes, the smaller face, so a hole shows whole on both faces. The probe's guess 16. The handle hole's share is of the inside width already | Recipe, step 5 |
| Suggestion 6, the wave | One strip, as long as the longest cut edge, with the wave printed along it; each edge maps from its start for its own length, so the wave keeps one size. The probe squeezed shorter edges (guess 18) | Recipe, steps 5 and 6 |
| Suggestion 7, label art | A placeholder in the recipe's label frame is enough for now (the probe printed one, guess 11). The art stays open | Spec, Labels and Open |

Not taken up: guesses 12 (what the tints look like) and 19 (where each printed detail's marker sits) read well and weren't asked about; the range ends miss (width left at 457 with length 150) and the face-up sheet's front are tool suggestions for the probe.

**What the revision taught us** (proposed; the manager moves them):

17. **When a spec and its recipe both say what a state carries, they drift.** The spec's "the other two states have no tape" restated the recipe and got the open box's bottom wrong. Write a state's details once, on the recipe page, and let the spec say only what is its own. Goes to: the playbook's Revising a spec, as a check that the spec's Goes together doesn't restate the recipe.
18. **A closing rule written for one end needs to say both.** The extra board was written as the long walls "standing taller", so a build read it as the top only. A box style that closes the same at each end should say so whenever it gives a size at one end. Goes to: nowhere new; the recipe page now says it.
19. **A detail printed along many edges needs one scale.** Sharing a strip across edges of different lengths squeezes the print unless each edge maps only its own length. Goes to: the shared lists' texture rules, if a second recipe prints along edges (a tube frame's weld seams, a can's rolled rim); until then, the folded sheet page.
20. **A flat object under its floor isn't a fault.** Three probe rounds marked the box failing at 60 to 112 triangles. With the floor a guide, the spec says so under Exceptions once and the question closes. Goes to: the probe tools, so the triangle check marks "under" rather than failing (the report's tool suggestion 1).
