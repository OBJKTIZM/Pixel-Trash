---
format: 2
name: Drink can
status: draft 0.5, 2026-12-03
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
  recipe: spun profile, with a lid on top
  rings: 6                   # along the profile, where it curves
  sizes:                     # mm. The anchor is real, rounded to 1 mm. The range is where the generator may go
    body diameter:     {anchor: 66, range: [50, 70]}
    height:            {anchor: 122, range: [85, 160]}
    neck height:       {anchor: 18, range: [0, 20]}
    neck top diameter: {anchor: 52, range: [48, body diameter]}
    lid below rim:     {anchor: 6, range: [3, 7]}
    tab length:        {anchor: 25, range: [22, 25]}
    tab width:         {anchor: 16, range: [15, 19]}
    opening width:     {anchor: 22, range: [20, 25]}
    opening length:    {anchor: 19}
    foot diameter:     {ratio: 0.73, of: body diameter}
  loose parts: [pull ring]
  fixed details: [stay tab]

variants:                    # each one writes only what differs from the object
  standard 12 oz: {era: late 1990s to now}
  330 ml:         {height: 115, era: late 1990s to now}
  sleek 12 oz:    {body diameter: 57, height: 155, era: 2000s to now}
  tall 16 oz:     {height: 157, era: 1980s to now}
  slim 250 ml:    {body diameter: 53, height: 134, era: 1990s to now}
  stay tab:       {era: about 1975 to 2000}
  pull ring:      {era: about 1965 to late 1970s, material: steel, neck top diameter: 62}
  flat top:       {era: about 1935 to early 1960s, material: steel, neck height: 0}
each variant: [sealed, opened]

picks:
  lid design: 2 or 3 designs within an era
switches: []

damage: [dented, crushed from the side, crushed end-on, flattened, torn, shot]
tints: [label background, lid, tab]
labels: true

exceptions: {}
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

The foot is domed underneath. The label takes the top half of the texture. The pull ring is a loose part, found only on the pull ring variant. The stay tab is a fixed detail.

## Goes together

- The flat top has no neck. The pull ring's neck top of 62 is unchecked.
- An opened pull ring can has lost its ring and strip. An opened flat top has two punched holes.
- A twisted-off stay tab counts as opened.
- A flattened can looks the same sealed or opened.

## References

To add: a side view of a standard can, a top view of a stay-tab lid, and the owner's photo of a loose tab.

## Exceptions

None. Small-class defaults: about 150 triangles, 12 sides, one 512 texture.

## Open

Dates of the old variants. Which era is "now" in the setting. Whether a twisted-off tab is its own find. Labels as their own axis.
