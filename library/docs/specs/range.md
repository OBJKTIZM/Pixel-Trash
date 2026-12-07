---
format: 7
name: Range
status: draft 0.6, 2026-12-06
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
  sizes:                     # mm, outside. Height is to the top of the backguard, or of the body where there is none; grates stand on the cooktop and aren't counted. Depth is as makers list it, taken to include the handle. The anchor is real, rounded to 1 mm
    width:          {anchor: 762, range: [500, 1020]}
    height:         {ratio: 1.313, range: [1.08, 1.35], of: cooktop height}   # 1200 mm on the 30 inch; the backguard is what is above the cooktop
    depth:          {anchor: 730, range: [530, 760]}
    cooktop height: {anchor: 914, range: [830, 940]}
    oven door:      {ratio: 0.6, range: [0.52, 0.62], of: cooktop height}   # door edge to door edge
    drawer:         {ratio: 0.17, range: [0.13, 0.18], of: cooktop height}
    window width:   {ratio: 0.6, range: [0.4, 0.7], of: width}
    edge round:     {anchor: 6, range: [2, 25]}       # the body's top edges and upright corners, so knobs along the front fit under it; the backguard and doors round by at most half their own thickness
    door angle:     {anchor: 90, range: [30, 90], unit: degrees}   # how far the oven door drops, from shut; 90 is flat
  loose parts:
    - oven door
    - drawer
    - handle, a bar handle across the top of each oven door, about 0.8 of that door's width, centered
    - knobs, one for each burner and one for each oven, where the knobs pick puts them; on the backguard with the clock on, half each side of it, the odd one on the right
    - burners, on the cooktop, either a gas ring about 18 mm tall under a grate, an open cast iron square with a cross, on four feet, about 30 mm tall; or a coil about 12 mm up over a drip pan about 8 mm tall
    - oven racks, inside the oven
  fixed details:
    - backguard, a raised panel along the back of the top
    - door window, in the middle of the oven door
    - oven vent, a printed slot 0.4 of the width across and about 16 mm tall, at the foot of the backguard or the back of the top
  layout:
    boxes: one body, as tall as the cooktop height
    front: oven door (drop-down door) over drawer (drawer) over toe kick (fixed panel, recessed)

variants:                    # each one writes only what differs from the object
  freestanding 30 inch: {era: about 1950 to now}
  apartment 20 inch:    {width: 508, height: {ratio: 1.126, range: [1.08, 1.2]}, depth: 629, knobs: along the front, era: about 1950 to now}
  wide 40 inch:
    width: 1003
    height: {ratio: 1.278, range: [1.2, 1.35]}
    depth: 699
    window width: {ratio: 0.3, range: [0.25, 0.33]}
    burner count: six in two rows
    layout:
      front: two oven doors (drop-down doors) side by side over two drawers (drawers) side by side over toe kick (fixed panel, recessed)
    era: about 1945 to late 1960s
  european 60 cm:
    width: 600
    height: {ratio: 1.0, range: [1.0, 1.0]}   # no backguard: always its cooktop height
    depth: 600
    cooktop height: 900
    recipe: {joins: none}
    without: [backguard, clock]
    knobs: along the front
    era: about 1970 to now
  early on legs:
    width: 1016
    height: {ratio: 1.508, range: [1.42, 1.6]}   # the oven box
    depth: 533
    cooktop height: 838
    leg height: {anchor: 502}
    recipe: {joins: [side by side, on legs]}
    without: [backguard, clock, door window, window width, shattered]
    knobs: along the front
    fixed details:
      - legs, cast iron, where the on legs join puts them
    layout:
      boxes: oven box on the left, the taller; cooktop box on the right, as tall as the cooktop height
      front: on the oven box, oven door (drop-down door) over broiler door (drop-down door); on the cooktop box, drawer (drawer)
    era: about 1915 to late 1930s
each variant: [closed, oven door open at door angle]

picks:
  cooktop: gas burners under grates, coil elements over drip pans, or smooth glass top
  burner count: four in a square, or six in two rows
  knobs: on the backguard, or along the front
  finish: enameled, painted or stainless
switches:
  - clock, a round face printed in the middle of the backguard, half its height across

damage: [dented, bent, crushed from the side, shattered, shot, melted]
tints:
  body: white or pastel or coppertone or harvest gold or avocado or almond or black
  trim: chrome
  knobs: black
  cooktop: white or black
labels: true

exceptions: {}
---

# Range

The facts are in the block above, and this page explains them. Built on the [template](template.md) and the [panel box](../recipes/panel-box.md) recipe. Sources and reasons: [range-reference.md](range-reference.md).

The kitchen box with burners on top and an oven below, run on gas or electricity. It weighs too much to carry far and is useless without fuel or power, so it stays in the ruined kitchen or ends up on a curb, in a field or at the junkyard, its grates and knobs gone.

## Must-haves

1. A waist-high box with a flat top holding four or more burners, and a wide oven door filling most of the front below.
2. A row of knobs, on a raised panel at the back or along the front under the cooktop.
3. A handle across the top of the oven door, often over a dark glass window.

All three read from the hero angle at 2 m in the probe. The early range on legs overrides the first: the oven sits beside the burners and higher up, and the whole body stands on four legs off the floor.

## Shape

The body is a panel box as tall as the cooktop, with the backguard raised on its top as a second, thin box. The height is a share of the cooktop height, so the backguard is what the height leaves above the cooktop: at least about 70 mm, a low strip, and at most about 330 mm, a tall panel. The European 60 cm has none, so its height equals its cooktop height. The early range's height is its taller oven box. Each variant that changes the height share gives its own range, so its top line can be dragged: the European's stays at its cooktop height, and the early range's runs over the oven box's believable heights. The wide 40 inch's window share has its own range too, so a window fits each of its two doors. When the knobs sit along the front, the plain strip the recipe leaves at the top of the front carries them. Each variant cuts its front as its layout says. Why they differ:

- **Freestanding 30 inch:** the default, made to fill a standard gap between counters. A tall backguard with the knobs, four burners, one oven and a drawer.
- **Apartment 20 inch:** the same for a small kitchen, with a low backguard and the knobs along the front.
- **Wide 40 inch:** the 1950s and 1960s range, wide enough for six burners and two ovens under a tall backguard. Its window is a smaller share of the width, so one fits each oven door.
- **European 60 cm:** made to sit under a worktop that runs on over it, so it has no backguard. Often a grill drawer instead of a storage drawer.
- **Early on legs:** from before fitted kitchens. The oven stands beside the burners and higher, so the cook doesn't stoop, and the legs let the floor show underneath. It has no oven window.

Grates, rings and drip pans stand on the cooktop, at most a grate's height, and the height doesn't count them, as makers list it. A grate is an open cast iron square with a cross over each burner, drawn see-through. The handle, knobs, burners, door window and oven racks are shared details, with their designs and sizes in the [shared lists](../shared-lists.md). The oven door and drawer are separate pieces, so they can open, come off or be missing. Like every loose part, so can the knobs, burners with their grates or drip pans, and racks. The oven door and drawer are each a share of the cooktop height with a range of its own, so the row line between them, and the one above the door, can each be dragged on the model. Both at their high ends still leave the toe kick and a strip at the top deep enough for a row of knobs under the largest edge round, which is why the round stops short of the softest 1950s corners. Both at their low ends, the door is still the biggest panel on the front. On the early range, the legs are a fixed detail, so a click finds them, and the leg height is theirs. A coil element is a flat ring with its turns in the normal map.

## Goes together

- The cooktop pick decides the burners. Gas brings grates and rings, the grates cast iron, coils bring drip pans, and the glass top has neither: its rings are printed on the glass. The glass top is electric, from about the 1970s, and brings glass as a material.
- The oven window is glass too. Most ranges since the 1950s have one; the early range doesn't.
- The clock needs a backguard; the variants without one drop it. With the clock on, the backguard's knobs split either side of it, as on real ranges, so none sits on the clock.
- Painted and enameled ranges take the [colors by era](../shared-lists.md#colors-by-era) as tints. Black glass tops and stainless come later, from about the 1990s.
- Enameled steel is the usual finish, on the top, front and door; the shared Finishes say how it ages. Sides are often painted. Stainless is from the 1990s.
- Missing grates, knobs and burners go with any damage. Dumped ranges very often have them gone.
- Shattered needs glass: the window or the glass top. A broken window leaves its frame with a few shards, and the dark oven inside shows through. The early range has none, so it drops shattered.
- Crushed bends the steel body. The early range's cast iron legs and the grates crack or snap instead of bending.
- Melted acts on the knobs and handle. The steel only burns its enamel and paint, which is a look.
- Labels: a maker's badge on the backguard, or on the oven door where there is none, and a model plate inside the drawer.

## References

To add: a range dumped on a curb with its grates gone, a 1950s 40 inch range rusting in a field, and a range with its oven door open.

## Exceptions

None. Every variant is medium, and takes its size class's defaults. The smooth glass top, closed, comes out a little under the class's triangle floor; the floor is a guide, so it takes no exception.

## Open

Unchecked: depth, and whether makers' depth takes in the handle; the height's share range, the oven door share and its range (from replacement door glass sizes read in search summaries), the drawer and window shares, the wide 40 inch's own window share, the edge round, the door angle, the clock and vent, the grates' shape and the burner parts' heights, the cast iron legs, the European 60 cm sizes, the early range's front, and the eras of every variant but the early one's 1930s end. The early range's boxes take the recipe's equal halves of the width, which no source gives. Whether the wide 40 inch's second oven should be a pick, since some have a storage cupboard there instead. Whether six burners belong only on wider ranges: on the narrowest, with the clock on, the backguard knobs only just fit. Whether the slide-in range is a variant, and whether the old wood or coal kitchen stove is its own object.
