---
format: 4
name: Shopping cart
status: draft 0.1, 2026-12-04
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
  recipe: tube frame, bent tubes with see-through wire panels, on four shared casters
  sizes:                     # mm. Length, width and height are outside sizes, height to the top of the handle. Basket sizes are the maker's; where they are measured is unclear
    length:        {anchor: 1008, range: [800, 1100]}
    width:         {anchor: 579, range: [450, 620]}
    height:        {anchor: 1016, range: [950, 1110]}
    handle width:  {anchor: 591, range: [450, 640]}
    basket length: {anchor: 800, range: [600, length]}
    basket width:  {anchor: 421, range: [330, width]}
    basket depth:  {anchor: 672, range: [400, 700]}
    caster diameter: {anchor: 127, range: [100, 152]}
    tube:          {anchor: 25, range: [19, 32]}
    wire:          {anchor: 5, range: [4, 7]}
    wheelbase:     {ratio: 0.8, of: length}
    rim height:    {ratio: 0.9, of: height}
    rack height:   {ratio: 0.15, of: height}
    front taper:   {ratio: 0.75, of: basket width}
    nest step:     {ratio: 0.25, of: length}
  loose parts:
    - caster, bolted under each corner of the base frame
    - child seat, a flap hinged on the back gate
    - handle grip, a plastic sleeve over the handle bar
    - coin lock, on the handle
    - ad panel, on the front of the basket or under the handle
  fixed details:
    - swinging back gate, hinged along the top of the basket's back
    - bottom rack, between the side tubes just above the casters
    - corner bumpers, on the front corners of the base frame

variants:                    # each one writes only what differs from the object
  standard cart 6.3 cu ft: {}
  compact cart 3.5 cu ft:  {length: 849, width: 479, height: 970, handle width: 521, basket width: 346}
  large cart 8.5 cu ft:    {length: 1060, width: 591, height: 1100}
  european trolley 180 l:  {length: 1060, width: 600, height: 1040}
each variant: [seat folded, seat open]

picks:
  caster wheel: gray rubber tire, or hard plastic wheel
  finish: plated or painted
switches: [bottom rack]

damage: [bent, crushed from the side, flattened, snapped, melted]
tints: [frame, handle grip, child seat, bumpers]
labels: true

exceptions: {}
---

# Shopping cart

The facts are in the block above, and this page explains them. Built on the [template](template.md). Sources and reasons: [shopping-cart-reference.md](shopping-cart-reference.md).

The wire basket on four small wheels that every supermarket owns by the hundred. Carts leave the lot and never come back, so in a ruined world they are everywhere: tipped in creeks, holding someone's things under a bridge, rusting in a parking lot.

## Must-haves

1. A deep wire basket that is narrower at the front, set on a low frame with four small casters.
2. A handle bar across the top of the back, just above and behind the basket's rim.
3. A back gate that swings in, so carts slide into each other in a row.

## Shape

This is an assembly: a frame, a basket and small parts, each with its own sizes. The first spec of its kind.

**How the parts connect.**

- **Frame.** Two side tubes run from the handle down and forward to the front casters. A base frame, narrower at the front, joins them near the ground. The basket sits on the side tubes.
- **Casters.** One under each corner of the base frame. The front two swivel, the back two are fixed. They are the same caster on every variant, and could be shared with other wheeled objects.
- **Handle.** A bar across the top ends of the side tubes. The handle grip, when present, is a plastic sleeve over it.
- **Basket.** Flat wire panels on four sides and the floor, with a thicker wire rim. The side panels taper toward the front.
- **Back gate.** The back panel of the basket, hinged along its top edge. It swings forward into the basket when the next cart pushes in.
- **Child seat.** A flap on the back gate that folds down to make a small seat with leg holes.
- **Bottom rack.** A wire tray between the side tubes, just above the casters.

**Which sizes drive the others.** Length, width and height set the outline. The basket fits inside them, the casters sit at the ends of the wheelbase, and the rim and rack heights follow the overall height. The front taper is what lets carts nest, and the nest step is how much each extra cart adds to a row.

The tubes are in the mesh. The wire grid is a see-through texture on flat panels, not modeled wire.

## Goes together

- Seat folded has the flap up against the back gate. Seat open has it down, leg holes showing. When the child seat is missing, there is no flap and no seat states.
- The coin lock is a European part, on the handle. The European trolley usually has one; US carts don't.
- The ad panel sits on the front of the basket or under the handle.
- A missing caster leaves the cart tipped on one corner. A cart with no casters lies on its base frame.
- The front taper must be deep enough for one basket to slide into the next.
- Bent damage bends the frame or caves in one side of the basket. Flattened is run over. Snapped breaks a caster or the handle off. Melted is a burned cart: plastic parts melted, steel blackened.
- The finish pick decides how the steel ages: plated carts stay bright until the plating chips, painted ones chip and fade. The shared lists' Finishes say how.

## References

To add: a cart from the side showing the taper and back gate, a row of nested carts, and a rusted cart tipped in a ditch.

## Exceptions

None. The see-through wire grid and the 6 sides on thin tubes are now defaults for every object, in map part 3 and the shared lists.

## Open

The basket sizes are unchecked: the maker doesn't say where they are measured. The tube, wire, wheelbase, rim height, rack height, front taper and nest step are estimates, unchecked. The compact and large sizes are unchecked: their spec sheets couldn't be read. Whether the molded plastic cart and the two-tier cart are variants or their own objects. Whether a cart tipped on its side is a pose for the scene builder. Whether a row of nested carts is the pile builder's work. Whether the caster should be its own object, shared with other wheeled things.
