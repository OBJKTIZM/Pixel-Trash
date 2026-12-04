---
format: 2
name: Filled trash bag
status: draft 0.1, 2026-12-04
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
  recipe: soft lump, a squashed sphere gathered into a tied neck
  sizes:                     # mm. Flat sizes are the empty bag laid flat, as sold. Filled sizes are the full bag standing, and are estimates
    flat width:    {anchor: 610, range: [430, 965], outline: false}
    flat length:   {anchor: 686, range: [430, 1470], outline: false}
    filled height: {ratio: 0.75, of: flat length}
    filled width:  {ratio: 0.75, of: flat width}
    filled depth:  {ratio: 0.5, of: flat width}
    neck:          {ratio: 0.15, of: flat length}
  loose parts: []
  fixed details: [knot, gathered folds at the neck]

variants:                    # each one writes only what differs from the object
  kitchen bag 13 gal:    {}
  large bag 33 gal:      {flat width: 838, flat length: 991}
  contractor bag 42 gal: {flat width: 838, flat length: 1219}
each variant: [tied, open]

picks:
  lump: full and round, lumpy with hard things inside, slumped half full, or overstuffed
  closure: drawstring tied in a bow, flaps knotted, or twist tie
switches: [corner pressing out]

damage: [torn, flattened, melted]
tints: [film, drawstring]
labels: false

exceptions: {}
---

# Filled trash bag

The facts are in the block above, and this page explains them. Built on the [template](template.md). Sources and reasons: [filled-trash-bag-reference.md](filled-trash-bag-reference.md).

A thin plastic bag stuffed with household trash and tied at the top. When collection stops, they pile up on every curb and in every alley, and they are the clearest sign that a place was abandoned.

## Must-haves

1. A soft, rounded lump, wider at the bottom, that sits slumped on the ground.
2. A gathered neck at the top, closed by a knot or a tied drawstring.
3. Thin, shiny film pulled into folds and creases, with the shapes of what's inside pressing through.

## Shape

This is an irregular object: it varies by hand-described lumps, not by many sizes. The flat sizes are the real ones, the bag as sold. The filled sizes follow from them: a full bag's girth is about twice its flat width, so it ends up a little wider than deep, and the tie-off takes the top of the length. The lump pick then says how full and how even it is:

- **Full and round:** the default. A smooth, heavy teardrop, sitting a little flat where it meets the ground.
- **Lumpy with hard things inside:** the same size, with bulges and flat spots where boxes and bottles press on the film.
- **Slumped half full:** lower and wider, the top half folded over and sagging to one side.
- **Overstuffed:** taller, stretched tight and shiny, the neck short and only just tied.

The outline is in the mesh, the folds and creases in the normal map. Contents are not modeled: they only show as bulges. Spilled trash around a torn bag is made by the pile builder from library objects.

## Goes together

- Tied has the neck closed by the closure pick. Open has the neck loose and folded down, with no knot.
- Drawstring is a kitchen or large bag. Contractor bags close with knotted flaps or a twist tie.
- Contractor bags are usually black; kitchen bags are white, gray or black; large bags black or dark green. A drawstring tint is often red, white or yellow.
- Corner pressing out goes with the lumpy pick. A torn bag splits along a side or at the bottom, where the load pulls; it stays a lump, just with a gap.

## References

To add: a row of full bags on a curb, a slumped half-full bag, and a bag torn open by animals.

## Exceptions

None. Every variant is medium. The check works out the class from the flat sizes, which are longer than the filled bag, but here the class is the same either way.

## Open

The filled sizes and the neck are estimates, unchecked. Whether the drawstring pick needs its own era. Whether the "filled clear bag" in the catalog is its own object, or a see-through look on this one, since its contents show. Whether the "leaf bag" is a variant here, when it is plastic, or another object, when it is a paper sack with a flat bottom. Where hand-described lumps should sit in the block: they are a pick for now.
