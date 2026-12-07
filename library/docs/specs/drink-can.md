---
format: 7
name: Drink can
status: draft 1.2, 2026-12-06
reference: drink-can-reference.md
also called: [soda can, pop can, beer can, tin can, tallboy]
group: Packaging
category: Drinks
id: null                     # not assigned yet
goes with: [six-pack ring, can carton]

tags:
  material: aluminum
  era: about 1935 to now
  place: [roadside, ditch, parking lot, campsite, kitchen, bar, beach, junkyard]

shape:
  complexity: single shape
  recipe: {name: spun profile, top: lid below a rim}
  rings: 7
  sizes:                     # mm. The anchor is real, rounded to 1 mm. The range is where the generator may go
    body diameter:     {anchor: 66, range: [50, 70]}
    height:            {anchor: 122, range: [85, 160]}      # the base to the rim's top
    neck height:       {anchor: 18, range: [8, 20]}         # the body's top to the neck's top, under the rim
    neck top diameter: {ratio: 0.79, range: [0.74, 0.88], of: body diameter}   # just under the rim; the rim adds its width each side and stays inside the body
    rim width:         {anchor: 3}                          # the rim stands out this far from the neck top; on steel, the bottom seam stands out this far past the body
    rim height:        {anchor: 3}                          # the rim, and on steel the bottom seam, are this tall
    lid below rim:     {anchor: 6, range: [3, 7]}           # how far the lid's top sits under the rim's top
    tab length:        {ratio: 0.48, range: [0.42, 0.48], of: neck top diameter}
    tab width:         {ratio: 0.31, range: [0.29, 0.37], of: neck top diameter}
    opening width:     {ratio: 0.42, range: [0.38, 0.48], of: neck top diameter}
    opening length:    {ratio: 0.37, of: neck top diameter}
    foot diameter:     {ratio: 0.73, of: body diameter}
    foot rise:         {ratio: 0.15, of: body diameter}
    dome depth:        {ratio: 0.16, of: body diameter}     # how far the bottom is set up inside the foot, or inside the bottom seam on steel
  loose parts: []
  fixed details:
    - lid, the flat end sunk inside the rim, below the rim's top
    - stay tab, riveted at the lid's middle, long side front to back, nose to the front, over the opening's near end; opened, it lies back down nearly flat
    - opening, printed on the lid's front half, its far end 2 mm inside the lid's edge and its length the opening length; sealed a score line, opened pushed in

variants:                    # each one writes only what differs from the object
  standard 12 oz: {era: late 1990s to now}
  330 ml:         {height: 115, era: late 1990s to now}
  sleek 12 oz:    {body diameter: 57, height: 155, neck top diameter: {ratio: 0.88}, era: 2000s to now}
  tall 16 oz:     {height: 157, era: 1980s to now}
  slim 250 ml:    {body diameter: 53, height: 134, neck top diameter: {ratio: 0.86}, era: 1990s to now}
  early stay tab: {neck top diameter: {ratio: 0.86}, lid design: small oval opening, era: about 1975 to 2000}
  pull ring:
    era: about 1965 to late 1970s
    material: steel
    body diameter: {anchor: 66, range: [62, 70]}   # pull ring cans were the standard width; the ring itself would fit down to about 47
    neck top diameter: {ratio: 0.88}
    opening width: {ratio: 0.38}
    opening length: {ratio: 0.45}
    foot diameter: {ratio: 1}
    foot rise: {ratio: 0}
    dome depth: {ratio: 0.09}
    ring diameter: {anchor: 22}
    ring hole: {anchor: 16}
    without: [stay tab, tab length, tab width, teardrop opening, wide pear-shaped mouth, small oval opening]
    loose parts:
      - pull ring, riveted at the lid's middle, lying flat over the back half, its front edge just over the rivet; gone when opened
    fixed details:
      - tear strip, the opening's score, from the opening's near end to its far end; opened, it is torn out and the opening is a hole
  flat top:
    era: about 1935 to early 1960s
    material: steel
    neck top diameter: {ratio: 1}   # the top seam stands past the body by the rim width, as on a food can
    foot diameter: {ratio: 1}
    foot rise: {ratio: 0}
    dome depth: {ratio: 0.09}
    punched hole width: {anchor: 15}
    punched hole length: {anchor: 12}
    without: [stay tab, opening, neck height, tab length, tab width, opening width, opening length, teardrop opening, wide pear-shaped mouth, small oval opening]
    fixed details:
      - punched holes, two triangles pointing in, at the front and back of the lid against the rim, only when opened
each variant: [sealed, opened]

picks:
  lid design: teardrop opening, wide pear-shaped mouth, or small oval opening
switches: []

damage: [dented, crushed from the side, crushed end-on, flattened, torn, shot]
tints:
  label background: red                   # the label's ground, the shoulder and the neck
  lid: plain metal or black               # the rim and the lid
  tab: plain metal or gold or black       # the stay tab or pull ring
labels: true

exceptions:
  hero angle: {turn: 20, tilt: 60}
---

# Drink can

The facts are in the block above, and this page explains them. Built on the [template](template.md). Sources and reasons: [drink-can-reference.md](drink-can-reference.md).

A sealed metal cylinder for one serving of soda or beer, printed all the way round. The most common litter in a ruined world.

## Must-haves

1. A tall plain cylinder, about 1.8 times as tall as wide.
2. A rim at the top with the lid set below it. Modern cans narrow before the rim.
3. A tab or ring on the lid, and its opening.

All three show from the stored hero angle at arm's length; the probe saw the tab and opening over the rim at that tilt. The flat top overrides 2 and 3: a flat lid as wide as the body, and two punched holes when opened. The back hole shows whole from the hero angle; the front rim hides part of the front one.

## Shape

The seven rings, from the bottom: the foot's edge, the top of the foot's curve, the body's bottom, the body's top, the shoulder's curve, the neck's top and the rim's top. The foot rises and widens from the foot's edge to the body. Inside the foot, the bottom is domed up.

The rim sits on the neck's top. It stands out from the neck top by the rim width all round and is as tall as its rim height, so from above it reads as a flat ring. The neck top is a share of the body, and its range keeps the rim's outside no wider than the body at every size. The lid is a fixed detail of its own, so a click on the model finds it, and the lid below rim is its size. It sits below the rim's top, inside the neck top. The tab and the opening are shares of the neck top, so they always fit on the lid.

The stay tab's nose covers the near end of the opening, as on a real can; the rest of the opening shows. The opening's far end stops just inside the lid's edge, short of the rim's inner wall. On the pull ring, the tear strip is the opening's score: opened, it is torn out with the ring, and the hole it leaves is still the opening, so a click finds the opening's sizes.

The steel variants have no foot: the bottom is a seam like the rim, and the bottom is set up inside it. The seam stands out past the body by the rim width all round, as a food can's does; their foot diameter is the body's, which puts the seam's inner edge at the body wall. Aluminum cans have only the rim, since their body and bottom are one drawn piece. The flat top has no neck, so its top seam stands out past the body by the rim width, as a food can's does; it is the only can whose rim is wider than its body. The pull ring's neck top keeps its rim inside the body.

The label covers the straight body only, from the body's bottom to its top. The foot and bottom are bare metal and take no tint.

The lid design sets the opening's shape and the beads pressed into the lid, on stay-tab lids; the pull ring and flat top drop all three choices. It doesn't change sizes.

## Goes together

- Cans from the late 1990s on pick the teardrop opening or the wide mouth. The early stay tab takes the small oval.
- An opened pull ring can has lost its ring and strip. A flattened can looks the same sealed or opened.

## References

To add: a side view of a standard can, a top view of a stay-tab lid, and the owner's photo of a loose tab.

## Exceptions

Hero angle. At the default tilt, the front of the rim hides the near side of the sunken lid, where the opening is, so must-have 3 can't be seen. The steeper tilt shows the tab and opening over the rim and still shows the label.

## Open

Dates of the old variants. Which era is "now" in the setting. Whether a twisted-off tab is its own find. Labels as their own axis. Unchecked estimates: the neck top shares of the sleek, slim, early stay tab and pull ring, the rim width and height, the tab and opening as shares of the neck top, the shortest neck, the opening's far end from the lid's edge, the foot rise, the steel variants' bottom and how far its seam stands out, the pull ring's ring, strip and where the ring lies, and the punched holes.
