---
format: 1
name: Beer bottle
status: draft 0.1, 2026-12-04
reference: beer-bottle-reference.md
also called: [longneck, stubby, bomber, forty, brown bottle, beer]
group: Packaging
category: Drinks
id: null                     # not assigned yet
goes with: [bottle cap, bottle crate]

tags:
  material: glass
  era: about 1900 to now
  place: [roadside, ditch, alley, bar, parking lot, campsite, beach, junkyard]

shape:
  complexity: single shape
  recipe: spun profile, with a crown finish on top
  rings: 8                   # along the profile, where it curves
  sizes:                     # mm. The anchor is real, rounded to 1 mm. The range is where the generator may go
    body diameter:   {anchor: 61, range: [55, 96]}
    height:          {anchor: 229, range: [150, 305]}
    body height:     {anchor: 120, range: [70, 190]}
    shoulder length: {anchor: 25, range: [12, 50]}
    finish diameter: {anchor: 26}
    glass wall:      {anchor: 3, range: [2, 5]}
  loose parts: []
  fixed details: [crown finish]

variants:                    # each one writes only what differs from the object
  longneck 12 oz: {}
  stubby:         {body diameter: 66, height: 157, body height: 100, shoulder length: 15}
  bomber 22 oz:   {body diameter: 74, height: 280, body height: 150}
  forty 40 oz:    {body diameter: 95, height: 300, body height: 175, shoulder length: 40}
each variant: [sealed, opened]

picks:
  shoulder: rounded or long and sloped
switches: []

damage: [chipped, cracked, snapped, shattered, shot]
tints: [glass, label background, neck label]
labels: true

exceptions: {}
---

# Beer bottle

The facts are in the block above, and this page explains them. Built on the [template](template.md). Sources and reasons: [beer-bottle-reference.md](beer-bottle-reference.md).

A glass bottle with a crown cap, for one or two servings of beer. Brown, green or clear, and one of the commonest things left behind wherever people drank.

## Must-haves

1. A straight-sided body with a rounded foot.
2. A shoulder that narrows into a neck. Long on the longneck, short on the stubby.
3. A crown finish at the top: a thick lip ring that the cap crimps onto.

## Shape

The neck is whatever height is left after the body and shoulder, and it tapers to the finish. The 26 mm finish is the same on every variant, because every crown cap fits it.

The glass is see-through, so its inner wall shows and is modeled. The inside of the glass, and the liquid if there is any, are open below.

## Goes together

- Sealed has a cap on; opened has none. The cap is its own object, the [bottle cap](../objects.md), and lies nearby.
- Snapped means the neck broke off, leaving a jagged ring on the shoulder: the classic broken bottle. Shattered leaves only the base; the pieces are glass shards, their own object.
- The forty and the bomber take the long, sloped shoulder; the stubby takes the rounded one.

## References

To add: a side view of a longneck and a stubby, a close view of a crown finish, and a snapped neck.

## Exceptions

None. Small-class defaults: one glass material, 12 sides, one 512 texture.

## Open

Neck and shoulder lengths are estimates, unchecked. Dates of each variant. Whether a bottle can hold liquid, and if so whether the fill level is a variant, a switch or a look. Whether the inner wall fits the small-class triangle budget.
