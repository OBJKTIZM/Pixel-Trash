---
format: 7
name: Sandbag
status: draft 0.5, 2026-12-06
reference: sandbag-reference.md
also called: [sand bag, sand sack, flood bag, burlap sandbag, hessian sandbag, poly sandbag]
group: Military
category: Fortifications
id: null                     # not assigned yet
goes with: [sandbag wall section, barrier basket, entrenching tool, ammo crate]

tags:
  material: [woven plastic, fabric]
  era: about 1900 to now
  place: [trench, checkpoint, roadblock, bunker, window, doorway, rooftop, riverbank, flooded street, camp]

shape:
  complexity: irregular
  recipe: {name: soft lump, rests: lying}
  sizes:                     # mm. Flat sizes are the empty bag laid flat, as sold. Filled sizes are the laid and tamped bag, body only, and are estimates
    flat width:         {anchor: 356, range: [300, 432], outline: false}
    flat length:        {ratio: 1.854, range: [1.7, 2.4], of: flat width, outline: false}   # at least 1.7 widths, so the cloth reaches over the body, both ends and the neck
    filled length:      {ratio: 0.6, of: flat length}     # lying, the bottom is pressed flat along all of it; across, over two thirds of the width
    gather length:      {ratio: 0.1, of: filled length}   # tied: the body's end closing in to the neck's start, short and low, its top sloping down toward the ground, not rounding in like a bottle's shoulder
    filled width:       {ratio: 0.7, of: flat width}
    filled height:      {ratio: 0.33, of: flat width}
    neck:               {ratio: 0.2, of: flat length}
    tie cord thickness: {anchor: 4, range: [2, 6]}
    sand spill length:  {ratio: 0.5, range: [0.3, 0.8], of: filled length}
    sand spill height:  {ratio: 0.3, range: [0.2, 0.5], of: filled height}
    sand spill width:   {ratio: 0.6, range: [0.4, 0.8], of: sand spill length}   # out from the bag; the length runs along it
  loose parts: []
  fixed details:
    - tie cord, two turns round the neck's pinch with two loose ends, printed; folded under, untied and tucked under the bag with the neck, so neither printed nor marked
    - seam, across the closed end, printed

variants:                    # each one writes only what differs from the object
  woven plastic bag:
    material: woven plastic
    era: 1970s to now
    tints: {bag: white or green or tan or black or orange, tie cord: green or white or black}
  hessian bag:
    flat length: {ratio: 2.354}
    material: fabric
    without: [melted]
    tints: {bag: brown, tie cord: pale tan}
each variant:
  - filled
  - empty, with no lump and no closure, the tie cord hanging loose

picks:
  lump: laid and tamped, loosen, slump, or set hard with cement
  closure: tied with its cord, or folded under the bag
switches:
  - sand spill, a low oval heap in front of a torn or shot bag, under the opening, its length along the bag

damage: [torn, shot, melted]
tints:
  bag: white or green or tan or black or orange or brown   # every bag's colors; each variant sets its own
  tie cord: green or white or black or pale tan
  sand: tan or gray-brown                                   # the spill and what shows through openings
labels: false

exceptions: {}
---

# Sandbag

The facts are in the block above, and this page explains them. Built on the [template](template.md) and the [soft lump](../recipes/soft-lump.md) recipe, which holds what every bag shares. Sources and reasons: [sandbag-reference.md](sandbag-reference.md).

A woven sack filled with sand or earth, tied at the neck and laid like a brick. Soldiers and flood crews stack thousands of them and leave them behind, so they line every old checkpoint, window and riverbank, split, sun-rotted and half buried.

## Must-haves

1. A flat, heavy pillow lying flat, a long side to the front.
2. One end gathered into a tied neck, or folded under; the other end square.
3. Matte cloth, not shiny film, with soft creases where it wraps the sand.

All three show from the default hero angle at 2 m: the neck is on the side the hero angle turns toward, and the square end shows in the outline. The seam across the closed end faces away, so it is a detail, not a must-have. So is the weave: at 2 m it is a faint grid at best. The empty state overrides the first: a crumpled flat sack, with no lump.

## Shape

This is an irregular object, like the [filled trash bag](filled-trash-bag.md), and it uses the same recipe, but it lies with the neck at one end. The flat sizes are the real ones, the bag as sold. Bags keep about the same width and differ in length, so the flat length is a share of the flat width. It never drops so low that the cloth can't reach over the body, both ends and the neck, or that the bag stops having a long side. The filled sizes follow from the flat ones and measure the body only; the neck is the unfilled part beyond it. The bag is filled half to two-thirds full. The cloth wraps the rounded block a little loose, and the slack gathers in creases along the top edges. The block keeps its full width almost to the neck: the gather is the last tenth of its length, low and flat, since a gather that tapers slowly and rounds in reads as a bottle's shoulder at 2 m. Its bottom is flat all along its length, square end to gather, and across two thirds of its width.

The lump pick says how the bag has settled. Laid and tamped is the first lump, the one the filled sizes measure, so it is not a move: the way bags are laid in a wall. The others are the recipe's moves from it: loosen for a bag just filled and dropped, slump for one half full. Set hard with cement keeps its own words, because it differs from every move: it changes no size, only the surface. The bag was filled with a dry soil and cement mix that has set, so it keeps the laid and tamped shape but is rigid, the weave's pattern pressed into a stone surface where the bag has rotted away.

The tie cord is too thin to model at 2 m, so it is printed. A bag folded under is untied: flood crews fill it and fold the open end under, so its own weight holds it shut, and any cord goes under with the neck, out of sight. Sand is not modeled inside the bag. A wall of sandbags is made by the pile builder from these bags, laid and tamped.

## Goes together

- Woven plastic bags go brittle in the sun, fade and shred into loose threads. Hessian bags rot: they go dark, the weave opens and sand leaks out. Both are looks, and torn is the shape they end in.
- Set hard with cement doesn't tear, slump or melt; it cracks, which is a look until a spec needs cracked here.
- Torn splits the weave lengthwise along the top, near the front edge where it faces the hero angle, over about half the body, with ragged edges and sand behind.
- Shot puts three to five small holes in the front face, each with a streak of sand printed below it, since a hole alone is too small to read at 2 m.
- Melted is only for woven plastic: hessian is fabric, which burns. The sand keeps its shape, so unlike the shared default the bag sinks only a little, and the cloth shrinks back into fused, beaded holes with sand showing through.

## References

To add: a laid sandbag wall seen from the end, a single loose bag, and a row of sun-shredded white bags.

## Exceptions

None. Both variants are medium. Folded under has no neck standing out, so it comes in under medium's lowest triangle count; the bottom of a range is a guide, so that needs no exception.

## Open

The filled sizes, the neck, the gather length, the flat length's shares, the cord thickness, the spill's shares and the woven plastic era are estimates, unchecked, and so are the colors each variant takes. The hessian size is unchecked. Whether the creases read at 2 m on a pale bag. Whether sun shredding is a damage shape. Whether the sandbag wall section is an object, or the pile builder's work.
