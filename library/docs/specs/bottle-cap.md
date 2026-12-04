---
format: 5
name: Bottle cap
status: draft 0.2, 2026-12-04
reference: bottle-cap-reference.md
also called: [crown cap, crown cork, crown, beer cap, soda cap]
group: Scrap
category: Litter
id: null                     # not assigned yet
goes with: [beer bottle]

tags:
  material: [steel, hard plastic]
  era: 1950s to now
  place: [roadside, ditch, alley, bar, kitchen, parking lot, campsite, beach, junkyard]

shape:
  complexity: single shape
  recipe: {name: spun profile, top: closed top on an open shell}
  rings: 3                   # the skirt's edge, the skirt's top, the top's edge
  sizes:                     # mm. The anchor is real, rounded to 1 mm. The range is where the generator may go. outline: false marks a longer size that isn't the outline
    inside diameter:    {anchor: 27}
    crimped diameter:   {ratio: 1.07, of: inside diameter}
    uncrimped diameter: {anchor: 32, outline: false}
    height:             {anchor: 6, range: [5, 7]}
    shoulder radius:    {anchor: 2, range: [1, 3]}
  loose parts: []
  fixed details:
    - fluted skirt, 21 flutes round the side, crimped in under the bottle's lip
    - inner face, the skirt and top seen from below, one sheet in from the outside
    - liner, a plastic disc lining the inside of the top

variants:                    # each one writes only what differs from the object
  26 mm: {}
  29 mm: {inside diameter: 30, uncrimped diameter: 35}
each variant: [crimped, unused]

picks: {}
switches: []

damage: [bent, flattened]
tints: [cap, inside lacquer, liner]
labels: true

exceptions: {}
---

# Bottle cap

The facts are in the block above, and this page explains them. Built on the [template](template.md). Sources and reasons: [bottle-cap-reference.md](bottle-cap-reference.md).

The crown cap: a small fluted steel cap crimped onto beer and glass soda bottles. Every opened bottle drops one, so they lie wherever people drank, often more of them than bottles.

## Must-haves

1. A round, flat top with a printed or plain face.
2. A short skirt of even flutes all round, which reads as a toothed edge.

## Shape

A shell of thin steel, spun round its axis and open at the bottom. From the bottom up: the skirt's edge, the skirt, the rounded shoulder, then the flat top. Height runs from the skirt's edge to the top. The flutes sit in the normal map: the outline is the class's round part, not modeled teeth.

The inside diameter is the shell's inside just under the top. It is set by the bottle finish the cap fits, so the 26 mm cap fits the [beer bottle](beer-bottle.md)'s crown finish, and the 29 mm cap fits the larger finish on some wine and beer bottles. The crimped diameter is a share of it, so it follows the variant.

A loose cap lies top up or top down about as often, so its inside is seen and modeled. The inner face follows the outside, one sheet in. The sheet is too thin to give as a size. The liner fills the inside of the top and is seen only from below.

The print sits on the top, centered. Its top points to −Z, away from the front, so it reads upright from the hero angle. The skirt takes the cap's tint. The inside takes the inside lacquer's tint, usually gold or clear over bare steel, and the liner its own.

The steel is tinplate or chrome-coated, lacquered and printed. It ages as painted in the [shared finishes](../shared-lists.md): the print scratches and chips, and rust starts at the chips, the crimp and any crease.

## Goes together

- Crimped is the cap as it comes off a bottle. A twist-off cap keeps that shape. A pried-off cap is nearly always bent, so bent is the commonest loose cap.
- Bent: the opener lifts one side, so the cap folds up across a line about a third of the way in, and the flutes on that side splay open. The print stays.
- Flattened: stepped on or run over, the skirt is pressed out into a flat frilled ring, about as wide as the uncrimped diameter. The top stays flat and its print shows.
- Unused is a new cap that never went on a bottle: its skirt flares straight down, at the uncrimped diameter, and it is never bent. Found loose in a brewery or bottling plant; a box of them is the pile builder's.
- On a sealed bottle the cap is part of the bottle's model, crimped over its lip. This spec gives its size and look.

## References

To add: a top view and a side view of a crimped cap, a bent pried-off cap, and an unused cap.

## Exceptions

None.

## Open

Unchecked estimates: the crimped diameter, the shoulder radius, where the inside diameter is measured, that crimping leaves the height unchanged, and every 29 mm size but its finish. The era's start: plastic liners came in the 1950s or 1960s, sources disagree. An early tall crown, cork-lined with 24 flutes, about 1892 to the 1950s, could be a variant: its height has no source, cork isn't a shared material, and a variant can only replace its object's material, not one of several. The unused cap's outline is the uncrimped diameter, which a state can't say. Whether 8 sides read round at arm's length. Plastic screw caps are another shape: whether they are this object's variant or their own object.
