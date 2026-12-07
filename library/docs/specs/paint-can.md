---
format: 7
name: Paint can
status: draft 0.5, 2026-12-06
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
  recipe: {name: spun profile, top: plug lid in a ring}
  rings: 6
  sizes:                     # mm. The anchor is real, rounded to 1 mm. The range is where the generator may go
    diameter:          {anchor: 168, range: [65, 175]}     # across the seams, the can's widest point; ears and bail stand out past it
    height:            {ratio: 1.13, range: [1.0, 1.2], of: diameter}   # the bottom seam to the top seam's top
    seam width:        {ratio: 0.012, range: [0.006, 0.018], of: diameter}   # how far each seam stands out from the body wall
    seam height:       {anchor: 3, range: [2, 4]}
    lid diameter:      {ratio: 0.935, of: diameter}
    opening diameter:  {ratio: 0.84, of: diameter}
    lid below seam:    {anchor: 2, range: [0, 4]}
    lid groove depth:  {anchor: 6}                         # how far the lid's groove plugs down; no range, since only a lid off the can shows it
    ear width:         {ratio: 0.13, range: [0.11, 0.18], of: diameter}
    ear height:        {ratio: 0.11, range: [0.09, 0.14], of: diameter}
    ear depth:         {ratio: 0.036, range: [0.024, 0.048], of: diameter}   # out from the body wall, so always past the seams
    bail wire:         {anchor: 3, range: [2, 4]}
    bail drop:         {ratio: 0.5, of: diameter}           # from the ears' middle, where the wire hooks, down to the wire's middle line at the bail's lowest point
    grip length:       {ratio: 0.45, range: [0.36, 0.55], of: diameter}   # also the bail's straight middle, with or without the grip
    grip diameter:     {ratio: 0.113, range: [0.09, 0.15], of: diameter}
    label margin:      {ratio: 0.036, of: diameter}         # how far a plated can's paper label stops short of each seam
  loose parts:
    - lid, pressed into the ring's channel at the top, its groove printed just inside its edge; gone when opened
    - bail, a wire hooked through the two ears, bent to follow the can, lying down across the front of the body
  fixed details:
    - ears, two six-sided plates, on the left and right sides, their tops touching the top seam, flat edges top and bottom, corners to the front and back
    - top seam, a rolled ring at the top of the body, its top a flat ring as wide as the seam stands out
    - bottom seam, a rolled ring at the bottom of the body, the flat bottom level with its lower edge
    - band, the flat ring between the top seam and the lid's edge, level with the lid's top

variants:                    # each one writes only what differs from the object
  gallon: {}
  quart:
    diameter: 108
    without: [bail, ears, grip, ear width, ear height, ear depth, bail wire, bail drop, grip length, grip diameter]
each variant: [sealed, opened]

picks:
  finish: plated or painted
  paint left: none, a dried skin on the bottom, or dried halfway up
switches:
  - grip, a plastic or wooden tube round the middle of the bail, where it rests on the body
  - drips, dried paint run down from the top seam over the body

damage: [dented, crushed from the side, crushed end-on, shot]
tints:
  label background: blue or red or white   # a paper label between the seams on plated, short of each by the label margin; the print up to the seams on painted
  paint: white              # the paint left and the drips
labels: true

exceptions:
  triangles: [100, 400]
  hero angle: {turn: 20, tilt: 60}
---

# Paint can

The facts are in the block above, and this page explains them. Built on the [template](template.md). Sources and reasons: [paint-can-reference.md](paint-can-reference.md).

A squat steel can with a lid pressed in flush at the top, sold full of house paint. Half-used cans sit for decades in garages and sheds, and end up dumped by the dozen.

## Must-haves

1. A plain cylinder about as tall as it is wide, with a rolled seam standing out at the top and bottom.
2. A round lid set into the top, nearly flush with the seam, ringed by a narrow flat band.
3. On the gallon, a wire bail hooked through two ears on the sides.

The quart overrides 3: it has no bail and no ears. All three show from the stored hero angle at arm's length, and so does the paint left in an opened can.

## Shape

The six rings, from the bottom, each named after the seam or body edge it marks: the bottom seam's bottom, at the floor; the bottom seam's top; the body's bottom, just inside it at the same height, a flat step in; the body's top; the top seam's bottom, a flat step out at the same height; and the top seam's top. The seams stand out from the body by the seam width all round, so the body's own diameter is the diameter less two seam widths. The diameter places the four seam rings out from the middle and the seam width the two body rings; the seam height places the bottom seam's top and the top seam's bottom, and the height the top seam's top.

Every size on the can is a share of the diameter, except the seam height, the lid's below-seam and groove depth and the bail wire, which don't grow with the can. So the lid always fits inside the top seam, and the ears, bail and grip keep to the can's size. On cans under about 100 mm the band is under 2 mm and goes in the texture, as the shared lists say of thin parts; it still reads as a ring of bare metal between the seam and the lid's printed groove.

Opened, the opening shows the band's inner edge, and the inside wall drops straight from the opening's edge to the floor, at the bottom seam's height or the paint left. The ledge under the band, out to the body wall, is hidden and left out.

The ears sit at the left and right, so the bail swings front to back across the lid. At rest it lies down across the front, as cans sit on a shelf: it runs down from each ear following the can's side, and its middle rests on the body. Its middle runs straight for the grip length, the grip's tube when the grip is on, bare wire when it isn't. In front it shows; behind, it doesn't. Each ear is a six-sided plate standing out from the wall, with flat edges at its top and bottom, so its top lies flat against the top seam, and a corner pointing to the front and one to the back; the wire hooks through its middle.

The finish pick decides how the steel ages. Plated is bare tinplate with a paper label; it stays bright until scratched, then rusts there and at the seams. Painted is printed all over the body; it chips and fades as paint does. On both, the lid and seams are bare tin. The shared lists' Finishes say how each ages. The label's default color is blue, so the label stands apart from the bare tin and from the white paint left inside; white is a choice, not the default.

The lid's groove depth has no range. The groove is printed on a lid in place, and the lid is gone when the can is opened, so only a lid lying apart, placed by the scene, shows how deep it plugs.

Height is a share of the diameter, because every standard size is nearly as tall as wide. The share's range covers the squatter and taller cans makers sell.

## Goes together

- An opened can has no lid in its model. A lid lying nearby is placed by the scene, not the can. A sealed can always has its lid.
- Paint left shows only on an opened can. The stored hero angle looks down far enough to see it at every height: a crescent of the floor or the halfway level.
- A crushed can, end-on or from the side, has usually burst its lid off: crushed cans are opened.

## References

To add: a side view of a gallon can with its bail down, a top view of the lid in its ring, and a quart beside it for scale.

## Exceptions

Triangles. The probe measured 316 for a sealed gallon and 340 opened: the bail, grip and ears add about 100 to a can of about 216, over the small class's 300. 400 leaves room for wear, with the lid's groove kept in the texture.

Hero angle. At the default tilt of 30, the rim hides the inside of an opened can down to about 81 mm, so the paint left can't be seen. At tilt 60 the view reaches 1.7 times the opening's width down, past the floor of the tallest can. The side, the seams, the ears and the bail lying in front still show.

## Open

Pint and half pint sizes: no source could be opened, so the diameter's range covers them for now. Whether the taller gallon of the 2020s is worth a variant. Plastic paint cans: a variant or their own object. Whether a bail standing up is a state. Unchecked estimates: the seam width and height, the lid below the seam and its groove, the opening, the ears and which way they point, the bail wire, drop and grip, the label margin, the label's colors, the quart, and the era's start.
