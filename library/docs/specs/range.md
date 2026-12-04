---
format: 5
name: Range
status: draft 0.2, 2026-12-04
reference: range-reference.md
also called: [stove, cooker, cookstove, oven, kitchen stove, gas stove, electric stove, gas range, electric range, cooking range, stove and oven]
group: Appliances
category: Large
id: null                     # not assigned yet
goes with: [refrigerator, range hood, cooking pot, frying pan]

tags:
  material: [steel, cast iron, glass, hard plastic]
  era: about 1915 to now
  place: [kitchen, curb, junkyard, dump, field, roadside, alley, trailer park, garage]

shape:
  complexity: body with details
  recipe: {name: panel box, joins: raised slab}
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
    - oven door
    - drawer
    - handle, a bar handle on the oven door
    - knobs, where the knobs pick puts them
    - burners, set into the top, with their grates or drip pans
    - oven racks, inside the oven
  fixed details:
    - backguard, a raised panel along the back of the top, holding knobs and a clock
    - door window, in the middle of the oven door
    - oven vent, a slot at the back of the top or in the backguard
  layout:
    boxes: one body, as tall as the cooktop height
    front: oven door (drop-down door) over drawer (drawer) over toe kick (fixed panel, recessed)

variants:                    # each one writes only what differs from the object
  freestanding 30 inch: {era: about 1950 to now}
  apartment 20 inch:    {width: 508, height: 1029, depth: 629, era: about 1950 to now}
  wide 40 inch:
    width: 1003
    height: 1168
    depth: 699
    oven window: {ratio: 0.3}
    layout:
      front: two oven doors (drop-down doors) side by side over two drawers (drawers) side by side over toe kick (fixed panel, recessed)
    era: about 1945 to late 1960s
  european 60 cm:       {width: 600, height: 900, depth: 600, cooktop height: 900, recipe: {joins: none}, backguard: none, knobs: along the front, era: about 1970 to now}
  early on legs:
    width: 1016
    height: 1264
    depth: 533
    cooktop height: 838
    leg height: {anchor: 502}
    recipe: {joins: [side by side, on legs]}
    backguard: none
    knobs: along the front
    layout:
      boxes: oven box on the left, the taller; cooktop box on the right, as tall as the cooktop height
      front: on the oven box, oven door (drop-down door) over broiler door (drop-down door); on the cooktop box, drawer (drawer)
    era: about 1915 to late 1930s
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

The body is a panel box as tall as the cooktop, with the backguard raised on its top as a second, thin box. When the knobs sit along the front, the plain strip the recipe leaves at the top of the front carries them. Each variant cuts its front as its layout says. Why they differ:

- **Freestanding 30 inch:** the default, made to fill a standard gap between counters. A tall backguard with knobs and a clock, four burners, one oven and a drawer.
- **Apartment 20 inch:** the same for a small kitchen, usually with a low backguard and the knobs along the front.
- **Wide 40 inch:** the 1950s and 1960s range, wide enough for six burners, or four with a griddle, and two ovens under a tall backguard with a clock.
- **European 60 cm:** made to sit under a worktop that runs on over it, so it has no backguard. Often a grill drawer instead of a storage drawer.
- **Early on legs:** from before fitted kitchens. The oven stands beside the burners and higher, so the cook doesn't stoop, and the legs let the floor show underneath.

The handle, knobs, burners, door window and oven racks are shared details, with their designs and sizes in the [shared lists](../shared-lists.md). The oven door and drawer are separate pieces, so they can open, come off or be missing. Like every loose part, so can the knobs, burners with their grates or drip pans, and racks. A coil element is a flat ring with its turns in the normal map.

## Goes together

- The cooktop pick decides the burners. Gas brings grates and rings, the grates often cast iron, coils bring drip pans, and the glass top has neither: its rings are printed on the glass. The glass top is electric, from about the 1970s, and brings glass as a material.
- The oven window is glass too. Most ranges since the 1950s have one; early and cheap ones don't.
- Six burners go only with the wide 40 inch, and early ranges on legs.
- With the backguard picked as none, the knobs go along the front and the height drops to the cooktop height, except on the early range, whose oven box stands taller.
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

Unchecked: depth, the oven door, drawer and window ratios, the wide 40 inch's own window ratio, the edge round, the European 60 cm sizes, the early range's front, and the eras of every variant but the early one's 1930s end. The early range's depth may leave out its handles, and its boxes take the recipe's equal halves of the width, which no source gives. Whether the wide 40 inch's second oven should be a pick, since some have a storage cupboard there instead. Whether see-through grates look too thin from above. With no backguard, a pick sets the height, which picks can't do yet. Whether the slide-in range is a variant, and whether the old wood or coal kitchen stove is its own object.
