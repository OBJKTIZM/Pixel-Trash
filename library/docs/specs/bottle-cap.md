---
format: 7
name: Bottle cap
status: draft 0.5, 2026-12-06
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
    inside diameter:    {anchor: 27}                               # the inside wall at the skirt's top
    skirt top diameter: {ratio: 1.1, of: inside diameter}          # outside, across the flutes, at the skirt's top
    crimped diameter:   {ratio: 1.07, of: inside diameter}         # the skirt's edge when crimped: narrower than its top, so the skirt leans in
    uncrimped diameter: {anchor: 32, outline: false}               # the skirt's edge when unused: wider than its top, so the skirt flares out
    height:             {anchor: 6, range: [5, 7]}                 # the skirt's edge to the top
    shoulder radius:    {anchor: 2, range: [1, 3]}                 # the slant from the skirt's top to the top's edge, this far down and this far in
  loose parts: []
  fixed details:
    - fluted skirt, 21 flutes round the side, in the normal map and shaded dark and light in the color texture
    - inner face, the skirt and top seen from below, one sheet, about 0.2 mm, in from the outside
    - liner, a plastic disc lining the inside of the top, drawn only as its color there

variants:                    # each one writes only what differs from the object
  26 mm: {}
  29 mm: {inside diameter: 30, uncrimped diameter: 35}
each variant: [crimped, unused]

picks: {}
switches: []

damage: [bent, flattened]
tints:
  cap: plain metal                  # the top's ground and the skirt
  inside lacquer: gold or clear     # the inner face, over bare steel
  liner: off-white or pale gray     # the inside of the top
labels: true

exceptions: {}
---

# Bottle cap

The facts are in the block above, and this page explains them. Built on the [template](template.md). Sources and reasons: [bottle-cap-reference.md](bottle-cap-reference.md).

The crown cap: a small fluted steel cap crimped onto beer and glass soda bottles. Every opened bottle drops one, so they lie wherever people drank, often more of them than bottles.

## Must-haves

1. A round, flat top with a printed or plain face.
2. A short skirt striped light and dark all round by its even flutes, which reads as a toothed edge.

Both show from the default hero angle at arm's length, where the whole cap is about 42 pixels wide. At that size print reads as color and shape: a ring, a star or a band of color, not letters. The flutes read because the color texture shades them, about 4 pixels to a flute; the teeth aren't cut into the outline, except on a flattened cap.

## Shape

A shell of thin steel, spun round its axis and open at the bottom. From the bottom up: the skirt's edge, the skirt, the shoulder, then the flat top. Height runs from the skirt's edge to the top. The shoulder is one slanted band, not a round: the skirt's top sits a shoulder radius below the top, and the top's edge a shoulder radius in from the skirt's top. At 8 sides and this size it reads round.

The inside diameter is the shell's inside at the skirt's top. It is set by the bottle finish the cap fits, so the 26 mm cap fits the [beer bottle](beer-bottle.md)'s crown finish, and the 29 mm cap fits the larger finish on some wine and beer bottles, like the beer bottle's Belgian 750 ml, which more often takes a cork. The skirt top and crimped diameters are shares of it, so they follow the variant. The skirt's top is the same in both states. Crimped, the skirt's edge is pulled in narrower than its top; unused, it flares out wider.

A loose cap lies top up or top down about as often, so its inside is seen and modeled. The inner face follows the outside, one sheet in. The liner is seen only from below.

The print sits on the top, centered. Its top points to −Z, away from the front, so it reads upright from the hero angle.

The steel is tinplate or chrome-coated, lacquered and printed. It ages as painted in the [shared finishes](../shared-lists.md): the print scratches and chips, and rust starts at the chips, the crimp and any crease.

## Goes together

- Crimped is the cap as it comes off a bottle, loose: its edge at the crimped diameter. A twist-off cap keeps that shape. A pried-off cap is nearly always bent, so bent is the commonest loose cap.
- Bent: the opener lifts the back, the side the print's top points to, so the fold faces the hero angle and the print on the lifted part tilts toward it. The cap folds up across a line a third of the way in from that edge, by the shared lists' angle, and the flutes on that side splay out to the uncrimped diameter. The print stays.
- Flattened: stepped on or run over, the skirt is pressed out into a flat frilled ring, as flat and wide as the shared lists say. The frill is in the outline: a point at each of the 21 flutes, so it doesn't read as an octagon. By estimate that is about 150 triangles, inside the damaged budget. The top stays flat and its print shows.
- Unused is a new cap that never went on a bottle. It is never bent. Found loose in a brewery or bottling plant; a box of them is the pile builder's.
- On a sealed bottle the cap is part of the bottle's model, crimped over its lip. This spec gives its size and look, with three changes on a bottle: the skirt's edge tucks in under the lip to the finish diameter, so it grips the lip; the height is the anchor, 6 mm, as tall as the tallest finish; and the cap takes the bottle's side count, so its corners meet the lip's. Under a foil wrap or a wax dip the bottle's spec says how much of it shows.

## References

To add: a top view and a side view of a crimped cap, a bent pried-off cap, and an unused cap.

## Exceptions

None.

## Open

Unchecked estimates: the skirt top and crimped diameters, the shoulder radius, where the inside diameter is measured, the sheet, that crimping leaves the height unchanged, and every 29 mm size but its finish. The era's start: plastic liners came in the 1950s or 1960s, sources disagree. An early tall crown, cork-lined with 24 flutes, about 1892 to the 1950s, could be a variant: its height has no source, cork isn't a shared material, and a variant can only replace its object's material, not one of several. "Unused is never bent" is only in the prose: the block has no way to tie a damage to a state. Plastic screw caps are another shape: whether they are this object's variant or their own object.
