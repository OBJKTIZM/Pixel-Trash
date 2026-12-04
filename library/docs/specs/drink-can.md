---
format: 5
name: Drink can
status: draft 0.7, 2026-12-04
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
    height:            {anchor: 122, range: [85, 160]}
    neck height:       {anchor: 18, range: [0, 20]}
    neck top diameter: {anchor: 52, range: [48, body diameter]}
    rim width:         {anchor: 3}
    lid below rim:     {anchor: 6, range: [3, 7]}
    tab length:        {anchor: 25, range: [22, 25]}
    tab width:         {anchor: 16, range: [15, 19]}
    opening width:     {anchor: 22, range: [20, 25]}
    opening length:    {anchor: 19}
    foot diameter:     {ratio: 0.73, of: body diameter}
    foot rise:         {ratio: 0.15, of: body diameter}
    dome depth:        {ratio: 0.16, of: body diameter}
  loose parts: []
  fixed details:
    - stay tab, riveted at the lid's middle, its nose over the opening

variants:                    # each one writes only what differs from the object
  standard 12 oz: {era: late 1990s to now}
  330 ml:         {height: 115, era: late 1990s to now}
  sleek 12 oz:    {body diameter: 57, height: 155, era: 2000s to now}
  tall 16 oz:     {height: 157, era: 1980s to now}
  slim 250 ml:    {body diameter: 53, height: 134, era: 1990s to now}
  early stay tab: {neck top diameter: 57, era: about 1975 to 2000}
  pull ring:
    era: about 1965 to late 1970s
    material: steel
    neck top diameter: 62
    foot diameter: {ratio: 1}
    foot rise: {ratio: 0}
    dome depth: {ratio: 0.09}
    ring diameter: {anchor: 22}
    ring hole: {anchor: 16}
    without: [stay tab]
    loose parts:
      - pull ring, riveted to the nose of the tear strip at the lid's middle
  flat top:
    era: about 1935 to early 1960s
    material: steel
    neck height: 0
    neck top diameter: {ratio: 1, of: body diameter}
    foot diameter: {ratio: 1}
    foot rise: {ratio: 0}
    dome depth: {ratio: 0.09}
    punched hole width: {anchor: 15}
    punched hole length: {anchor: 12}
    without: [stay tab]
    fixed details:
      - punched holes, two, at the front and back of the lid against the rim, only when opened
each variant: [sealed, opened]

picks:
  lid design: small oval opening, teardrop opening, or wide pear-shaped mouth
switches: []

damage: [dented, crushed from the side, crushed end-on, flattened, torn, shot]
tints: [label background, lid, tab]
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

The flat top overrides 2 and 3: a flat lid as wide as the body, and two punched holes when opened.

## Shape

The seven rings, from the bottom: the foot's edge, the top of the foot's curve, the body's bottom, the body's top, the shoulder's curve, the neck's top and the rim's top. The foot rises and widens from the foot's edge to the body. Inside the foot, the bottom is domed up.

The neck top diameter is measured at the top of the neck, just under the rim. The rim stands out from it by the rim width all round, and from above it reads as a flat ring of that width. The lid sits below the rim's top, inside the neck top.

The stay tab lies flat on the lid, its long side front to back. The opening sits between the rivet and the rim, on the front side. Front is the label's middle, so the tab's nose and the opening face it too. The pull ring's tear strip starts at the lid's middle and runs to the rim, on the same side.

The two steel variants have a seamed bottom, like their lid: the foot is as wide as the body and doesn't rise, and the bottom sits a little below the bottom seam instead of domed up.

The label covers the straight body only, from the body's bottom to its top. The shoulder and neck take the label background's tint. The rim and lid take the lid's tint, and the tab its own. The foot and bottom are bare metal and take no tint.

The lid design sets the opening's shape and the beads pressed into the lid. It doesn't change sizes.

## Goes together

- The small oval opening is the early stay tab's lid design. Cans from the late 1990s on pick the teardrop opening or the wide mouth.
- An opened stay-tab can keeps its tab. It lies back down nearly flat, and the opening is pushed in under its nose.
- An opened pull ring can has lost its ring and strip. An opened flat top has its two punched holes; a sealed one has none.
- A flattened can looks the same sealed or opened.

## References

To add: a side view of a standard can, a top view of a stay-tab lid, and the owner's photo of a loose tab.

## Exceptions

Hero angle. At the default tilt, the front of the rim hides the near side of the sunken lid, where the opening is, so must-have 3 can't be seen. The steeper tilt shows the tab and opening over the rim and still shows the label.

## Open

Dates of the old variants. Which era is "now" in the setting. Whether a twisted-off tab is its own find. Labels as their own axis. Unchecked estimates: the early stay tab's neck top, the foot rise, the rim width, the steel variants' bottom, the pull ring's size and the punched holes.
