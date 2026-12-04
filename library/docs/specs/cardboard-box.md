---
format: 3
name: Cardboard box
status: draft 0.1, 2026-12-04
reference: cardboard-box-reference.md
also called: [shipping box, moving box, carton, corrugated box, packing box, appliance box]
group: Packaging
category: Shipping
id: null                     # not assigned yet
goes with: [packing tape roll, packing peanuts, bubble sheet]

tags:
  material: cardboard
  era: about 1910 to now
  place: [curb, alley, dumpster, warehouse, garage, store back room, junkyard, camp]

shape:
  complexity: single shape
  recipe: folded sheet, as a regular slotted box (FEFCO 0201)
  sizes:                     # mm, inside the box, as the box trade measures. The anchor is real, rounded to 1 mm
    length:      {anchor: 460, range: [150, 1000]}
    width:       {anchor: 457, range: [100, length]}
    height:      {anchor: 406, range: [50, 1900]}
    board:       {anchor: 4, range: [2, 8]}
    flap length: {ratio: 0.5, of: width}
    tape width:  {anchor: 48, range: [36, 72]}
  loose parts: []
  fixed details: [glued corner joint]

variants:                    # each one writes only what differs from the object
  medium moving box:      {}
  small moving box:       {length: 416, width: 321, height: 321}
  large moving box:       {length: 457, height: 610}
  extra-large moving box: {length: 610, height: 610}
  small shipping box:     {length: 305, width: 215, height: 200}
  appliance box:          {length: 914, width: 864, height: 1829, board: 7}
each variant: [taped shut, flaps open, broken down flat]

picks: {}
switches: [handle holes, tape]

damage: [crushed from the side, crushed end-on, flattened, torn, sagged]
tints: [board, tape]
labels: true

exceptions: {}
---

# Cardboard box

The facts are in the block above, and this page explains them. Built on the [template](template.md). Sources and reasons: [cardboard-box-reference.md](cardboard-box-reference.md).

The standard brown shipping box, with four flaps top and bottom. Every move, delivery and store stockroom leaves them behind, and in a ruined world they become shelter, storage and fuel.

## Must-haves

1. A rectangular box with four flaps on top and four on the bottom. The two long flaps meet in a seam down the middle.
2. Board edges that show the wavy corrugation where the flaps are cut.
3. One corner joined by a glued or taped flap, where the flat sheet was closed into a tube.

## Shape

This is one box style, the regular slotted box. Other styles are other objects, like the pizza box and cereal box, or are left for later, like die-cut mailers and trays with lids. Sizes have no real standard, so the ranges do most of the work and the variants are common moving and shipping sizes.

Width never goes past length. Each flap is half the box's width, so the long flaps meet in the middle and the short ones leave a gap.

When the flaps are open the inside shows, so the inside faces are modeled and textured.

## Goes together

- Taped shut has tape along the top seam, and often the bottom. Flaps open has none on top. Broken down flat is the sheet folded flat, with the flaps out.
- Handle holes are on the two short sides only, and only on moving boxes and the appliance box.
- The appliance box is double wall, so its board is thicker.
- Sagged comes from wet: the top bows in and the sides belly out. Flattened is crushed under weight.

## References

To add: a taped moving box from a corner, an open box from above, and a wet box that has sagged.

## Exceptions

None. Each variant takes its own size class's defaults: the check works out the class from its longest side. The moving and shipping boxes are medium, and the appliance box is large.

## Open

The appliance box sizes are an estimate, unchecked. The era start. Whether the size range should stop at moving-box sizes, and the appliance box become its own object. How a box with printed product art differs from a label.
