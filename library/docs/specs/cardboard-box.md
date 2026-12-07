---
format: 7
name: Cardboard box
status: draft 0.6, 2026-12-06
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
  recipe: {name: folded sheet, style: regular slotted}
  sizes:                     # mm, inside the box, as the box trade measures. The anchor is real, rounded to 1 mm
    length:             {anchor: 460, range: [150, 1000]}
    width:              {anchor: 457, range: [100, length]}
    height:             {anchor: 406, range: [50, 1900]}
    board:              {anchor: 4, range: [2, 8]}
    tape width:         {anchor: 48, range: [36, 72]}
    handle hole length: {ratio: 0.195, range: [0.12, 0.25], of: width}
    handle hole height: {ratio: 0.28, range: [0.2, 0.4], of: handle hole length}
    handle hole drop:   {anchor: 64, range: [51, 76]}     # from the wall's top edge to the top of the hole
    flap angle:         {anchor: 110, range: [95, 160], unit: degrees}   # how far the top flaps open, from shut
  loose parts: []
  fixed details:
    - handle holes, one through the middle of each short side, near the top
    - tape, across the seam of each shut end
    - glued strip, where the sheet's end is glued into a tube
    - corrugated edges, the wavy board seen at every cut edge and slot

variants:                    # each one writes only what differs from the object
  medium moving box:      {}
  small moving box:
    length: 416
    width: 321
    height: 321
    handle hole length: {ratio: 0.25}
  large moving box:       {length: 457, height: 610}
  extra-large moving box: {length: 610, height: 610}
  small shipping box:
    length: 305
    width: 215
    height: 200
    without: [handle holes]
  appliance box:
    length: 914
    width: 864
    height: 1829
    board: 7
    handle hole length: {ratio: 0.12}
each variant: [taped shut, flaps open at flap angle, broken down flat]

picks: {}
switches: []

damage: [crushed from the side, crushed end-on, flattened, torn, sagged]
tints:
  board: brown
  tape: tan
labels: true

exceptions: {}
---

# Cardboard box

The facts are in the block above, and this page explains them. Built on the [template](template.md) and the [folded sheet](../recipes/folded-sheet.md) recipe. Sources and reasons: [cardboard-box-reference.md](cardboard-box-reference.md).

The standard brown shipping box, with four flaps top and bottom. Every move, delivery and store stockroom leaves them behind, and in a ruined world they become shelter, storage and fuel.

## Must-haves

1. A rectangular box of plain brown board, flat panels meeting at sharp folds, with no rounded corners or rims.
2. Shut, the two long top flaps meet in a seam down the middle of the top, under a strip of tape. Open, the four top flaps stand round the opening.

Both show from the hero angle at 2 m. The moving boxes and the appliance box add a third: a dark handle hole near the top of each short side, which read in the probe. The glued strip and the corrugated edges are details: the strip sits on a back corner, and a board edge is too thin to see at 2 m.

## Shape

This is one box style, the regular slotted box. Other styles are other objects, like the pizza box and cereal box. Sizes have no real standard, so the ranges do most of the work and the variants are common moving and shipping sizes. The recipe sets the flaps, the outside sizes, the flat sheet and how the long sides close.

The handle hole is a share of the box's width, the width of the short side it is cut through, and its height a share of its length, so a narrow box gets a smaller hole and never one wider than its wall. The small moving box and the appliance box set their own shares, so their holes stay hand-sized. The drop stays in mm: it keeps the hole just under where the tape ends.

## Goes together

- Taped shut carries the tape, top and bottom. Flaps open keeps it on its shut bottom only, since a box being packed or unpacked stays taped underneath. Broken down flat has none.
- Every variant has handle holes except the small shipping box, which takes them away. A box too low for its holes leaves them out, by the recipe's fit rule.
- The appliance box is double wall, so its board is thicker.
- Sagged comes from wet: the top bows in and the sides belly out. Flattened is crushed under weight, unlike the neat broken down flat state.

## Labels

A label goes on the outside, never on an inside face. The main one sits centered on a long side, upright: product print, or a moving box's room list. A shipping label may sit on the top flaps instead. The appliance box often carries product art on every side. The main label's art isn't set yet: a placeholder in the recipe's label frame is enough for now, like a few lines of plain block print.

## References

To add: a taped moving box from a corner, an open box from above, a box broken down flat, and a wet box that has sagged.

## Exceptions

None. Each variant takes its own size class's defaults: the check works out the class from its longest side. The moving and shipping boxes are medium, and the appliance box is large.

A box of flat panels comes in far under its class's lowest triangle count in every state, and has nothing to step: the folds are must-haves, rounded corners would break must-have 1, and the recipe prints the tape, holes and glued strip. The bottom of a triangle range is a guide, so the box needs no exception, and with no triangle steps the slider just shows its count.

## Open

Unchecked: the appliance box sizes, the handle hole shares and drop, and the flap angle, a choice kept from the probe. The era start. Whether the size range should stop at moving-box sizes, and the appliance box become its own object. How a box with printed product art differs from a label, and the main label's art. Whether a very narrow box should have a smaller hole, as now, or none.
