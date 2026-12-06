---
format: 7
name: Shopping cart
status: draft 0.3, 2026-12-05
reference: shopping-cart-reference.md
also called: [grocery cart, shopping trolley, trolley, supermarket cart, buggy, carriage, wire cart]
group: Vehicles
category: Bikes & carts
id: null                     # not assigned yet
goes with: [plastic shopping bag, shopping basket, filled trash bag]

tags:
  material: [steel, hard plastic, rubber]
  era: about 1946 to now
  place: [parking lot, supermarket, curb, alley, ditch, creek, underpass, camp, junkyard]

shape:
  complexity: assembly
  recipe: {name: tube frame, panels: see-through, rolls on: casters}
  sizes:                     # mm. Length from the back of the handle grip to the front of the corner bumpers; width across the outside of the side tubes at the back; height to the top of the handle grip. Basket sizes outside the rim wire; its width at the back, its depth from the rim's top to the floor at the back
    length:           {anchor: 1008, range: [800, 1100]}
    width:            {anchor: 579, range: [450, 620]}
    height:           {anchor: 1016, range: [950, 1110]}
    handle width:     {ratio: 1.02, range: [0.95, 1.1], of: width}
    basket length:    {ratio: 0.79, of: length}
    basket width:     {ratio: 0.73, of: width}
    front width:      {ratio: 0.7, of: basket width}      # the basket at its front
    rim height:       {ratio: 0.9, of: height}
    basket depth:     {ratio: 0.66, of: rim height}
    floor rise:       {ratio: 0.1, of: basket depth}      # how much higher the floor's front edge is than its back
    wheelbase:        {ratio: 0.8, of: length}
    base front width: {ratio: 0.45, of: width}            # between the side tubes' middles at the front
    nest step:        {ratio: 0.25, of: length}
    seat hinge drop:  {ratio: 0.35, of: basket depth}     # from the rim down to the child seat's hinge
    seat flap depth:  {ratio: 0.3, of: basket length}
    tube:             {anchor: 25, range: [19, 32]}
    wire:             {anchor: 5, range: [4, 7]}
    rim wire:         {anchor: 8, range: [7, 10]}
    gate swing:       {anchor: 100, range: [95, 105], unit: degrees}   # up from hanging shut, when the next cart nests
    seat swing:       {anchor: 90, unit: degrees}                      # the flap, down from folded against the gate
  loose parts:
    - caster, the shared caster, under each end of the side tubes' bottom runs; the front pair swivel, the back pair are fixed
    - child seat, a plastic flap hinged across the back gate's inside face, covering the leg holes when folded up
    - handle grip, a plastic sleeve over the handle bar
    - ad panel, a flat plastic frame half the front width across and half as tall, where the ad panel pick puts it
  fixed details:
    - back gate, the basket's back, a wire panel in its own rim wire frame, hinged on the rim wire along the top of the back, hanging shut
    - leg holes, two openings in the back gate's wire just above the child seat's hinge
    - corner bumpers, a plastic cap on the front of each front corner, no wider than the tube, reaching just past the front caster wheels
  layout:
    side tubes: one each side, from a front corner back along the bottom over the casters, turning up above the back casters into an upright that leans back to an end of the handle; nothing joins them low at the back, so the next cart can roll in
    base front: a cross tube joining the side tubes' front ends; the bottom runs close in toward it, the base front width apart
    handle: across the top ends of the uprights, just above and behind the basket's rim
    basket: held only at its back, on brackets from the uprights, reaching forward over the base with nothing under its front; floor, sides and front see-through; the sides closing in to the front width; the floor rising toward the front by the floor rise; the rim level
    basket edges: the rim wire round the top of the basket and down each corner, the panels' edges just inside it
    bottom rack: a see-through tray in its own rim wire, held only at its back on brackets from the bends, reaching forward with nothing under it to just behind the front casters; a tube's thickness above the bottom runs at its back, closing in with them and rising toward the front parallel to the basket floor
    nesting: the next cart rolls in from behind by the nest step; its base passes inside this one's bottom runs and under its rack, its rack above this rack and below this floor, its basket inside this basket and above this floor, in through the gate, which swings up by the gate swing and rests above its rim; only with the seat folded

variants:                    # each one writes only what differs from the object
  standard cart: {}
  compact cart:  {length: 849, width: 479, height: 970, handle width: {ratio: 1.09}, basket width: {ratio: 0.72}}
  large cart:    {length: 1060, width: 591, height: 1100}
  european trolley:
    length: 1060
    width: 600
    height: 1040
    coin lock width: {anchor: 80}
    ad panel: on the basket front
    loose parts:
      - coin lock, a box on the middle of the handle, half as tall and as deep as it is wide
each variant: [seat folded, seat open]

picks:
  caster wheel: gray rubber tire, or hard plastic wheel
  finish: plated or painted
  ad panel: on the handle, or on the basket front
switches: [bottom rack]

damage: [bent, crushed from the side, flattened, snapped, melted]
tints:
  frame and basket: silver or red   # silver plated, red painted
  handle grip: red
  child seat: red
  bumpers: gray
labels: true

exceptions:
  hero angle: {turn: 160, tilt: 30}
---

# Shopping cart

The facts are in the block above, and this page explains them. Built on the [template](template.md). Sources and reasons: [shopping-cart-reference.md](shopping-cart-reference.md).

The wire basket on four small wheels that every supermarket owns by the hundred. Carts leave the lot and never come back, so in a ruined world they are everywhere: tipped in creeks, holding someone's things under a bridge, rusting in a parking lot.

## Must-haves

1. A deep wire basket that is narrower at the front, set on a low frame with four small casters.
2. A handle bar across the top of the back, just above and behind the basket's rim.
3. A back gate in its own wire frame, hinged at the top of the basket's back, that swings in so carts nest.

All three show from the stored hero angle at 2 m. It looks from behind and to one side, so the handle, the gate's frame and the ad panel on the handle face the camera, and the basket narrows away from it. From the default angle the gate is just one more wire panel, and the near front cancels the taper, as the probe found.

## Shape

This is an assembly: a frame, a basket and small parts, each with its own sizes.

The paths are in the layout. The frame is two bent side tubes, each a bottom run and an upright in one, joined at the front by the base front and at the top by the handle. The back casters sit under the bends, so the uprights hold up the back of the frame. The basket hangs from the uprights and nothing holds its front, which is what lets the next cart's base roll in under it.

**Which sizes drive the others.** Length, width and height set the outline, and every other length is a share of them, so the parts keep fitting at every corner of the ranges. The basket fits inside the outline, the casters sit at the ends of the wheelbase, and the rim height follows the height. The base sits on the shared casters, so its height and the rack's come from the caster, not from a size here.

**How carts nest.** A cart slides into the one ahead by the nest step. For that, every part below the rim gets narrower or higher toward the front, by more than a tube's thickness over one nest step: the bottom runs close in toward the base front, the basket's sides close in toward the front width, and the floor and the rack rise toward the front. Each part of the cart behind then sits inside or above the same part of the cart ahead. Like the basket, the rack is held only at the back, a tube's thickness above the bottom runs, so the next cart's base runs under it and nothing of that cart has to pass through it. The gate is pushed up by the next basket and rests above its rim; the child seat folds against the gate's inside, so it ends up on top, out of the way. A row of nested carts is the pile builder's; the spec gives the step and the gate's angle.

The casters are the shared caster at its default size. The basket rim is a heavier wire than the grid so the basket's edges stay in the mesh.

## Goes together

- Seat folded has the flap up against the gate, covering the leg holes. Seat open turns it down level into the basket, by the seat swing, and the leg holes show. When the child seat is missing, the leg holes are always open.
- The European trolley usually has a coin lock on the handle's middle, so its ad panel goes on the basket front. US carts have no coin lock.
- A missing caster leaves the cart tipped on that corner. A cart with no casters lies on its bottom runs.
- Bent puts one sharp kink in the upright on the hero side, and the basket's side panel creases with it. Crushed from the side pushes in the basket's side on the hero side. Snapped breaks off the back caster on the hero side, so the cart tips onto that corner. Flattened is run over. Melted is a burned cart: plastic parts melted, steel blackened.
- The frame tint covers the basket wire too.
- The finish pick decides how the steel ages: plated carts stay bright until the plating chips, painted ones chip and fade. The shared lists' Finishes say how.

## References

To add: a cart from the side showing the taper and back gate, a row of nested carts, and a rusted cart tipped in a ditch.

## Exceptions

The hero angle looks from behind, since the gate and handle are on the back and the default angle didn't show the gate.

## Open

The basket shares are unchecked: the maker doesn't say where its basket sizes are measured, and the depth is set lower than its "basket height" so the floor clears the rack. The handle width, front width, floor rise, wheelbase, base front width, nest step, seat sizes, gate swing and coin lock are estimates, chosen so carts nest. The compact and large sizes are unchecked: their spec sheets couldn't be read. Whether the molded plastic cart and the two-tier cart are variants or their own objects.
