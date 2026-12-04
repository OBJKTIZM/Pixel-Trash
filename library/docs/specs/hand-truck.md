---
format: 5
name: Hand truck
status: draft 0.2, 2026-12-04
reference: hand-truck-reference.md
also called: [dolly, two wheeler, sack truck, sack barrow, hand trolley, stack truck, appliance dolly, moving dolly]
group: Vehicles
category: Bikes & carts
id: null                     # not assigned yet
goes with: [cardboard box, refrigerator, keg, ratchet strap, wood pallet]

tags:
  material: [steel, aluminum, rubber, hard plastic]
  era: about 1950 to now
  place: [loading dock, warehouse, store back room, moving truck, alley, curb, basement, garage, camp, junkyard]

shape:
  complexity: assembly
  recipe: {name: tube frame, panels: solid, rolls on: wheels}
  sizes:                     # mm. Height, width and depth are outside sizes, height to the top of the handle, width across the wheels
    height:            {anchor: 1270, range: [1100, 1530]}
    width:             {anchor: 508, range: [450, 620]}
    depth:             {anchor: 508, range: [330, 560]}
    nose plate width:  {anchor: 356, range: [300, width]}
    nose plate depth:  {anchor: 178, range: [100, 230]}
    wheel diameter:    {anchor: 254, range: [150, 305]}
    tire width:        {anchor: 64, range: [41, 89]}
    tube:              {anchor: 25, range: [19, 32]}
  loose parts:
    - wheel, the shared wheel, on each end of the axle behind the nose plate
    - handle grip, a plastic sleeve over each handle end
  fixed details:
    - cross straps, three or four curved flat bars across the back of the rails
    - axle, through brackets at the foot of the rails
    - wheel guards, curved over the top back of each wheel
  layout:
    rails: one up each edge of the nose plate's back, bending back a little toward the person pushing near the top
    handle: the top of the rails, by the handle pick; dual handles end each rail in its own grip, bent back; a continuous loop bends one tube across from rail to rail; a p-handle closes the top into a single loop in the middle
    cross straps: spread up the rails from just above the nose plate to below the handle, each bowing backward
    nose plate: welded across the foot of the rails, sticking forward, its front edge beveled, flat on the ground
    wheels: outside the rails, their bottoms level with the nose plate

variants:                    # each one writes only what differs from the object
  standard 50 in:    {}
  tall 54 in:        {height: 1378, width: 502, nose plate depth: 203}
  convertible 52 in:
    height: 1334
    nose plate width: 457
    nose plate depth: 191
    loose parts:
      - caster, the shared caster, on each end of the caster bar
    fixed details:
      - caster bar, across the top of the rails, folding out
    layout:
      caster bar: pivoting on both rails; folded against their back when upright, swung out behind so the casters stand on the ground when it lies back
    recipe: {rolls on: both}
    each variant: [upright, lying back as a cart]
  appliance 60 in:
    height: 1524
    width: 610
    depth: 356
    nose plate width: 610
    nose plate depth: 102
    wheel diameter: 203
    handle: continuous loop
    fixed details:
      - strap, a belt with a ratchet across the front of the rails
      - stair glides, belts down the back of the rails

picks:
  handle: dual handles, continuous loop, or p-handle
  tire: pneumatic tire, or solid rubber
  frame: painted steel tube, or bare aluminum channel
switches: [wheel guards]

damage: [bent, snapped, flattened, melted, deflated]
tints: [frame, wheel hubs, handle grips]
labels: true

exceptions: {}
---

# Hand truck

The facts are in the block above, and this page explains them. Built on the [template](template.md). Sources and reasons: [hand-truck-reference.md](hand-truck-reference.md).

The upright two-wheeler that every loading dock and moving truck carries. It outlasts what it moved: dumped behind a store on its back, one tire flat, or pressed into hauling water jugs and scrap.

## Must-haves

1. A flat nose plate at the foot, sticking forward at a right angle to the frame.
2. Two wheels on an axle just behind the nose plate, big for the object's size.
3. Two tall rails rising from the nose plate to a handle at the top.

## Shape

An assembly on the tube frame recipe, the second after the [shopping cart](shopping-cart.md).

The paths are in the layout. The cross straps bow backward so a round load, like a keg or a water heater, sits in them. The wheels' bottoms are level with the nose plate so the truck stands on its own.

**Which sizes drive the others.** Height, width and depth set the outline. The nose plate width sets how far apart the rails are. The wheel diameter sets the axle height, and with the nose plate depth, most of the depth.

With the aluminum pick, the rails are channel rather than round tube.

## Goes together

- The convertible has a caster bar at the top of the rails, with two shared casters. It stands upright as a hand truck, or lies back on its wheels and casters as a flat cart.
- The appliance truck has a strap with a ratchet across the front and stair glides down the back. Its nose plate is wide and shallow, to slide under a fridge.
- A pneumatic tire has a hub and a valve; solid rubber has a plain hub. Hubs and handle grips are hard plastic. Only a pneumatic tire can be deflated.
- Deflated is a flat tire, sagging under the rim. Bent bends a rail or the handle, or folds the nose plate up. Snapped breaks a handle or the axle off. Flattened is run over. Melted burns the tires off and blackens the frame.
- A missing wheel leaves it lying on its back or side, as it is usually dumped.
- The frame pick decides how it ages: painted steel chips and rusts, as the shared lists' Finishes say. Bare aluminum dulls and never rusts.

## References

To add: a hand truck from the side showing the nose plate and wheels, a dual-handle truck from the back showing the cross straps, and an appliance truck with its strap.

## Exceptions

None.

## Open

The depth and the tube are unchecked: each read only from a search summary. The convertible and appliance sizes are unchecked, from search summaries, and so is the appliance wheel diameter. The era is an estimate: no source dates the start of the steel-tube style. Whether the wooden hand truck, with wooden rails and iron wheels, is an early variant or its own object; the tube frame recipe wouldn't cover it. Whether nylon-frame trucks need a material pick. Whether lying on its back is a pose for the scene builder, like the cart on its side. Where the convertible's caster bar pivots is unchecked, read from the product name and a search summary only.
