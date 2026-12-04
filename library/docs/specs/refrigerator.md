---
format: 2
name: Refrigerator
status: draft 0.1, 2026-12-04
reference: refrigerator-reference.md
also called: [fridge, fridge-freezer, fridge freezer, refrigerator-freezer, icebox, top-freezer fridge, side-by-side fridge, french door fridge]
group: Appliances
category: Large
id: null                     # not assigned yet
goes with: [range, cardboard box]

tags:
  material: [steel, hard plastic, rubber, glass]
  era: about 1930 to now
  place: [kitchen, curb, junkyard, dump, field, roadside, alley, garage, basement, trailer park]

shape:
  complexity: body with details
  recipe: panel box, a box with rounded edges whose front is cut into doors, with shared details placed on it (new)
  sizes:                     # mm, outside. Depth is overall as makers list it, usually with handles. The anchor is real, rounded to 1 mm
    width:             {anchor: 756, range: [550, 920]}
    height:            {anchor: 1673, range: [1200, 2030]}
    depth:             {anchor: 797, range: [550, 950]}
    freezer door:      {ratio: 0.3, of: height}     # top freezer, bottom freezer and French door drawer
    freezer side:      {ratio: 0.42, of: width}     # side by side only
    door thickness:    {anchor: 60, range: [40, 100]}
    edge round:        {anchor: 15, range: [5, 120]}
    handle length:     {anchor: 380, range: [150, 1000]}
    toe grille height: {anchor: 100, range: [60, 150]}
  loose parts: [doors, handles, shelves, crisper drawers, door bins]
  fixed details:
    - door gasket, a rubber strip round the inside edge of each door
    - hinge covers, at the top and bottom corners on the hinge side
    - toe grille, across the bottom of the front
    - liner, the white plastic inside, with ribs that hold the shelves

variants:                    # each one writes only what differs from the object
  top freezer:        {era: about 1955 to now}
  bottom freezer:     {width: 600, height: 1850, depth: 665, era: about 1990 to now}
  side by side:       {width: 911, height: 1791, depth: 922, era: about 1965 to now}
  french door:        {width: 908, height: 1778, depth: 908, era: about 2005 to now}
  early single door:  {width: 660, height: 1473, depth: 610, edge round: 100, era: about 1935 to late 1950s}
each variant: [closed, door open]

picks:
  handle: latch handle, bar handle, full-length pull, or recessed grip
  hinge side: right or left
  shelves: wire or glass
  finish: painted or stainless
  coil: on the back, or under the body behind the toe grille
switches: [ice dispenser]

damage: [dented, bent, crushed from the side, shot, melted]
tints: [body, handles, trim, liner]
labels: true

exceptions: {}
---

# Refrigerator

The facts are in the block above, and this page explains them. Built on the [template](template.md). Sources and reasons: [refrigerator-reference.md](refrigerator-reference.md).

The tall kitchen box that keeps food cold, with a freezer above, below or beside it. Too big to carry off and useless without power, it is left where it stood or dumped on a curb, in a field or at the junkyard, often with its doors taken off.

## Must-haves

1. A tall upright box, taller than wide, with big flat doors filling the front, split into a freezer and the main part.
2. A long handle on the opening edge of each door, and a thin dark seam round each door where the gasket meets the body.
3. Plain smooth sides and top, with no knobs or dials outside, unlike a range or washer.

The early single door overrides the first: one door with no split, and soft rounded top edges.

## Shape

The body is a box with rounded edges, the edge round setting how soft it looks. The front is cut into doors by the variant:

- **Top freezer:** the default. A short freezer door above a tall main door, both hinged on the same side.
- **Bottom freezer:** the same split turned over, with the freezer below. Common in Europe, narrow and tall.
- **Side by side:** two tall doors, the freezer on the left, the narrower one.
- **French door:** two main doors side by side over a full-width freezer drawer that pulls out.
- **Early single door:** one door. The small freezer is a box inside, at the top. Rounded top edges, and a latch handle.

The doors are separate pieces, so they can open, come off or hang loose. Like every loose part, they can be missing. The door gasket, hinge covers and toe grille are in the mesh only as outline; their ribs and slots are in the normal map. A coil on the back is a flat panel with its wire grid in the texture. Feet and rollers are hidden and left out.

Closed, the inside isn't modeled. Door open shows the main door swung wide and the inside: the liner, shelves, crisper drawers at the bottom and bins in the door, all in the one texture set. The freezer door stays shut.

## Goes together

- The latch handle goes only with the early single door and early top freezers, up to about 1960. After that, doors close with a magnetic gasket and the handle is a plain pull.
- The early single door has its coil on the back and wire shelves. Glass shelves come from about the 1990s, and bring in glass as a second material.
- The ice dispenser is only on side by side and French door fridges, on the freezer door or the left door.
- Colors follow era as tints: pastels in the 1950s, coppertone, harvest gold and avocado in the 1960s and 1970s, almond in the 1980s, black and white throughout. These are all the painted finish.
- Stainless is a finish from the 1990s, on the doors and often the sides. It dulls and spots instead of rusting.
- Doors missing goes with any damage. Dumped fridges very often have their doors off, the main door at least.
- Melted acts on the plastic: liner, handles, bins and grille. The steel body only burns its paint, which is a look.
- Labels: a maker's badge on the main door near the top, and an energy sticker on newer fridges.

## References

To add: a top freezer dumped on a curb with its doors off, an early single door rusting in a field, and a side by side with its doors open.

## Exceptions

None. Every variant takes its size class's defaults: the early single door is medium, and the others are large.

## Open

Unchecked: the freezer door and freezer side ratios, door thickness, edge round, handle length, toe grille height, and the eras of the top freezer, bottom freezer, side by side and French door. The early single door's sizes come from one dealer listing. The bottom freezer's freezer is taller than the ratio gives, and a variant can't change a ratio. How far the door swings open, since sizes are in mm. Whether the upright freezer is a variant here, and the 1930s monitor-top fridge, with its round machine on top, a variant or its own object.
