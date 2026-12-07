---
format: 7
name: Hand truck
status: draft 0.6, 2026-12-06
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
  sizes:                     # mm. Height to the top of the handle; width across the outside of the wheels. Depth isn't written: it is the nose plate depth, a rail and a wheel, as the layout says
    height:           {anchor: 1270, range: [1100, 1530]}
    width:            {anchor: 508, range: [450, 620]}
    nose plate width: {ratio: 0.7, range: [0.6, 1], of: width}
    nose plate depth: {anchor: 178, range: [100, 230]}   # from its front edge to the rails' front
    wheel diameter:   {anchor: 254, range: [150, 305]}
    tire width:       {anchor: 64, range: [41, 89]}
    tube:             {anchor: 25, range: [19, 32]}
    bend height:      {ratio: 0.85, of: height}          # where the rails start to bend back
    strap bow:        {ratio: 0.12, of: width}           # how far each cross strap bows back at its middle
  loose parts:
    - wheel, the shared wheel with a hard plastic hub, on each end of the axle, outside the rails
    - handle grip, a plastic sleeve over each handle end; on a continuous loop, over each side of the loop where it bends back
  fixed details:
    - cross straps, curved flat bars across the back of the rails, as many as the cross straps pick
    - axle, through a bracket behind the foot of each rail
    - maker's label, a decal on the front of the top cross strap
  layout:
    rails: one up each side from the nose plate's back edge, straight to the bend height, then bending back toward the person pushing; at the nose plate's edges, or just inside the wheels where the plate is wider than that
    handle: the top of the rails, by the handle pick; dual handles end each rail in its own grip; a continuous loop bends one tube across from rail to rail; a p-handle ends the rails in a bar across, with one loop half as wide rising from its middle; every handle ends a tube short of the wheels' backs
    cross straps: spread evenly up the rails from just above the nose plate to just below the bend, each bowing back at its middle by the strap bow
    nose plate: a flat steel plate welded across the foot of the rails, centered, sticking forward, flat on the ground, its front edge beveled; it may reach past the rails
    wheels: on the axle behind the rails, their fronts just behind the rails' back, their outer faces at the width, their bottoms level with the nose plate

variants:                    # each one writes only what differs from the object
  standard 50 in:    {}
  tall 54 in:        {height: 1378, width: 502, nose plate depth: 203}
  convertible 52 in:
    height: 1334
    nose plate width: {ratio: 0.9}
    nose plate depth: 191
    wheel diameter: {anchor: 254, range: [250, 305]}
    tire width: {anchor: 64, range: [46, 89]}   # narrower, the folded casters would stand past the wheels
    caster bar swing: {anchor: 90, unit: degrees}
    loose parts:
      - caster, the shared caster, swiveling, on the end of each caster bar arm, in line with it, its top plate no wider than its fork; on a still model each faces as if last pushed nose plate first, its wheel trailing toward the handle, and keeps that turn when folded
    fixed details:
      - caster bar, a cross tube with an arm fixed to each end, turning in lugs on the back of the rails
    layout:
      caster bar: its cross tube against the back of the rails just below the bend, its arms outside the rails, the casters' plates just clear of them; upright, the arms hang down beside the rails; lying back, swung out by the caster bar swing so the arms stand straight off the rails, long enough that the casters hold the rails level
      cross straps: spread evenly up the rails from just above the nose plate to a tube's thickness below the caster bar's cross tube, edge to edge, each bowing back at its middle by the strap bow
    recipe: {rolls on: both}
    each variant: [upright, lying back as a cart]
  appliance 60 in:
    height: 1524
    width: 610
    nose plate width: {ratio: 1}
    nose plate depth: 102
    wheel diameter: 203
    handle: continuous loop
    fixed details:
      - strap, a belt 50 mm wide and 3 thick straight across the front of the rails at half the height, its ratchet a box on the belt's front, 90 mm along the belt, 60 across it and 30 out from it, just right of the middle as seen from the front
      - stair glides, a belt 40 mm wide and 3 thick down the back of each rail from a quarter to two thirds of the height, held 20 mm off the rail on a 40 mm block at each end

picks:
  handle: dual handles, continuous loop, or p-handle
  tire: pneumatic tire, or solid rubber
  frame: painted steel tube, or bare aluminum channel
  cross straps: three, or four
switches:
  - wheel guards, a curved strip over each wheel from the rail, from 10 degrees ahead of the wheel's top round to 45 degrees behind it, so it clears the ground when the truck lies back

damage: [bent, snapped, flattened, melted, deflated]
tints:
  frame: green          # painted steel only
  wheel hubs: gray
  handle grips: black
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

All three show from the default hero angle at 2 m, and at 3 m on the appliance truck, as the probe found.

## Shape

An assembly on the tube frame recipe, the second after the [shopping cart](shopping-cart.md).

The paths are in the layout. The cross straps bow backward so a round load, like a keg or a water heater, sits in them. The wheels' bottoms are level with the nose plate so the truck stands on its own.

**Which sizes drive the others.** Height and width set the outline. The wheels are the widest part, so the rails stand just inside them; a narrower nose plate pulls the rails in to its edges, a wider one sticks out past them. The nose plate sits in front of the wheels, so it never meets them however wide it is. The wheel diameter sets the axle height. From the front, the depth is the nose plate, one rail and one wheel; the handle bends back but stops short of the wheels' backs, so nothing reaches farther back than the wheels and the convertible can lie level.

With the aluminum pick, the rails are channel rather than round tube.

**Lying back.** The convertible's caster bar swings out to stand straight off the rails. Lying back, its arms are as long as it takes the casters' wheels to meet the ground where the main wheels do, so the rails lie level; the handle beyond them points down but stops short of the ground. That length follows: the wheel diameter, the small gap between the wheels and the rails, less half a tube and the caster's height. Real convertibles ride on 10 in wheels with 5 in casters, so the convertible's wheels start at 250 mm and its arms come out about 76 to 137 mm, about 83 at the default. The arms hang beside the rails, not behind them, so folded they never meet the bowed cross straps, and the straps stop a tube below the caster bar's cross tube. The shared caster's plate is 89 mm across, wider than the room between a rail and the wheels' outer face, about 70 mm at the default sizes, so each caster's plate is no wider than its fork, and the arms stand just far enough out that the plates clear the rails. Even so, a folded caster reaches about 49 mm out from its rail, so the convertible's tires are at least 46 mm wide, or the casters would stand past the wheels.

## Goes together

- The convertible stands upright as a hand truck, or lies back on its wheels and casters as a flat cart.
- The appliance truck has a strap with a ratchet across the front and stair glides down the back. Its nose plate is as wide as the truck and shallow, to slide under a fridge.
- A pneumatic tire has a valve; solid rubber has none. Only a pneumatic tire can be deflated, and deflated takes the tire on the hero side; the other stays full.
- Bent puts one sharp kink in the rail on the hero side, about a third of the way up. Snapped breaks a handle end off at the bend, or the axle at one bracket. Flattened is run over. Melted burns the tires off and blackens the frame.
- A missing wheel leaves it lying on its back or side, as it is usually dumped.
- The frame pick decides how it ages: painted steel chips and rusts, as the shared lists' Finishes say. Bare aluminum dulls and never rusts.

## References

To add: a hand truck from the side showing the nose plate and wheels, a dual-handle truck from the back showing the cross straps, and an appliance truck with its strap.

## Exceptions

None.

## Open

The tube is unchecked, read only from a search summary, and the depth that follows from the layout hasn't been checked against a truck. The convertible and appliance sizes are unchecked, from search summaries, and so is the appliance wheel diameter. The nose plate share, bend height, strap bow, the caster bar's place, the guards' angles and the strap, ratchet and stair glide sizes are estimates. The convertible's wheel range starts at the real 10 in wheel, from a search summary. The convertible's tire range is unchecked: its top is the 3 1/2 in pneumatic tire, its bottom where the folded casters stay inside the wheels. The era is an estimate: no source dates the start of the steel-tube style. Whether the wooden hand truck, with wooden rails and iron wheels, is an early variant or its own object; the tube frame recipe wouldn't cover it. Whether nylon-frame trucks need a material pick.
