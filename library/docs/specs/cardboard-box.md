---
format: 4
name: Cardboard box
status: draft 0.3, 2026-12-04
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
  sizes:                     # mm, inside the box, as the box trade measures. Outside is one board more on every wall; shut, the top and the bottom are each two layers of flaps, so four boards taller. The anchor is real, rounded to 1 mm
    length:             {anchor: 460, range: [150, 1000]}
    width:              {anchor: 457, range: [100, length]}
    height:             {anchor: 406, range: [50, 1900]}
    board:              {anchor: 4, range: [2, 8]}
    tape width:         {anchor: 48, range: [36, 72]}
    handle hole length: {anchor: 89, range: [76, 114]}
    handle hole height: {anchor: 25, range: [19, 38]}
    handle hole drop:   {anchor: 64, range: [51, 76]}     # from the wall's top edge to the top of the hole
  loose parts: []
  fixed details:
    - glued corner joint, a strip down one back corner where the sheet's end flap is glued
    - corrugated edges, the wavy board seen at every cut edge and slot

variants:                    # each one writes only what differs from the object
  medium moving box:      {}
  small moving box:       {length: 416, width: 321, height: 321}
  large moving box:       {length: 457, height: 610}
  extra-large moving box: {length: 610, height: 610}
  small shipping box:
    length: 305
    width: 215
    height: 200
    without: [handle holes]
  appliance box:          {length: 914, width: 864, height: 1829, board: 7}
each variant: [taped shut, flaps open at 110 degrees, broken down flat]

picks: {}
switches:
  - handle holes, one through the middle of each short side, near the top
  - tape

damage: [crushed from the side, crushed end-on, flattened, torn, sagged]
tints: [board, tape]
labels: true

exceptions: {}
---

# Cardboard box

The facts are in the block above, and this page explains them. Built on the [template](template.md). Sources and reasons: [cardboard-box-reference.md](cardboard-box-reference.md).

The standard brown shipping box, with four flaps top and bottom. Every move, delivery and store stockroom leaves them behind, and in a ruined world they become shelter, storage and fuel.

## Must-haves

1. A rectangular box with four flaps on top and four on the bottom. Shut, the two long flaps meet in a seam down the middle of the top. Open, the flaps stand around the opening.
2. One back corner joined by the glued strip, where the flat sheet was closed into a tube.

The corrugated edges are a close-up detail, not a must-have: a board edge is too thin to see at the medium class's judging distance. They are printed as a wavy line on every cut edge, for close views.

## Shape

This is one box style, the regular slotted box. Other styles are other objects, like the pizza box and cereal box, or are left for later, like die-cut mailers and trays with lids. Sizes have no real standard, so the ranges do most of the work and the variants are common moving and shipping sizes.

Width never goes past length. The length runs along x, so a long side faces the front.

Every flap is half the box's outside width long, measured from its fold. The outside width is the width plus a board on each side, a sum, so it isn't written in the block. That way the long flaps meet exactly on the seam, and the short flaps, which are the same length, leave a gap between them. Shut, the short flaps fold in first and the long flaps lie over them.

In the open state the flaps lean out past upright, as a used box's do. The angle in the state's name is measured from shut. With the flaps open the inside shows, so the inside walls, the floor and the board's top edge are modeled and textured.

## Goes together

- Taped shut has tape along the top seam, running a short way down each short side, and the same on the bottom. Flaps open has none on top.
- Broken down flat is the glued tube pressed flat, two boards thick. One face shows a long panel and a short panel side by side, joined by a fold line; the other face shows the other two. The flaps stay out flat above and below each panel, with a fold line across where each flap meets its panel and a narrow slot, about a board wide, between neighboring flaps. The glued strip runs down one edge. Its size is the outside length plus the outside width across, and the height plus two flap lengths up. Fold lines are in the normal map; the slots are cut.
- Every variant has handle holes except the small shipping box, which takes them away. Each is a rounded slot, centered across a short side, below where the tape ends. It is printed dark on both faces of the wall rather than cut. Their sizes don't fit the bottom of the height range, so a very low box leaves them out.
- The appliance box is double wall, so its board is thicker.
- Sagged comes from wet: the top bows in and the sides belly out. Flattened is crushed under weight.

## Labels

A label goes on the outside, never on an inside face. The main one sits centered on a long side, upright: product print, or a moving box's room list. A shipping label may sit on the top flaps instead. The appliance box often carries product art on every side.

## References

To add: a taped moving box from a corner, an open box from above, a box broken down flat, and a wet box that has sagged.

## Exceptions

None. Each variant takes its own size class's defaults: the check works out the class from its longest side. The moving and shipping boxes are medium, and the appliance box is large.

## Open

The appliance box sizes are an estimate, unchecked. The handle hole sizes and drop are unchecked. The open angle is a choice, kept from the probe. The era start. Whether the size range should stop at moving-box sizes, and the appliance box become its own object. How a box with printed product art differs from a label.
