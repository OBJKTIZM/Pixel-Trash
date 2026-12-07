---
format: 7
name: Shopping cart
status: draft 0.7, 2026-12-06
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
  sizes:                     # mm. Length from the back of the handle grip to the front of the corner bumpers, which an ad panel on the handle passes by its thickness; width across the outside of the bottom runs where they end at the bends, which the bends, the handle and the back casters' forks pass; height to the top of the handle grip. Basket sizes outside the rim wire; its width at the back, its depth from the rim's top to the floor at the back
    length:           {anchor: 1008, range: [800, 1100]}
    width:            {anchor: 579, range: [450, 620]}
    height:           {anchor: 1016, range: [950, 1110]}
    handle width:     {ratio: 1.02, range: [0.95, 1.1], of: width}   # across the outside of the handle's ends
    basket length:    {ratio: 0.79, of: length}
    basket width:     {ratio: 0.73, of: width}
    front width:      {ratio: 0.64, of: basket width}     # the basket at its front
    rim height:       {ratio: 0.9, of: height}
    basket depth:     {ratio: 0.62, of: rim height}
    floor rise:       {ratio: 0.16, of: basket depth}     # how much higher the floor's front edge is than its back
    wheelbase:        {ratio: 0.8, of: length}            # from the front corners to the bends
    base front width: {ratio: 0.4, of: width}             # between the side tubes' middles at the front
    nest step:        {ratio: 0.3, of: length}
    gate hinge rise:  {ratio: 0.05, of: height}           # from the rim's top up to the hinge rod's middle
    seat hinge drop:  {ratio: 0.4, of: basket depth}      # from the rim down to the child seat's hinge
    seat flap depth:  {ratio: 0.9, of: seat hinge drop}   # so the folded flap stays below the rim
    tube:             {ratio: 0.043, range: [0.035, 0.047], of: width}
    wire:             {anchor: 5, range: [4, 7]}
    rim wire:         {anchor: 8, range: [7, 10]}
    seat swing:       {anchor: 90, unit: degrees}                      # the flap, down from folded against the gate
  loose parts:
    - caster, the shared caster with its top plate as wide as its fork, under each end of the side tubes' bottom runs; the front pair swivel, the back pair are fixed
    - child seat, a plastic flap hinged across the back gate's inside face, covering the leg holes when folded up
    - handle grip, a plastic sleeve over the handle bar
    - ad panel, a flat plastic frame 8 mm thick and half the front width across, as tall as from the handle bar's top down to a tube's thickness above the rim; on the handle it hangs from the back of the bar's middle, facing the person pushing; on the basket front it hangs from the rim wire, facing forward, the same size
  fixed details:
    - back gate, the basket's back, a wire panel in its own rim wire frame, whose top wire is the back of the rim and whose sides reach on up to the hinge rod, hanging shut
    - hinge rod, a rim wire across between the uprights, joining them at their middles, the gate hinge rise above the rim
    - leg holes, two openings in the back gate's wire just above the child seat's hinge
    - corner bumpers, a plastic cap on the front of each front corner, no wider than the tube, reaching just past the front caster plates
  layout:
    side tubes: one each side, from a front corner back along the bottom over the casters, turning up above the back casters into an upright that leans back to an end of the handle; nothing joins them low at the back, so the next cart can roll in
    base front: a cross tube joining the side tubes' front ends; the bottom runs close in toward it, the base front width apart
    handle: across the top ends of the uprights, above and a little behind the hinge rod, its grip at least 5 mm clear of the rod, edge to edge
    basket: held only at its back, on brackets from the uprights, reaching forward over the base with nothing under its front; floor, sides and front see-through; the sides closing in to the front width; the floor rising toward the front by the floor rise; the rim level
    basket edges: the rim wire round the top of the sides and front and down each corner, the panels' edges just inside it; the back's top wire is the gate's
    bottom rack: a see-through tray in its own rim wire, held only at its back on brackets from the bends, reaching forward with nothing under it to just behind the front casters; a tube's thickness above the bottom runs at its back, closing in with them and rising toward the front parallel to the basket floor
    nesting: the next cart rolls in from behind by the nest step; its base passes inside this one's bottom runs and under its rack, its rack above this rack and below this floor, its basket inside this basket and above this floor, its rim under this hinge rod, handle and ad panel; this gate swings up and in on its hinge rod until it rests on the cart ahead, on the top of its handle grip or the ad panel hung behind it, or, at the front of a row, back down on the first side rims under it, its own or the next basket's; over one nest step each part moves in or up from its twin by at least a tube's thickness, middle to middle, and the bottom runs and caster plates by two; only with the seat folded, with or without the rack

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
      - coin lock, a box on the front of the handle's middle, half as deep as it is wide, its top level with the grip's and its bottom 25 mm above the hinge rod's middle, so the cart's own swung gate passes under it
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
2. A handle bar across the top of the back, above and behind the basket's rim.
3. A back gate in its own wire frame, hanging from a hinge rod a little above the basket's back, that swings up and in so carts nest.

All three show from the stored hero angle at 2 m. It looks from behind and to one side, so the handle, the gate's frame and the ad panel on the handle face the camera, and the basket narrows away from it. From the default angle the gate is just one more wire panel, and the near front cancels the taper, as the probe found.

## Shape

This is an assembly: a frame, a basket and small parts, each with its own sizes.

The paths are in the layout. The frame is two bent side tubes, each a bottom run and an upright in one, joined at the front by the base front and at the top by the handle. The back casters sit under the bends, so the uprights hold up the back of the frame. The basket hangs from the uprights and nothing holds its front, which is what lets the next cart's base roll in under it.

**Which sizes drive the others.** Length, width and height set the outline, and every other length is a share of them, so the parts keep fitting at every corner of the ranges. The tube is a share of the width too, so a small cart has thinner tubes and still nests. The basket fits inside the outline, the casters sit at the ends of the wheelbase, and the rim height follows the height. The base sits on the shared casters, so its height and the rack's come from the caster, not from a size here. The ad panel's height is what is left between the handle bar and a tube above the rim.

**How carts nest.** A cart slides into the one ahead by the nest step, as real carts do. For that, every part below the rim gets narrower or higher toward the front: the bottom runs close in toward the base front, the basket's sides close in toward the front width, and the floor and the rack rise toward the front. Each part of the cart behind then sits inside or above the same part of the cart ahead, its twin. The nesting line says by how much; the shares were set so it holds at every corner of the ranges, and the bottom runs, being tubes themselves, leave a tube's thickness of air. Like the basket, the rack is held only at the back, a tube's thickness above the bottom runs, so the next cart's base runs under it and nothing of that cart has to pass through it. The casters' top plates are no wider than their forks, so the next cart's casters pass inside this cart's runs.

The rims are level, so the next basket's rim would meet this basket's back. That is why the back's top wire belongs to the gate: the gate hangs from a hinge rod above the rim, and the next basket pushes it up and in, out of the way. It swings until it rests on the cart ahead, as real carts' gates do, not to a fixed angle: in a row, on the handle grip ahead, or an ad panel hung behind it; at the front of a row, with no cart ahead, back down on the first side rims under it. The gate is longer than the next basket reaches, so those are its own basket's, just past the next basket's front; the rims are level, so it lies about 4° under level either way. There its frame stands out past its basket's narrowed sides, about 50 mm each side. The child seat folds against the gate's inside, so it ends up on top. The next rim passes under the hinge rod, the handle and an ad panel on the handle, which stops a tube above the rim. Nesting needs the seat folded, and works with or without the bottom rack. A row of nested carts is the pile builder's; the spec gives the step and what each gate rests on.

The casters are the shared caster at its default size, with a top plate only as wide as its fork, which straddles the wheel; the plate's length along the run stays the shared one. The basket rim is a heavier wire than the grid so the basket's edges stay in the mesh.

## Goes together

- Seat folded has the flap up against the gate, covering the leg holes and stopping below the rim. Seat open turns it down level into the basket, by the seat swing, and the leg holes show. When the child seat is missing, the leg holes are always open.
- The European trolley usually has a coin lock on the handle's middle, so its ad panel goes on the basket front. The lock sits on the bar's front with its top level with the grip, so the height still reaches the grip. US carts have no coin lock.
- A missing caster leaves the cart tipped on that corner. A cart with no casters lies on its bottom runs.
- Bent puts one sharp kink in the upright on the hero side, and the basket's side panel creases with it. Crushed from the side pushes in the basket's side on the hero side. Snapped breaks off the back caster on the hero side, so the cart tips onto that corner. Flattened is run over. Melted is a burned cart: plastic parts melted, steel blackened.
- The frame tint covers the basket wire too.
- The finish pick decides how the steel ages: plated carts stay bright until the plating chips, painted ones chip and fade. The shared lists' Finishes say how.

## References

To add: a cart from the side showing the taper and back gate, a row of nested carts, and a rusted cart tipped in a ditch.

## Exceptions

The hero angle looks from behind, since the gate and handle are on the back and the default angle didn't show the gate.

## Open

The basket shares are unchecked: the maker doesn't say where its basket sizes are measured, and the depth is set lower than its "basket height" so the floor clears the rack and the next cart's rack. The handle width, front width, floor rise, wheelbase, base front width, gate hinge rise, seat sizes, the tube's share, the ad panel's thickness, the grip's clearance over the hinge rod and the coin lock are estimates, chosen so carts nest at every corner; the front is narrower than on most real carts, which nest closer than a tube's thickness. The nest step is within the real carts' 250 to 346 mm, from search summaries. The fork-wide caster plate is unchecked. A cart as built at about 1,380 triangles has no step up that stays under the medium class's 1,500; that is a matter for the triangle steps, not this spec. The compact and large sizes are unchecked: their spec sheets couldn't be read. Whether the front gate's frame may stand out past its basket's sides when it lies down, or the gate should change; a full-width gate lying over a basket that narrows can't avoid it. Whether the molded plastic cart and the two-tier cart are variants or their own objects.
