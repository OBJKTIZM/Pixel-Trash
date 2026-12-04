---
format: 5
name: Filled trash bag
status: draft 0.2, 2026-12-04
reference: filled-trash-bag-reference.md
also called: [garbage bag, trash sack, garbage sack, bin bag, bin liner, refuse sack, kitchen bag, contractor bag]
group: Debris
category: Piles & bales
id: null                     # not assigned yet
goes with: [trash can, dumpster, twist tie]

tags:
  material: plastic film
  era: late 1960s to now
  place: [curb, alley, dumpster, roadside, ditch, apartment hallway, landfill, camp]

shape:
  complexity: irregular
  recipe: {name: soft lump, rests: standing}
  sizes:                     # mm. Flat sizes are the empty bag laid flat, as sold. Filled sizes are the full bag standing, body only, and are estimates
    flat width:    {anchor: 610, range: [430, 965], outline: false}
    flat length:   {anchor: 686, range: [430, 1470], outline: false}
    filled height: {ratio: 0.6, of: flat length}
    filled width:  {ratio: 0.75, of: flat width}
    filled depth:  {ratio: 0.5, of: flat width}
    neck:          {ratio: 0.15, of: flat length}
  loose parts: []
  fixed details:
    - knot, closing the top of the neck

variants:                    # each one writes only what differs from the object
  kitchen bag 13 gal:    {}
  large bag 33 gal:      {flat width: 838, flat length: 991}
  contractor bag 42 gal: {flat width: 838, flat length: 1219}
each variant: [tied, open]

picks:
  lump: full and round, press out, slump, or overstuff
  closure: drawstring tied in a bow, flaps knotted, or twist tie
switches: [corner pressing out]

damage: [torn, flattened, melted]
tints: [film, drawstring]
labels: false

exceptions: {}
---

# Filled trash bag

The facts are in the block above, and this page explains them. Built on the [template](template.md) and the [soft lump](../recipes/soft-lump.md) recipe, which holds what every bag shares. Sources and reasons: [filled-trash-bag-reference.md](filled-trash-bag-reference.md).

A thin plastic bag stuffed with household trash and tied at the top. When collection stops, they pile up on every curb and in every alley, and they are the clearest sign that a place was abandoned.

## Must-haves

1. A soft, rounded lump that sits slumped on the ground.
2. A gathered neck at the top, closed by a knot or a tied drawstring.
3. Thin, shiny film pulled into folds and creases, with the shapes of what's inside pressing through.

## Shape

This is an irregular object: it varies by a few lumps, not by many sizes. It stands, neck up. The flat sizes are the real ones, the bag as sold. The filled sizes follow from them and measure the body only; the neck stands above it. A full bag's girth is about twice its flat width, so it ends up a little wider than deep. The length loses the rounding under the bottom and the neck at the top.

The lump pick says how full and how even the bag is. Full and round is the first lump, the one the filled sizes measure, so it is not a move: a smooth, heavy teardrop. The others are the recipe's moves from it: press out for boxes and bottles pushing on the film, slump for a bag half full, overstuff for one stretched tight and shiny and only just tied.

Contents are not modeled. Spilled trash round a torn bag is made by the pile builder from library objects.

## Goes together

- Tied takes the closure pick. Open takes none.
- Drawstring is a kitchen or large bag. Contractor bags close with knotted flaps or a twist tie.
- Contractor bags are usually black; kitchen bags are white, gray or black; large bags black or dark green. A drawstring tint is often red, white or yellow.
- Corner pressing out goes with press out.

## References

To add: a row of full bags on a curb, a slumped half-full bag, and a bag torn open by animals.

## Exceptions

None. Every variant is medium; the class comes from the filled sizes, since the flat sizes are not the outline.

## Open

The filled sizes and the neck are estimates, unchecked. Whether the drawstring pick needs its own era. Whether the "filled clear bag" in the catalog is its own object, or a see-through look on this one, since its contents show. Whether the "leaf bag" is a variant here, when it is plastic, or another object, when it is a paper sack with a flat bottom. Whether the open state's printed mouth reads from above, where you can look into it; a probe should check.
