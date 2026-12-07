---
format: 7
name: Pizza box
status: draft 0.4, 2026-12-07
reference: pizza-box-reference.md
also called: [pizza carton, pizza delivery box, takeout pizza box]
group: Packaging
category: Food
id: null                     # not assigned yet
goes with: [pizza slice, paper napkin, sauce packet]

tags:
  material: cardboard
  era: about 1960 to now
  place: [dumpster, curb, alley, kitchen, living room, parking lot, roadside, camp]

shape:
  complexity: single shape
  recipe: {name: folded sheet, style: mailer}
  sizes:                     # mm, inside the box, as the box trade measures. Length runs along the hinge
    length:     {anchor: 356, range: [178, 610]}
    width:      {ratio: 1.0, range: [0.7, 1.0], of: length}   # front to back
    height:     {anchor: 51, range: [38, 64]}
    board:      {anchor: 3, range: [1.5, 4]}
    lid angle:  {anchor: 100, range: [45, 180], unit: degrees}  # how far the lid opens, from shut
  loose parts: []
  fixed details:
    - tuck flap, along the lid's front edge, the inside length long
    - thumb notch, a half circle cut down through both layers from the middle of the front wall's top edge, as wide as the inside height, with the tuck flap printed dark in the notch's shape run two boards deeper
    - lid print, on the lid's top, from 0.2 to 0.8 of the way across along the hinge and from 0.35 to 0.65 of the way back from the front edge, reading from the front
    - corrugated edges, the wavy board seen at every cut edge

variants:                    # each one writes only what differs from the object
  14 inch: {}
  10 inch: {length: 254}
  12 inch: {length: 305}
  16 inch: {length: 406}
  18 inch: {length: 457}
  17 by 12 inch:
    length: 432
    width: {ratio: 0.7}
each variant: [shut, lid open at lid angle, unfolded flat]

picks: {}
switches: []

damage: [flattened, torn]
tints:
  outside: white or brown
  inside: brown
  print: red or black or green
labels: true

exceptions: {}
---

# Pizza box

The facts are in the block above, and this page explains them. Built on the [template](template.md) and the [folded sheet](../recipes/folded-sheet.md) recipe, mailer style. Sources and reasons: [pizza-box-reference.md](pizza-box-reference.md).

The flat corrugated box a delivery pizza comes in, folded from one die-cut sheet with a lid on a hinge. It is used once and thrown out greasy, so it fills dumpsters, curbs and living room floors, and in a ruined world it is tinder and a plate.

## Must-haves

1. A wide, flat square box of plain board, many times wider than tall, with sharp folds and no rounded corners.
2. A lid as wide as the box, hinged along the back top edge. Shut, it lies flat with its front tucked inside the front wall; open, it stands up behind the tray.

Both show from the hero angle at the judging distance, 2 m for the medium boxes and 0.6 m for the 10 inch, at every end of the ranges. The lid print is a label, the thumb notch and corrugated edges are details.

## Shape

The mailer style on the recipe page places every piece, its flaps and its flat sheet. Width is a share of the length, so the square boxes stay square and the rectangular one keeps its shape at any length. The notch is a share of the height, so it fits a shallow box and a deep one alike. Shut, the notch shows the tuck flap's white face behind it and hardly reads, so the flap is printed dark there; open, the notch reads on its own.

## Wear

Grease comes first, before the cardboard's own darkening and stains: dark, slightly glossy blotches on the floor inside where the pie sat, showing through on the bottom outside, and a few spots on the lid's underside and top.

## Goes together

- The 14 inch box is the default, as the commonest large pie. The 10 inch box is small, the others medium; each takes its class's defaults.
- Every box takes the same height: no source ties a height to a pizza size. The height range covers shallow boxes and deep dish.
- Unfolded flat is the sheet as it ships and as it goes in a recycling bin.
- Flattened is the box stepped on or driven over, creased at random, unlike the neat unfolded flat state. The front and side walls fall outward, and the back wall and the lid's flaps fold under the lid.
- Torn is the lid torn off along its hinge, its tuck flap and side flaps going with it, as when a lid is torn away to make a plate or to fit the box in a bin. A ragged strip 0.1 to 0.4 of the height deep stays on the back wall's top, and the inside shows.
- Sagged is left out: the double walls stay stiff, so a wet box keeps its outline and only the lid's print bends, which doesn't read at the judging distance. Flattened and torn cover a ruined box.

## Labels

The lid print is the stock print, like a chef, a steaming pie or "hot and fresh", made up, never a real brand. It is one ink color on the board, so its color is the `print` tint. The art isn't set yet: a placeholder of plain block print in its place is enough for now. The inside and the walls carry no label.

## References

To add: a shut box from the hero angle, an open box with the lid leaning back, a box unfolded flat, and a greasy box in a dumpster.

## Exceptions

None. Each variant takes its size class's defaults: the 10 inch box is small, the others medium. A box of flat panels comes in far under its class's lowest triangle count in every state, with nothing to step, like the [cardboard box](cardboard-box.md). The floor is a guide, so no exception is needed.

## Open

Unchecked: the era, the top of the height range, the E flute board, the lid angle (a choice), the notch and the lid print's place, and the 17 by 12 inch box's height. Whether the box names are inside or outside sizes: one source says inside, the others don't say. European boxes in cm, for later. Clay-coated boxes, thin paperboard under 1 mm: a variant, with the recipe's thin sheet, or their own object. Vent holes, which some boxes have. The torn strip's depth, as built.
