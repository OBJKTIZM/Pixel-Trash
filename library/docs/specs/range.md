---
format: 4
name: Range
status: draft 0.1, 2026-12-04
reference: range-reference.md
also called: [stove, cooker, cookstove, oven, kitchen stove, gas stove, electric stove, gas range, electric range, cooking range, stove and oven]
group: Appliances
category: Large
id: null                     # not assigned yet
goes with: [refrigerator, range hood, cooking pot, frying pan]

tags:
  material: [steel, glass, hard plastic]
  era: about 1915 to now
  place: [kitchen, curb, junkyard, dump, field, roadside, alley, trailer park, garage]

shape:
  complexity: body with details
  recipe: panel box, the front cut into an oven door, a drawer and sometimes a control strip, with burners placed on the top and a backguard raised at the back
  sizes:                     # mm, outside. Height is to the top of the backguard. Depth is as makers list it; whether it takes in the handle is unclear. The anchor is real, rounded to 1 mm
    width:          {anchor: 762, range: [500, 1020]}
    height:         {anchor: 1200, range: [900, 1270]}
    depth:          {anchor: 730, range: [530, 760]}
    cooktop height: {anchor: 914, range: [830, 940]}
    oven door:      {ratio: 0.55, of: cooktop height}
    drawer:         {ratio: 0.17, of: cooktop height}
    oven window:    {ratio: 0.6, of: width}
    edge round:     {anchor: 6, range: [2, 50]}
  loose parts:
    - oven door, hinged along the bottom of the front
    - drawer, under the oven door
    - handle, a bar handle across the top of the oven door
    - knobs, on the backguard or along the front below the cooktop
    - burners, set into the top, with their grates or drip pans
    - oven racks, inside the oven
  fixed details:
    - backguard, a raised panel along the back of the top, holding knobs and a clock
    - door window, in the middle of the oven door
    - oven vent, a slot at the back of the top or in the backguard
    - toe kick, a recessed strip across the bottom of the front
    - oven, the enameled box inside, with ribs that hold the racks

variants:                    # each one writes only what differs from the object
  freestanding 30 inch: {era: about 1950 to now}
  apartment 20 inch:    {width: 508, height: 1029, depth: 629, era: about 1950 to now}
  wide 40 inch:         {width: 1003, height: 1168, depth: 699, era: about 1945 to late 1960s}
  european 60 cm:       {width: 600, height: 900, depth: 600, cooktop height: 900, era: about 1970 to now}
  early on legs:        {width: 1016, height: 1264, depth: 533, cooktop height: 838, leg height: {anchor: 502}, era: about 1915 to late 1930s}
each variant: [closed, oven door open]

picks:
  cooktop: gas burners under grates, coil elements over drip pans, or a smooth glass top
  burner count: four in a square, or six in two rows
  knobs: on the backguard, or along the front
  backguard: tall panel with a clock, low strip, or none
  finish: enameled, painted or stainless
switches: [oven window, clock]

damage: [dented, bent, crushed from the side, shattered, shot, melted]
tints: [body, trim, knobs, cooktop]
labels: true

exceptions: {}
---

# Range

The facts are in the block above, and this page explains them. Built on the [template](template.md). Sources and reasons: [range-reference.md](range-reference.md).

The kitchen box with burners on top and an oven below, run on gas or electricity. It weighs too much to carry far and is useless without fuel or power, so it stays in the ruined kitchen or ends up on a curb, in a field or at the junkyard, its grates and knobs gone.

## Must-haves

1. A waist-high box with a flat top holding four or more burners, and a wide oven door filling most of the front below.
2. A row of knobs, on a raised panel at the back or along the front under the cooktop.
3. A handle across the top of the oven door, often over a dark glass window.

The early range on legs overrides the first: the oven sits beside the burners and higher up, and the whole body stands on four legs off the floor.

## Shape

The body is a panel box. The front is cut into the oven door, with the drawer below it and, when the knobs are on the front, a control strip above it. The top holds the burners. The backguard is a second, thin box raised along the back of the top. The variants:

- **Freestanding 30 inch:** the default. A tall backguard with knobs and a clock, four burners, one oven and a drawer.
- **Apartment 20 inch:** the same, narrow, with a low backguard and the knobs along the front.
- **Wide 40 inch:** the 1950s and 1960s range. Six burners, or four with a griddle, and often two ovens side by side under a tall backguard with a clock.
- **European 60 cm:** no backguard, so the height is the cooktop height. The knobs are along the front, often with a grill drawer instead of a storage drawer.
- **Early on legs:** two boxes side by side. The oven box sits on the left and higher, the cooktop box on the right, both on four legs, so the floor shows underneath.

The handle, knobs, burners, door window and oven racks are shared details, with their designs and sizes in the [shared lists](../shared-lists.md). The oven door and drawer are separate pieces, so they can open, come off or be missing. Like every loose part, so can the knobs, burners with their grates or drip pans, and racks. Gas grates follow the rule for grilles: see-through panels, not modeled bars. A coil element is a flat ring with its turns in the normal map. The toe kick and vent are outline only.

Closed, the oven isn't modeled; the door window shows it. Oven door open shows the door hinged down flat and the oven: its walls, the racks and the broiler at the top, all in the one texture set.

## Goes together

- The cooktop pick decides the burners. Gas brings grates and rings, coils bring drip pans, and the glass top has neither: its rings are printed on the glass. The glass top is electric, from about the 1970s, and brings glass as a material.
- The oven window is glass too. Most ranges since the 1950s have one; early and cheap ones don't.
- Six burners go only with the wide 40 inch, and early ranges on legs.
- With the backguard picked as none, the knobs go along the front and the height drops to the cooktop height. The European 60 cm always has none.
- The clock goes only with a tall backguard.
- Painted and enameled ranges take the [colors by era](../shared-lists.md#colors-by-era) as tints. Black glass tops and stainless come later, from about the 1990s.
- Enameled steel is the usual finish, on the top, front and door; the shared Finishes say how it ages. Sides are often painted. Stainless is from the 1990s.
- Missing grates, knobs and burners go with any damage. Dumped ranges very often have them gone.
- Shattered acts on the glass: the window or the glass top. Melted acts on the knobs and handle. The steel only burns its enamel and paint, which is a look.
- Labels: a maker's badge on the backguard or oven door, and a model plate inside the drawer.

## References

To add: a range dumped on a curb with its grates gone, a 1950s 40 inch range rusting in a field, and a range with its oven door open.

## Exceptions

None. Every variant is medium, and takes its size class's defaults.

## Open

Unchecked: depth, the oven door, drawer and window ratios, the edge round, the European 60 cm sizes, and the eras of every variant but the early one's 1930s end. The early range's depth may leave out its handles. Gas grates are often cast iron, which isn't a material yet, so they are steel here. Whether see-through grates look too thin from above. Leg height is 0 on every variant but the early one. With no backguard, a pick sets the height, which picks can't do yet. Whether the slide-in range is a variant, and whether the old wood or coal kitchen stove is its own object.
