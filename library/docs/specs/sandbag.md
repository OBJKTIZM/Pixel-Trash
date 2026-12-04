---
format: 3
name: Sandbag
status: draft 0.1, 2026-12-04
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
  recipe: soft lump, a squashed pillow lying on its side, the neck tied or folded under
  sizes:                     # mm. Flat sizes are the empty bag laid flat, as sold. Filled sizes are the laid and tamped bag, and are estimates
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
  lump: laid and tamped, loose and rounded, slumped half full, or set hard with cement
  closure: tied with its cord, or folded under the bag
switches:
  - sand spill, a low heap beside a torn or shot bag

damage: [torn, shot, melted]
tints: [bag, tie cord]
labels: false

exceptions: {}
---

# Sandbag

The facts are in the block above, and this page explains them. Built on the [template](template.md). Sources and reasons: [sandbag-reference.md](sandbag-reference.md).

A woven sack filled with sand or earth, tied at the neck and laid like a brick. Soldiers and flood crews stack thousands of them and leave them behind, so they line every old checkpoint, window and riverbank, split, sun-rotted and half buried.

## Must-haves

1. A flat, heavy pillow with soft, rounded edges, lying on its long side.
2. One end closed by a tied neck or a flap folded under; the other end square and seamed.
3. A coarse woven surface, pulled tight where the sand presses out.

The empty state overrides the first: a crumpled flat sack, with no lump.

## Shape

This is an irregular object, like the [filled trash bag](filled-trash-bag.md), and it uses the same soft lump recipe. The difference is the pose: a trash bag stands on its bottom with the neck up, a sandbag lies on its side with the neck at one end. The flat sizes are the real ones, the bag as sold. The filled sizes follow from them: the bag is filled half to two-thirds full, and its girth, twice the flat width, wraps a squat, rounded block. The neck is the unfilled part, gathered and tied, or laid flat and folded under. The lump pick says how it has settled:

- **Laid and tamped:** the default, the way bags are laid in a wall. A flat pillow, top and bottom pressed flat, ends square, edges soft.
- **Loose and rounded:** just filled and dropped. Thicker and shorter, the sand settled to the closed end, the top rounded.
- **Slumped half full:** low and long, the sand pooled at the closed end and the rest lying flat.
- **Set hard with cement:** filled with a dry soil and cement mix that has set. The laid and tamped shape, but rigid: the weave's pattern pressed into a stone surface, which shows where the bag has rotted away.

The outline is in the mesh; the weave, the seams and the creases at the neck are in the normal map. Sand is not modeled inside the bag. A wall of sandbags is made by the pile builder from these bags, laid and tamped.

## Goes together

- Filled takes the lump and closure picks. Empty takes neither: it is the flat bag, crumpled, with the tie cord hanging loose.
- Woven plastic bags are white, green, tan or black, sometimes orange for floods. Hessian bags are brown.
- Hessian bags rot: they go dark, the weave opens and sand leaks out. Woven plastic bags go brittle in the sun, fade and shred into loose threads. Both are looks, and torn is the shape they end in.
- Melted is only for woven plastic. Set hard with cement doesn't tear or slump; it cracks, which is a look until a spec needs cracked here.
- The sand spill goes with torn or shot.

## References

To add: a laid sandbag wall seen from the end, a single loose bag, and a row of sun-shredded white bags.

## Exceptions

None. Both variants are medium. The flat length is longer than the filled bag; the check skips it, and the class comes from the filled length.

## Open

The filled sizes, the neck and the woven plastic era are estimates, unchecked. The hessian size is unchecked. Woven plastic is a proposed material in the shared lists. The lump pick changes the filled sizes (slumped is lower and longer), but the block can only give the default's ratios. In the empty state the flat sizes become the outline, which the block can't say. Whether sun shredding is a damage shape. Whether the sandbag wall section is an object, or the pile builder's work.
