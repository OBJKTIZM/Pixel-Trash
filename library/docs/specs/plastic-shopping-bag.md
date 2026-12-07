---
format: 7
name: Plastic shopping bag
status: draft 0.3, 2026-12-07
reference: plastic-shopping-bag-reference.md
also called: [plastic bag, grocery bag, t-shirt bag, t-sack, carryout bag, carrier bag, singlet bag, thank you bag]
group: Packaging
category: Bags & wraps
id: null                     # not assigned yet
goes with: [shopping cart, filled trash bag, paper shopping bag]

tags:
  material: plastic film
  era: early 1980s to now
  place: [grocery store, convenience store, gas station, parking lot, roadside, ditch, fence line, kitchen, curb, dumpster, landfill, camp]

shape:
  complexity: irregular
  recipe: {name: soft lump, rests: standing}
  sizes:                     # mm. Flat sizes are the bag as sold, laid flat with its gussets folded in. Filled sizes are the full bag standing, body only, from the ground to the mouth's rim, and are estimates
    flat width:    {anchor: 292, range: [203, 305], outline: false}
    flat length:   {ratio: 1.826, range: [1.75, 2.1], of: flat width, outline: false}      # from the bottom seal to the top of the handles
    gusset:        {ratio: 0.565, range: [0.45, 0.6], of: flat width, outline: false}      # each side panel, opened out
    handle length: {ratio: 0.262, range: [0.22, 0.32], of: flat length, outline: false}    # from the top of a handle down to the bottom of the mouth's cut
    handle width:  {ratio: 0.25, range: [0.2, 0.3], of: flat width, outline: false}        # one handle, laid flat
    filled height: {ratio: 0.46, of: flat length}
    filled width:  {ratio: 0.95, of: flat width}
    filled depth:  {ratio: 1.15, of: gusset}
    neck:          {ratio: 0.75, range: [0.6, 0.9], of: handle length}   # knotted only: from where the gather narrows to a quarter of the width to the ears' tips
  loose parts: []
  fixed details:
    - handles, two loops of film at the top corners, each an arch from the front of its side to the back, the front and back layers and the folded gusset joined by the top seal
    - bottom seal, straight across the bottom, printed
    - bag print, on the front and back alike, from 0.25 to 0.75 of the body's height and from 0.15 to 0.85 of its width

variants:                    # each one writes only what differs from the object
  standard bag: {}           # the 1/6 barrel size
  small bag:    {flat width: 203, flat length: {ratio: 1.877}, gusset: {ratio: 0.5}, handle length: {ratio: 0.317}}   # the 1/10 barrel size
each variant:
  - filled, the mouth open between the handles
  - knotted, the handles tied together in one knot over the middle of the mouth, their two ends sticking up as ears, the mouth gathered shut under it
  - empty, crumpled into a low wad with no lump, the handles lying loose
  - snagged, empty and hanging by one handle from a point above, the body hanging below it half puffed with air

picks:
  lump: full and boxy or slump
  handles: splayed or standing
switches: []

damage: [torn, snapped, shredded, melted]
tints:
  film: white or tan or black or blue or yellow or red
  print: red or blue or black or green
labels: true

exceptions: {}
---

# Plastic shopping bag

The facts are in the block above, and this page explains them. Built on the [template](template.md) and the [soft lump](../recipes/soft-lump.md) recipe, which holds what every bag shares. Sources and reasons: [plastic-shopping-bag-reference.md](plastic-shopping-bag-reference.md).

The thin bag with two handles that every grocery store and gas station handed out by the billion. It weighs almost nothing, so after the collapse it is everywhere: blown into ditches and fence lines, caught in trees, crumpled in corners, or knotted shut and used as a trash bag.

## Must-haves

1. Two handle loops at the top corners, with the mouth cut down between them: the T-shirt outline.
2. A soft, boxy body of thin film, wider than it is deep, sagging where it meets the ground.
3. Fine, sharp crinkles all over the film, smaller and busier than a trash bag's long folds.

All three showed from the default hero angle at arm's length in the first probe, but the handles read as flat flaps; their taper and splay below are meant to fix that, unchecked. The knotted state overrides the first: the handles become one knot with two ears, which still reads as a shopping bag and not a trash bag because of its size and its crinkles. The empty state overrides the second: a crumpled wad, with the handles lying out of it as loops. The snagged state overrides the second too: it hangs, long and half open, from a handle twisted at the hold.

The bag print is a label, not a must-have: plain bags are common.

## Shape

An irregular object, standing, built by the soft lump recipe with handles in place of a neck. The flat sizes are the real ones, the bag as sold: a flat tube with its sides folded in as gussets, sealed across the bottom, the middle of its top cut away into the mouth. The flat body is the flat length less the handle length; the mouth's width is the flat width less the two handles. The gussets open out into the narrow sides when filled, so the body is wider than deep, with rounded corners.

The lump pick says how full the bag is. Full and boxy is the first lump, the one the filled sizes measure: groceries filling it to just under the mouth, the sides flat-ish and the corners rounded. Slump is the bag half full, its top half folded toward +X.

The film's slack, the flat body less what the filled body uses, spreads evenly into the crinkles; no band of it gathers anywhere.

**The mouth** is the recipe's open mouth without the folded-down rim: its rim is the cut edge of the front and back between the handles. Its dark floor is the contents' top, sunk about an eighth of the filled height below the rim and a little more at the middle.

**Each handle** is an arch in the upright plane across its side, from a root on the front to a root on the back. Each root runs a handle width in from the side's corner, and the gusset between them rises into the loop. The arch is round over the top and stands about three quarters of the handle length above the rim. Going up, the film bunches: the loop narrows from the handle width at its roots to about a third of it at the top, so the hole between its two legs shows. The handles pick says how the loops sit on the filled bag:

- **Splayed** is at rest: each loop tipped out about 45 degrees over its own side, away from the mouth, its hole facing up and out, so from the hero angle the two make a V and the +X loop's hole shows.
- **Standing** is each loop upright, as just let go, the two narrow ears of the T-shirt outline.

**Knotted:** the two handles drawn together over the middle and tied once, the mouth gathered shut below the knot. The pinch sits about a third of the way up the neck, the knot above it, and the handles' ends stick up and out as the two ears. It is the shopping bag used as a trash bag.

**Empty** is a wad, not a sheet: the flat bag crumpled to about two thirds of its flat width and two fifths of its flat length, folded over itself in a few layers, its highest ridge about a third of the flat width up. One handle loop pokes out at one end, so the T-shirt cut still shows.

**Snagged** hangs by the −X handle, as if hooked over a twig or a fence wire; the snag itself isn't modeled. At the hold that handle is pinched to a narrow cord and twisted a half turn, its top bent over the hold point, so the bag looks caught, not held. The front faces +Z. The body hangs at about 20 degrees from upright, its bottom out toward +X, and the free handle trails out toward +X too, as a breeze would push it. The upper half of the body, from the mouth down, is puffed open to about half the filled depth, the mouth open toward the front; the lower half hangs flat.

The print is placed on the flat bag, as the shared Labels rule says, so on the filled bag it sits low, since part of the flat body folds under the bottom. Real bags look the same.

The film is about 13 to 17 micrometers thick (0.5 to 0.65 mil). Where thin white film lets light through, the color texture shows it as a paler tone: over the body's upper half and its bulges, where the film is one layer stretched over the contents. The handles and the bottom fold are double and stay full white. The crinkles and the bottom seal go in the normal map.

## Goes together

- Lump and handles apply to the filled state; knotted takes the lump too. Empty and snagged have neither.
- Snapped breaks one handle at its root, hanging or gone, the commonest way these bags fail. It goes on the filled, empty and snagged bags, never the knotted one, whose handles are the knot. On a snagged bag it takes the free +X handle; the held one can't snap, or the bag would fall.
- Torn is a split at a bottom corner or below a handle's root, where the load pulls. It goes on every state.
- Shredded goes on every state, and most of all on a snagged bag, where the strips hang from the handles and the seams. On the filled and knotted bags it keeps the lump: the film splits into strips and holes over it, the holes dark, as if the contents are still inside.
- Melted keeps at least one handle loop or the knot standing, so the bag still reads as a bag. It goes on the filled, knotted and empty bags, not the snagged one, which would have to fall first.

## References

To add: a filled bag set down with its handles splayed, a bag caught in a tree, a crumpled bag in a ditch, a bag knotted shut as trash.

## Exceptions

None.

## Open

The filled sizes, the handle width, the neck, the loops' rise, taper and splay, the empty wad's size and the snagged bag's lean and puff are estimates, unchecked, and so are the small bag's sizes, from a search summary. Thick "reusable" plastic bags, about 2.25 mil, wait: they stay out of this spec until a size of their own is found. On black film the mouth's floor hardly differs from the inside wall and the crinkles look heavy; whether dark tints want a lighter normal map is for the look work.
