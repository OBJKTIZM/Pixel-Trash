---
format: 5
name: Refrigerator
status: draft 0.2, 2026-12-04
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
  recipe: {name: panel box, joins: none}
  sizes:                     # mm, outside. Depth is overall as makers list it, usually with handles. The anchor is real, rounded to 1 mm
    width:             {anchor: 756, range: [550, 920]}
    height:            {anchor: 1673, range: [1200, 2030]}
    depth:             {anchor: 797, range: [550, 950]}
    freezer door:      {ratio: 0.3, of: height}
    door thickness:    {anchor: 60, range: [40, 100]}
    edge round:        {anchor: 15, range: [5, 120]}
    handle length:     {anchor: 380, range: [150, 1000]}
    toe grille height: {anchor: 100, range: [60, 150]}
  loose parts:
    - doors
    - handles
    - shelves
    - crisper drawers, at the bottom of the inside
    - door bins
  fixed details:
    - door gasket, a rubber strip round the inside edge of each door
    - hinge covers, at the top and bottom corners on the hinge side
  layout:
    front: freezer door (side door) over main door (side door) over toe grille (fixed panel)

variants:                    # each one writes only what differs from the object
  top freezer:        {era: about 1955 to now}
  bottom freezer:
    width: 600
    height: 1850
    depth: 665
    freezer door: {ratio: 0.4}
    layout: {front: main door (side door) over freezer door (side door) over toe grille (fixed panel)}
    era: about 1990 to now
  side by side:
    width: 911
    height: 1791
    depth: 922
    freezer door: {ratio: 0.42, of: width}
    layout:
      front: freezer door (side door) on the left beside main door (side door) on the right, both over toe grille (fixed panel)
    era: about 1965 to now
  french door:
    width: 908
    height: 1778
    depth: 908
    layout: {front: two main doors (side doors) side by side over freezer door (drawer) over toe grille (fixed panel)}
    era: about 2005 to now
  early single door:
    width: 660
    height: 1473
    depth: 610
    edge round: 100
    layout: {front: main door (side door) over toe grille (fixed panel)}
    fixed details:
      - freezer box, a small box inside at the top, with its own small door
    era: about 1935 to late 1950s
each variant: [closed, door open]

picks:
  handle: latch handle, bar handle, full-length pull, or recessed grip
  hinge side: right or left
  shelves: wire or glass
  finish: painted or stainless
  coil: on the back, or under the body behind the toe grille
switches: [ice dispenser]

damage: [dented, bent, crushed from the side, snapped, shot, melted]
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

The body is a box with rounded edges, the edge round setting how soft it looks. Each variant cuts its front as its layout says. Why the fronts differ:

- **Top freezer:** the default, and the simplest split: a short cold box over the main one.
- **Bottom freezer:** the main part is opened most, so it moves up to eye height and the freezer goes below, taller than a top freezer's. Common in Europe, where fridges are narrow and tall.
- **Side by side:** both parts get the full height, so both reach eye height. The freezer is the narrower one.
- **French door:** two narrow doors swing less far into a kitchen than one wide door. The freezer is opened least, so it is a drawer at the bottom.
- **Early single door:** before two-door fridges, the freezer was only a small box inside for ice trays.

The doors are separate pieces, so they can open, come off, or hang off one hinge when snapped. Like every loose part, they can be missing. Feet and rollers are hidden and left out. The liner is the inside's white plastic, a tint of its own.

## Goes together

- The latch handle goes only with the early single door and early top freezers, up to about 1960. After that, doors close with a magnetic gasket and the handle is a plain pull.
- The early single door has its coil on the back and wire shelves. Glass shelves come from about the 1990s, and bring in glass as a second material.
- The ice dispenser is only on side by side and French door fridges, on the freezer door or the left door.
- Colors follow era as tints, from the shared lists' Colors by era. These are all the painted finish.
- Stainless is a finish from the 1990s, on the doors and often the sides. It dulls and spots instead of rusting.
- Snapped leaves a door hanging off one hinge, usually the main door, the heaviest.
- Doors missing goes with any damage. Dumped fridges very often have their doors off, the main door at least.
- Melted acts on the plastic: liner, handles, bins and grille. The steel body only burns its paint, which is a look.
- Labels: a maker's badge on the main door near the top, and an energy sticker on newer fridges.

## References

To add: a top freezer dumped on a curb with its doors off, an early single door rusting in a field, and a side by side with its doors open.

## Exceptions

None. Every variant takes its size class's defaults: the early single door is medium, and the others are large.

## Open

Unchecked: the freezer door ratio and the bottom freezer's and side by side's own ratios, door thickness, edge round, handle length, toe grille height, and the eras of the top freezer, bottom freezer, side by side and French door. The early single door's sizes come from one dealer listing, and its freezer box from general knowledge. Whether the upright freezer is a variant here, and the 1930s monitor-top fridge, with its round machine on top, a variant or its own object.
