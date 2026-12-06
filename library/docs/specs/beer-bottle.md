---
format: 6
name: Beer bottle
status: draft 0.6, 2026-12-05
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
  recipe: {name: spun profile, top: crown finish}
  rings: 8                   # along the profile, where it curves
  sizes:                     # mm. The anchor is real, rounded to 1 mm. The range is where the generator may go
    body diameter:   {anchor: 61, range: [55, 96]}
    height:          {anchor: 229, range: [150, 300]}
    body height:     {ratio: 0.52, range: [0.5, 0.65], of: height}
    shoulder length: {ratio: 0.11, range: [0.09, 0.16], of: height}
    neck base width: {anchor: 32, range: [28, 45]}
    neck top width:  {anchor: 23, range: [21, 23]}      # under the lip; at most 23, so the lip stands out 1.5 mm each side
    finish diameter: {anchor: 26}
    finish height:   {anchor: 6, range: [5, 8]}
    foot radius:     {ratio: 0.07, range: [0.05, 0.1], of: body diameter}   # how far the rounded foot reaches up and in
    glass wall:      {anchor: 3, range: [2, 5]}
  loose parts: []
  fixed details:
    - crown finish, a thick lip ring at the top, its underside a flat ledge out from the neck's top
    - body label, a band round the middle two thirds of the body

variants:                    # each one writes only what differs from the object
  longneck 12 oz: {shoulder: rounded}
  stubby:
    body diameter: 66
    height: 157
    body height: {ratio: 0.64}
    shoulder length: {ratio: 0.1}
    neck base width: 40
    shoulder: rounded
  bomber 22 oz:
    body diameter: 74
    height: 280
    body height: {ratio: 0.54}
    shoulder length: {ratio: 0.15}
    shoulder: long and sloped
  forty 40 oz:
    body diameter: 95
    height: 300
    body height: {ratio: 0.58}
    shoulder length: {ratio: 0.13}
    shoulder: long and sloped
each variant: [sealed, opened]

picks:
  shoulder: rounded or long and sloped
switches:
  - neck label, a band round the middle half of the neck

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
2. A shoulder that narrows into a neck. The neck is long on the longneck and short on the stubby.
3. A crown finish at the top: a thick lip ring that the cap crimps onto.

All three show from the default hero angle at arm's length, as the probe found.

## Shape

From the base up: the body, the shoulder, the neck, then the finish. The rings, from the foot's edge up: the foot's edge, the body's bottom where the rounded foot meets the straight side, the body's top where the shoulder starts, the shoulder's middle, the neck's base, the neck's top, the lip's underside and the lip's top. Height runs from the base to the top of the finish, on the glass. Body height runs from the base to where the shoulder starts. Body height and shoulder length are shares of the height, so every height leaves room for a neck, and their ranges keep one at every corner. The neck is what is left: it starts at the neck base width where the shoulder ends and tapers to the neck top width under the finish.

The finish height is the lip alone, from its underside, where the cap's skirt crimps, to the top. Its diameter is the same on every variant, because every crown cap fits it. The neck's top and the lip's underside are two rings at one height: the lip steps straight out from the neck on a flat ledge. The neck top width stops at 23 mm, so the lip always stands out enough to read.

The foot radius is a share of the body: the rounded foot reaches that far up the side and that far in under the base, as one curve.

A rounded shoulder takes the recipe's curve default: it bulges out before it turns in to the neck. A long and sloped one is nearly a straight cone: its middle ring sits only a little outside the straight line from the body's top to the neck's base.

The labels are paper, just proud of the glass, centered on the front. The body label sits on the straight part of the body. The neck label, when switched on, sits on the neck. Many bottles, stubbies most of all, have none.

## Goes together

- A sealed bottle's model includes its cap, crimped over the lip. Height doesn't include the cap, so sealed and opened share one height. The cap is its own object, the [bottle cap](bottle-cap.md): the sealed bottle takes its 26 mm variant, crimped, with its size and look.
- An opened bottle has no cap. A cap lying nearby is placed by the scene, not the bottle.
- Snapped breaks round the middle of the shoulder. The edge is jagged: points alternate above and below the shoulder's middle, each between a sixth and a third of the shoulder's length from it, no two the same. The broken-off neck is not in the model, and the neck label goes with it; the body label stays. Shattered leaves only the base; the pieces are glass shards, their own object.
- Each named variant carries its own shoulder. The pick is for bottles the generator makes between them.

## References

To add: a side view of a longneck and a stubby, a close view of a crown finish, and a snapped neck.

## Exceptions

None.

## Open

Unchecked estimates: the body height and shoulder length shares, both neck widths, the finish height, the foot radius, the glass wall, the long shoulder's curve, and where the labels sit. Dates of each variant. Whether a bottle can hold liquid, and if so whether the fill level is a variant, a switch or a look.
