---
format: 5
name: Sandbag
status: draft 0.2, 2026-12-04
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
    flat width:    {anchor: 356, range: [300, 460], outline: false}
    flat length:   {anchor: 660, range: [560, 900], outline: false}
    filled length: {ratio: 0.6, of: flat length}
    filled width:  {ratio: 0.7, of: flat width}
    filled height: {ratio: 0.33, of: flat width}
    neck:          {ratio: 0.2, of: flat length}
  loose parts: []
  fixed details:
    - tie cord, round the mouth
    - seam, across the closed end

variants:                    # each one writes only what differs from the object
  woven plastic bag: {material: woven plastic, era: 1970s to now}
  hessian bag:       {flat length: 838, material: fabric}
each variant: [filled, empty]

picks:
  lump: laid and tamped, loosen, slump, or set hard with cement
  closure: tied with its cord, or folded under the bag
switches:
  - sand spill, a low heap beside a torn or shot bag

damage: [torn, shot, melted]
tints: [bag, tie cord]
labels: false

exceptions: {}
---

# Sandbag

The facts are in the block above, and this page explains them. Built on the [template](template.md) and the [soft lump](../recipes/soft-lump.md) recipe, which holds what every bag shares. Sources and reasons: [sandbag-reference.md](sandbag-reference.md).

A woven sack filled with sand or earth, tied at the neck and laid like a brick. Soldiers and flood crews stack thousands of them and leave them behind, so they line every old checkpoint, window and riverbank, split, sun-rotted and half buried.

## Must-haves

1. A flat, heavy pillow lying on its long side.
2. One end closed by a tied neck or a flap folded under; the other end square and seamed.
3. A coarse woven surface, pulled tight where the sand presses out.

The empty state overrides the first: a crumpled flat sack, with no lump.

## Shape

This is an irregular object, like the [filled trash bag](filled-trash-bag.md), and it uses the same recipe, but it lies with the neck at one end. The flat sizes are the real ones, the bag as sold. The filled sizes follow from them and measure the body only; the neck is the unfilled part beyond it. The bag is filled half to two-thirds full, and its girth, twice the flat width, wraps a squat, rounded block.

The lump pick says how the bag has settled. Laid and tamped is the first lump, the one the filled sizes measure, so it is not a move: the way bags are laid in a wall. The others are the recipe's moves from it: loosen for a bag just filled and dropped, slump for one half full. Set hard with cement keeps its own words, because it differs from every move: it changes no size, only the surface. The bag was filled with a dry soil and cement mix that has set, so it keeps the laid and tamped shape but is rigid, the weave's pattern pressed into a stone surface where the bag has rotted away.

Sand is not modeled inside the bag. A wall of sandbags is made by the pile builder from these bags, laid and tamped.

## Goes together

- Filled takes the lump and closure picks. Empty takes neither.
- Woven plastic bags are white, green, tan or black, sometimes orange for floods. Hessian bags are brown.
- Hessian bags rot: they go dark, the weave opens and sand leaks out. Woven plastic bags go brittle in the sun, fade and shred into loose threads. Both are looks, and torn is the shape they end in.
- Melted is only for woven plastic. Set hard with cement doesn't tear or slump; it cracks, which is a look until a spec needs cracked here.
- The sand spill goes with torn or shot.

## References

To add: a laid sandbag wall seen from the end, a single loose bag, and a row of sun-shredded white bags.

## Exceptions

None. Both variants are medium; the class comes from the filled sizes, since the flat sizes are not the outline.

## Open

The filled sizes, the neck and the woven plastic era are estimates, unchecked. The hessian size is unchecked. Woven plastic is a proposed material in the shared lists. In the empty state the flat sizes become the outline, which the block can't say. Whether sun shredding is a damage shape. Whether the sandbag wall section is an object, or the pile builder's work.
