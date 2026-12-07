---
format: 7
name: Filled trash bag
status: draft 0.5, 2026-12-06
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
    flat length:   {ratio: 1.125, range: [1.05, 1.55], of: flat width, outline: false}   # never shorter than the width, so the film reaches under the bottom and up to the neck
    filled height: {ratio: 0.6, of: flat length}
    filled width:  {ratio: 0.75, of: flat width}
    filled depth:  {ratio: 0.5, of: flat width}
    neck:          {ratio: 0.15, of: flat length}
    corner reach:  {ratio: 0.125, range: [0.08, 0.2], of: filled width}   # how far the corner's point passes the filled width, from the first lump's side, not from press out's dented surface
  loose parts: []
  fixed details: []

variants:                    # each one writes only what differs from the object
  kitchen bag 13 gal:    {tints: {film: black or white or gray}}
  large bag 33 gal:      {flat width: 838, flat length: {ratio: 1.183}, tints: {film: black or dark green}}
  contractor bag 42 gal: {flat width: 838, flat length: {ratio: 1.455}, without: [drawstring tied in a bow], tints: {film: black}}
each variant:
  - tied
  - open, with no closure and no knot; the folded-down rim lies close against the gather, following it down in soft, uneven folds, not standing off it like a collar

picks:
  lump: full and round, press out, slump, or overstuff
  closure: drawstring tied in a bow, knotted, or twist tie
switches:
  - corner pressing out, with press out only; one sharp point on the right side (+X) at the widest point, passing the filled width by the corner reach

damage: [torn, flattened, melted]
tints:
  film: black or white or gray or dark green   # every bag's colors; each variant sets its own
  tie: red or white or yellow or green         # the drawstring or twist tie
labels: false

exceptions: {}
---

# Filled trash bag

The facts are in the block above, and this page explains them. Built on the [template](template.md) and the [soft lump](../recipes/soft-lump.md) recipe, which holds what every bag shares. Sources and reasons: [filled-trash-bag-reference.md](filled-trash-bag-reference.md).

A thin plastic bag stuffed with household trash and tied at the top. When collection stops, they pile up on every curb and in every alley, and they are the clearest sign that a place was abandoned.

## Must-haves

1. A soft, rounded lump that sits slumped on the ground.
2. A gathered neck at the top, closed by a drawstring bow, a knot or a twist tie.
3. Thin, shiny film drawn into folds that run down from the neck.

All three show from the default hero angle at 2 m on the tied bag, as the probe found. The open state overrides the second: no closure, and the neck folded down round a wide, shallow mouth with a dark inside. The recipe builds that mouth shallow and opened toward the camera, so its floor shows from the default hero angle; the probe's deeper mouth hid behind its own front edge.

The shapes of what's inside pressing through are not a must-have. The first lump is smooth, and those shapes belong to the press out lump.

## Shape

This is an irregular object: it varies by a few lumps, not by many sizes. It stands, neck up. The flat sizes are the real ones, the bag as sold. The flat length is a share of the flat width and never shorter than it: a bag wider than it is long has too little film to reach under the bottom, up the side and into the neck. The filled sizes follow from the flat ones and measure the body only; the neck stands above it. A full bag ends up a little wider than deep.

The lump pick says how full and how even the bag is. Full and round is the first lump, the one the filled sizes measure, so it is not a move: a smooth, heavy teardrop with folds but no shapes showing. The others are the recipe's moves from it: press out for boxes and bottles pushing on the film, slump for a bag half full, overstuff for one stretched tight and shiny and only just tied.

The corner pressing out is one hard thing inside, like a box's corner, poking the film out into a sharp point. It sits on the side the hero angle turns toward, so it shows in the outline. Its reach is measured from the filled width, the first lump's side, so press out's dents there never shorten it: the point always passes the filled width by the corner reach.

Contents are not modeled. Spilled trash round a torn bag is made by the pile builder from library objects.

## Goes together

- The closure pick alone decides what closes the neck, so a bag has a knot only when it is knotted, and an open bag has no closure at all.
- Drawstring bags are kitchen and large bags. The contractor bag has no drawstring, so it is knotted or takes a twist tie.
- Torn is a ragged split, not a clean cut, low on the front right where the load pulls, with a flap of film hanging by one end and the dark inside behind it.
- Flattened lays the neck and its closure out toward the front, so the bag still reads as a bag and not a puddle.
- Melted keeps the neck and its closure, shrunk, standing above the spread skirt, for the same reason.

## References

To add: a row of full bags on a curb, a slumped half-full bag, and a bag torn open by animals.

## Exceptions

None. Every variant is medium. The tie or knot counts its triangles apart, so the knotted contractor bag, the smallest build, may come in under medium's lowest count without its knot; the bottom of a range is a guide, so that needs no exception.

## Open

The filled sizes, the neck, the flat length's shares and the corner reach are estimates, unchecked, and so is the contractor bag being black only. Whether the drawstring needs its own era. Whether the "filled clear bag" in the catalog is its own object, or a see-through look on this one, since its contents show. Whether the "leaf bag" is a variant here, when it is plastic, or another object, when it is a paper sack with a flat bottom. Whether the corner shows from the default hero angle now that it always passes the filled width; the second probe found it barely did.
