---
format: 7
name: Refrigerator
status: draft 0.4, 2026-12-06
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
  sizes:                     # mm, outside. Depth is overall, from the back of the coil to the front of the handles. The anchor is real, rounded to 1 mm
    width:             {anchor: 756, range: [550, 920]}
    height:            {anchor: 1673, range: [1200, 2030]}
    depth:             {anchor: 797, range: [550, 950]}
    freezer door:      {ratio: 0.3, range: [0.27, 0.36], of: height}   # door edge to door edge; on the French door, the drawer's front
    door thickness:    {anchor: 60, range: [40, 100]}
    edge round:        {anchor: 15, range: [5, 120]}     # the body's top edges and upright corners; the doors' outlines follow it, their own front edges round by at most half their thickness
    handle length:     {ratio: 0.227, range: [0.1, 0.25], of: height}   # a bar on any door; under the freezer door's lowest share, so it fits the shortest door
    toe grille height: {anchor: 100, range: [60, 150]}
    ice dispenser width:  {ratio: 0.25, range: [0.2, 0.3], of: width}
    ice dispenser height: {ratio: 0.2, range: [0.15, 0.25], of: height}
    coil width:        {ratio: 0.7, of: width}
    coil height:       {ratio: 0.6, of: height}
    door angle:        {anchor: 90, range: [45, 130], unit: degrees}   # how far an open door swings, from shut
  loose parts:
    - doors
    - handles
    - shelves
    - crisper drawers, two side by side at the bottom of the inside
    - door bins, three on the back of each side door
  fixed details:
    - door gasket, a rubber strip round the inside edge of each door
    - hinge covers, at the top and bottom corners on the hinge side
    - condenser coil, a see-through grid where the coil pick puts it, inside the depth
  layout:
    front: freezer door (side door) over main door (side door) over toe grille (fixed panel)

variants:                    # each one writes only what differs from the object
  top freezer:        {without: [ice dispenser width, ice dispenser height], era: about 1955 to now}
  bottom freezer:
    without: [ice dispenser width, ice dispenser height]
    width: 600
    height: 1850
    depth: 665
    freezer door: {ratio: 0.4, range: [0.33, 0.42]}
    layout: {front: main door (side door) over freezer door (side door) over toe grille (fixed panel)}
    era: about 1990 to now
  side by side:
    width: 911
    height: 1791
    depth: 922
    freezer door: {ratio: 0.42, range: [0.38, 0.46], of: width}
    layout: {front: freezer door (side door) on the left beside main door (side door) over toe grille (fixed panel)}
    switches:
      - ice dispenser, a dark recess in the freezer door, its middle at chest height
    era: about 1965 to now
  french door:
    width: 908
    height: 1778
    depth: 908
    layout: {front: two main doors (side doors) side by side over freezer door (drawer) over toe grille (fixed panel)}
    switches:
      - ice dispenser, a dark recess in the left main door, its middle at chest height
    each variant: [closed, main doors open at door angle]
    era: about 2005 to now
  early single door:
    width: 660
    height: 1473
    depth: 610
    edge round: 100
    without: [freezer door, ice dispenser width, ice dispenser height]
    layout: {front: main door (side door) over toe grille (fixed panel)}
    fixed details:
      - freezer box, a small box across the top of the inside, about half its width and a sixth of its height, with its own small door
    handle: latch handle
    shelves: wire
    coil: on the back
    era: about 1935 to late 1950s
each variant: [closed, main door open at door angle]

picks:
  handle: bar handle, latch handle, full-length pull or recessed grip
  hinge side: right or left
  shelves: wire or glass
  finish: painted or stainless
  coil: on the back, or under the body behind the toe grille
switches: []

damage: [dented, bent, crushed from the side, snapped, shot, melted]
tints:
  body: white or pastel or coppertone or harvest gold or avocado or almond or black
  handles: chrome
  trim: chrome
  liner: white
labels: true

exceptions: {}
---

# Refrigerator

The facts are in the block above, and this page explains them. Built on the [template](template.md) and the [panel box](../recipes/panel-box.md) recipe. Sources and reasons: [refrigerator-reference.md](refrigerator-reference.md).

The tall kitchen box that keeps food cold, with a freezer above, below or beside it. Too big to carry off and useless without power, it is left where it stood or dumped on a curb, in a field or at the junkyard, often with its doors taken off.

## Must-haves

1. A tall upright box, taller than wide, with big flat doors filling the front, split into a freezer and the main part.
2. A long handle on the opening edge of each door, and a thin dark seam round each door where it meets the body or the next door.
3. Plain smooth sides and top, with no knobs or dials outside, unlike a range or washer.

All three show from the hero angle at 3 m. The seam between stacked doors used to read only as a pale groove from above; the recipe now darkens each door's own edges, so it reads there too. The early single door overrides the first: one door with no split, and soft rounded top edges.

## Shape

The body is a box with rounded edges. The edge round is the radius of the body's top edges and upright corners, the soft top a 1950s fridge shows from the front and the side. The doors follow it in their outline; their own front edges round by no more than half their thickness, so a round larger than a door is thick still builds. Each variant cuts its front as its layout says. Why the fronts differ:

- **Top freezer:** the default, and the simplest split: a short cold box over the main one.
- **Bottom freezer:** the main part is opened most, so it moves up to eye height and the freezer goes below, taller than a top freezer's. Common in Europe, where fridges are narrow and tall.
- **Side by side:** both parts get the full height, so both reach eye height. The freezer is the narrower one.
- **French door:** two narrow doors swing less far into a kitchen than one wide door. The freezer is opened least, so it is a drawer at the bottom.
- **Early single door:** before two-door fridges, the freezer was only a small box inside for ice trays, so it has no freezer door.

The freezer door is a share with a range on every variant that has one, so the row line between the freezer and the main door can be dragged on its own. A variant that changes the share gives its own range: the bottom freezer's stops short of the main door's height, so the main part always stays the bigger, and the side by side's stays under half the width, so the freezer is always the narrower. The handle's length is a share of the height, kept under the freezer door's lowest share, so a bar handle fits the shortest door at every size; the full-length pull takes its door's whole length instead. The ice dispenser is a share of the width and height for the same reason, and only the side by side and French door have its sizes. The coil sits inside the depth, which runs from the back of the coil to the front of the handles. Under the body, the coil pick hides it behind the toe grille and its sizes go unused.

The doors are separate pieces, so they can open, come off, or hang off one hinge when snapped. Like every loose part, they can be missing. Feet and rollers are hidden and left out. The liner is the inside's white plastic, a tint of its own.

## Goes together

- The latch handle goes with the early single door, which fixes it, and with early top freezers up to about 1960. After that, doors close with a magnetic gasket and the handle is a plain pull.
- Glass shelves come from about the 1990s, and bring in glass as a second material.
- Colors follow era as tints, from the shared lists' Colors by era. These are all the painted finish.
- Stainless is a finish from the 1990s, on the doors and often the sides. It dulls and spots instead of rusting.
- Snapped breaks the main door's bottom hinge, the heaviest door's, and the door hangs from the top one.
- Doors missing goes with any damage. Dumped fridges very often have their doors off, the main door at least.
- Melted acts on the plastic: liner, handles, bins and grille. The steel body only burns its paint, which is a look.
- Labels: a maker's badge on the main door near the top, the left one of two, and an energy sticker on fridges from about the 1980s.

## References

To add: a top freezer dumped on a curb with its doors off, an early single door rusting in a field, and a side by side with its doors open.

## Exceptions

None. Every variant takes its size class's defaults: the early single door is medium, and the others are large.

## Open

Unchecked: the freezer door ratio, the bottom freezer's and side by side's own ratios, and all three ranges, door thickness, edge round, the handle, ice dispenser and coil shares, the door angle, toe grille height, the energy sticker's start, and the eras of the top freezer, bottom freezer, side by side and French door. The early single door's sizes come from one dealer listing, and its freezer box from general knowledge. Whether the upright freezer is a variant here, and the 1930s monitor-top fridge, with its round machine on top, a variant or its own object.
