---
format: 4
name: Paint can
status: draft 0.1, 2026-12-04
reference: paint-can-reference.md
also called: [paint tin, gallon can, quart can, friction lid can, tin of paint]
group: Containers
category: Chemicals
id: null                     # not assigned yet
goes with: [paintbrush, ladder]

tags:
  material: steel
  era: about 1905 to now
  place: [garage, basement, shed, workshop, building site, alley, curb, dump, junkyard]

shape:
  complexity: single shape
  recipe: spun profile, with a plug lid in a ring on top
  rings: 6
  sizes:                     # mm. The anchor is real, rounded to 1 mm. Diameter is across the seams, the widest point of the can; height runs from the bottom seam to the top seam's top
    diameter:          {anchor: 168, range: [65, 175]}
    height:            {ratio: 1.13, of: diameter}
    seam width:        {anchor: 2, range: [1, 3]}
    seam height:       {anchor: 3, range: [2, 4]}
    lid diameter:      {ratio: 0.935, of: diameter}
    opening diameter:  {ratio: 0.84, of: diameter}
    lid below seam:    {anchor: 2, range: [0, 4]}
    ear width:         {anchor: 22, range: [18, 30]}
    ear depth:         {anchor: 6, range: [4, 8]}
    bail wire:         {anchor: 3, range: [2, 4]}
    grip length:       {anchor: 76, range: [60, 100]}
    grip diameter:     {anchor: 19, range: [15, 25]}
  loose parts:
    - lid, pressed into the ring's channel at the top
    - bail, a wire handle hooked through the two ears, lying down against the body
  fixed details:
    - ears, two, on the left and right sides just under the top seam
    - top seam, a rolled ring at the top of the body
    - bottom seam, a rolled ring at the bottom of the body

variants:                    # each one writes only what differs from the object
  gallon: {}
  quart:
    diameter: 108
    without: [bail, ears]
each variant: [sealed, opened]

picks:
  finish: plated or painted
  paint left: none, a dried skin on the bottom, or dried halfway up
switches:
  - grip, a plastic or wooden tube round the middle of the bail
  - drips, dried paint run down from the top seam over the body

damage: [dented, crushed from the side, crushed end-on, shot]
tints: [label background, paint]
labels: true

exceptions:
  triangles: [100, 400]
---

# Paint can

The facts are in the block above, and this page explains them. Built on the [template](template.md). Sources and reasons: [paint-can-reference.md](paint-can-reference.md).

A squat steel can with a lid pressed in flush at the top, sold full of house paint. Half-used cans sit for decades in garages and sheds, and end up dumped by the dozen.

## Must-haves

1. A plain cylinder about as tall as it is wide, with a rolled seam standing out at the top and bottom.
2. A round lid set into the top, nearly flush with the seam, ringed by a narrow flat band.
3. On the gallon, a wire bail hooked through two ears on the sides.

The quart overrides 3: it has no bail and no ears.

## Shape

The six rings, from the bottom: the bottom seam's lower edge, its upper edge, the body's bottom just inside it, the body's top, the top seam's lower edge and the top seam's top. The seams stand out from the body by the seam width all round, so the body's own diameter is the diameter less two seam widths. The bottom is flat inside the bottom seam; the shallow recess there is a normal map.

From above, inside the top seam: a narrow flat band, then the lid's edge, sitting below the seam's top. The lid has a round groove just inside its edge, where it plugs into the opening below; the groove is a normal map, and the lid's middle is flat. When opened, the lid is off, the opening shows the band's inner edge, and the inside is modeled, since it is seen: the inner wall down to the bottom or to the paint left.

Front is the label's middle. The ears sit at the left and right, so the bail swings front to back across the lid. At rest it lies down against the front or the back of the body, as cans sit on a shelf. The bail is thin wire, so it takes the thin-rod side count; the grip is a short tube round its middle.

The finish pick decides how the steel ages. Plated is bare tinplate with a paper label round the body, between the seams; it stays bright until scratched, then rusts there and at the seams. Painted is printed all over, lid and seams bare; it chips and fades as paint does. The shared lists' Finishes say how each ages.

Height is a share of the diameter, because every standard size is nearly as tall as wide. A share can't have a range yet, so the generator keeps that proportion.

## Goes together

- An opened can's lid lies beside it or is gone. A sealed can always has its lid.
- Paint left shows only on an opened can. Its color is the paint tint, and the drips take the same tint.
- A crushed can, end-on or from the side, has usually burst its lid off: crushed cans are opened.
- The grip comes only with the bail.

## References

To add: a side view of a gallon can with its bail down, a top view of the lid in its ring, and a quart beside it for scale.

## Exceptions

Triangles. The bail, a thin wire loop with a grip, costs about as much as the can, and an opened can adds its inside wall and a loose lid. The small class's top is too tight for that. The raised top is an estimate until a probe builds one.

## Open

Pint and half pint sizes: no source could be opened, so the diameter's range covers them for now. Whether the taller gallon of the 2020s is worth a variant. Plastic paint cans: a variant or their own object. Whether a bail standing up is a state. Unchecked estimates: the seam width and height, the lid below the seam, the opening, the ears, the bail wire and the grip, the quart, and the era's start.
