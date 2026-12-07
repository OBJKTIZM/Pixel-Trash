---
format: 7
name: Milk carton
status: draft 0.4, 2026-12-07
reference: milk-carton-reference.md
also called: [gable top carton, milk box, juice carton, cream carton, school milk carton, half gallon carton, quart carton]
group: Packaging
category: Drinks
id: null                     # not assigned yet
goes with: [milk crate, cereal box, drinking straw]

tags:
  material: [coated board, hard plastic]
  era: about 1936 to now
  place: [kitchen, cafeteria, dumpster, curb, alley, roadside, parking lot, landfill, camp]

shape:
  complexity: single shape
  recipe: {name: folded sheet, style: gable top}
  sizes:                     # mm, outside
    width:         {anchor: 95, range: [57, 100]}                    # each wall; the body is square
    height:        {ratio: 2.54, range: [1.2, 3.0], of: width}       # the base to the fin's top
    roof height:   {ratio: 0.5, of: width}                           # the eaves to the ridge, under the fin
    fin height:    {ratio: 0.13, range: [0.1, 0.18], of: width}      # the ridge to the fin's top
    cap diameter:  {ratio: 0.33, range: [0.3, 0.36], of: width}      # with a screw cap
    spout reach:   {ratio: 0.2, range: [0.15, 0.25], of: width}      # opened: the spout's tip out from the right wall
    spout tip:     {ratio: 0.75, range: [0.6, 0.85], of: roof height}   # opened: the spout's tip above the eaves
  loose parts:
    - screw cap, only with a screw cap; on the spout ring, as wide as the ring and half as tall, its top always under the fin's top; gone when opened
  fixed details:
    - fin, along the ridge from side to side
    - gable ends, the flat triangle on top of each side wall, from its eave corners to the ridge's end
    - pull-out spout, only with a pull-out spout; opened, the right gable's folded-in part, its two lower faces meeting in a crease from the gable's middle, a quarter of the roof height up, to the tip
    - spout ring, only with a screw cap; a plastic neck square to the middle of the front roof panel, the cap diameter wide, in the cap's color; opened, its mouth printed dark across 0.7 of its width
    - bottom, folded flat; the front and back flaps, each half the width deep, meet in the middle over the side flaps
    - front label, on the front wall, from 0.1 to 0.9 across and from 0.15 to 0.9 of its height

variants:                    # each one writes only what differs from the object
  half gallon: {}
  quart:
    width: {anchor: 70, range: [57, 85]}
    height: {ratio: 3.13, range: [1.2, 3.5]}
  1 litre:
    width: {anchor: 70, range: [57, 85]}
    height: {ratio: 3.36, range: [1.2, 3.5]}
  half pint:
    width: 70
    height: {ratio: 1.27, range: [1.2, 3.0]}
    without: [screw cap]
each variant: [sealed, opened]

picks:
  spout: pull-out spout or screw cap
switches: []

damage: [crushed from the side, flattened, torn]
tints:
  board: white or brown
  print: red or blue or green or brown
  screw cap: blue or white or red
labels: true

exceptions: {}
---

# Milk carton

The facts are in the block above, and this page explains them. Built on the [template](template.md) and the [folded sheet](../recipes/folded-sheet.md) recipe, gable top style. Sources and reasons: [milk-carton-reference.md](milk-carton-reference.md).

The square paperboard carton with a peaked roof that milk, cream and juice come in, from the school half pint to the half gallon. It is used once and thrown out, so it turns up in every kitchen bin, cafeteria and dumpster, and in a ruined world it is a seed pot, a scoop or tinder.

## Must-haves

1. A tall, square tube of white coated board with sharp corners, under a peaked roof that runs side to side, with a thin upright fin along its ridge.
2. A flat triangle on top of each side wall, closing the roof's ends like a house's gables. Opened, the right one is pulled out into a spout.

Both show from the hero angle at arm's length, 0.6 m, on every variant and at every end of the ranges. The front label, the spout ring and the cap are details.

## Shape

The gable top style on the recipe page places every panel, the roof's folds, the fin and the spout. The body is square, so one width sets all four walls. The height is a share of the width. Its low end keeps the walls well up under the roof, so even the squattest carton reads as a tube, not a box. Its top keeps the widest carton small. The quart and litre are taller for their width than the half gallon, so they take their own height share and a narrower width, which keeps them small too. The roof height is fixed where the gable's 45 degree scores meet the ridge's ends, so it takes no range.

The board is about 0.4 mm thick, the recipe's thin sheet.

## Wear

Old milk leaves a yellow crust round the spout and in a few drips down the right wall.

## Goes together

- The half gallon is the default, as the commonest carton in the US. The quart, the litre and the half pint share a 70 mm body; the litre is a little taller than the quart. A pint, between the quart and the half pint, is the quart with its height slid down.
- The screw cap is from about the 1990s on half gallons, quarts and litres. A school half pint never has one.
- Crushed from the side is the carton squeezed in a hand or stepped on lying down. The front wall caves in toward the back, creased down its middle and across at half height, leaving about half the depth there, and the side walls bulge out, as the shared lists' damage says. The base, roof and fin stay put.
- Flattened is the carton stepped on or pressed flat for a bin. It lies on its back, front up, pressed to about a fifth of its depth, with the roof sheared over to the right and the fin folded down onto it. Standing, it reads as a cereal box, so it is never built standing.
- Torn is the carton's right end ripped open, as when a spout won't come out: a ragged hole from just under the fin down through the right gable and the right end of the front roof panel, crossing the eaves from 0.2 to 0.8 of the width and reaching into the side wall's top by up to 0.25 of the height, with two tabs hanging, so the inside shows. Reaching onto the front roof panel, it shows from the hero angle, where the gable alone is nearly edge-on. A screw cap carton tears the same way.
- Sagged is left out: the coated board stays stiff when wet. Crushed end-on is left out: stepped on standing, a carton falls over first.

## Labels

The front label is the dairy's own panel: a made-up name, a cow or a glass of milk, and "whole milk" or "2%", never a real brand. It is one ink on the board, so its color is the `print` tint, as stock cartons mark whole, low fat and skim by ink color. The art isn't set yet: plain block print in its place is enough for now. The other walls and the roof carry the same ink as plain bands; where they sit is left to the looks.

## References

To add: a sealed half gallon from the hero angle, an opened quart with its spout out, a school half pint, a screw cap carton, and a flattened carton in a bin.

## Exceptions

None. Every variant is small and takes its class's defaults.

## Open

Unchecked: the board's thickness, the roof height (worked out from the gable's folds, not measured), the fin height, the cap diameter, the spout's reach, tip and crease, the bottom flaps' depth, the height shares' ends, the quart and litre's narrower width, the screw cap's era, the litre's height, the half pint's height on a modern school carton, and the width range's ends. Torn's hole and crushed's depth are as the probe built them. A pint and a gallon carton wait for a source that gives their heights. Plastic-topped cartons with a flat top, for later.
