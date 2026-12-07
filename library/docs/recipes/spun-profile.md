# Spun profile

Part 5 of the [map](../map.md). Words are defined in [words.md](../../../docs/words.md). Agreed unless marked *(proposed)* or *(open)*. What every model shares, like triangle steps, piece names, texture layout and damage, is in the [builder notes](../builder-notes.md).

## What it makes

A round object made by drawing one side of it, from the bottom up, as a line of points, then turning that line round an upright axis, the way a potter or a lathe would. It carries the [drink can](../specs/drink-can.md), the [beer bottle](../specs/beer-bottle.md), the [bottle cap](../specs/bottle-cap.md), the [paint can](../specs/paint-can.md), the [car tire](../specs/car-tire.md) and the [oil drum](../specs/oil-drum.md). They differ mostly in what sits on top.

## What the spec writes

- **Recipe line:** `top`, one of the six tops in step 3, in the shared lists' [words](../shared-lists.md#recipes). A spun profile needs no `layout` lines.
- **Rings.** `rings` counts the rings along the outside of the profile, from the foot's edge to the rim's top, edges included. The Shape prose names each one, and the builder reads those names there.
- **Shares.** On a can almost every size is a share of the body's diameter. *(proposed)*
- **Size codes.** A size code, like a tire's 205/55R16, is three nominal numbers whose ranges don't mix at their corners. Anchor the outer diameter, and make the code's other numbers shares of it.
- **Low ends clear.** A range's low end has to clear the parts below it at the shortest size, like wax that must reach past the lip on the shortest bottle. *(proposed)*
- **Fixed seams.** A seam or rim of fixed width fits only where the share it sits on is capped: at most the smallest body less two seams, over the smallest body.
- **Curves.** A spec places a curve's middle ring only when the default in Defaults won't do, as the bottle's long, sloped shoulder does: nearly a straight cone. *(proposed)*
- **Lid designs.** Designs that differ between makers are a pick, like the drink can's `lid design`. Each sets the opening's shape and the beads pressed into the lid, inside the spec's opening sizes, and changes no size. *(proposed)*
- **Host and guest.** Where one object sits on another, the host's range ends at the guest's real size, like a bottle's finish against a crown cap, and the guest may change shape on its host, like a cap hugging the lip. *(proposed)*
- **Labels** are fixed detail phrases, written as the [shared lists](../shared-lists.md#labels) say. Print or relief on a face that curves away, like a sidewall past its bulge, stays inside the turn, or the hero angle cuts it off. *(proposed)*

## Build steps

1. **Profile.** Lay the rings from the bottom edge to the top, each at its height and radius, as the Shape prose names them. A curve ring the spec doesn't place takes the default in Defaults. The bottom comes from the sizes: a domed foot, a flat seamed bottom, a rounded foot, or nothing at all on an open shell. A profile may also close on itself into a ring, like a tire's, built on the tire section in Defaults, which wheels, casters and other tires borrow too. *(proposed)*
2. **Spin.** Turn the profile round the axis with one number of sides from bottom to top, so every ring joins.
   - Where an inside is seen, spin it too, one wall in: glass, a shell open at the bottom, an opened can with a wide mouth. The wall's thickness is the spec's; a sheet under 1 mm, like a can's, is written "one sheet in" in a part's phrase and built 1 mm thick. *(proposed)*
   - The inside is simpler than the outside: it follows only the rings where the outline turns, like the shoulder and the neck, so a straight body inside is one band, and its floor is flat. *(proposed)*
3. **Top.** One of six, as the `recipe` line names it:
   - **Lid below a rim** (drink can): a flat lid sunk below a rolled rim, with its opening printed and a tab or ring on it.
   - **Crown finish** (beer bottle): a thick lip ring round an open mouth. Sealed, it carries the [bottle cap](../specs/bottle-cap.md), built from that spec and crimped on.
   - **Plug lid in a ring** (paint can): a lid nearly flush inside the top seam, its own loose part, off when opened.
   - **Closed top on an open shell** (bottle cap): the top is the shell's flat face, and the bottom stays open.
   - **Hole through the middle** (car tire): no top or bottom; the closed profile spins into a ring round an open hole. *(proposed)*
   - **Lid under a clamp ring** (open head oil drum): a lid laid over the body's rolled curl, held by a clamp ring round both. Lid and ring are loose parts that come off together, leaving the curl round an open mouth. *(proposed)*

   The lid designs' shapes and the clamp ring's hidden parts are in Defaults.
4. **Details.** Build each part and detail as its own small piece, like a tab, a pull ring or a bail through two ears.
   - Flutes, seams' grooves and beads go in the normal map. *(proposed)*
   - Tread finer than the side count goes in the normal map too, its grooves darkened in the color texture. The spec gives a normal map pattern's pitch. *(proposed)*
   - A thin wire, like the paint can's bail, is bent along a path with the [tube frame](tube-frame.md)'s sweep, borrowed as [map part 5](../map.md#5-recipes) says.
5. **Labels on glass.** A label on glass can't be print, since glass has no print of its own. It is made from the bottle's own outer faces where it covers them: those faces take the opaque material, and the glass shows everywhere else. Nothing sits on top of anything, so the two surfaces can't flicker. The label's faces are seen from both sides, since its back shows through the glass on the far side, and the back is plain paper color.
   - Its top and bottom edges are rings added for the label, so they lie straight; they aren't counted in `rings`. Its side edges fall on the nearest side edges of the round body. A shape finer than that, like rounded corners or a neck label's curved edge, is printed inside those faces, with the leftover corners in the glass's color as it reads from a distance.
   - A seal over the top, like foil or wax, is a closure, not a label. Foil follows the label rule. A thick covering, like wax, pushes the bottle's own faces out by its thickness, and the glass under it is left out.
6. **Texture layout.** Unwrap the straight body into a strip whose middle faces the front, and give it the top half of the sheet, where the label goes. Everything else, rings, top, bottom and small parts, shares the bottom half. Where the label faces up, like a bottle cap's, the top takes the top half instead and the body shares the rest, unless the body carries the main pattern, like a tire's tread. *(proposed)*
7. **Damage.** Where a bend needs them, add rings. A damage that breaks a piece off, like a snapped neck, shows its broken faces on the spot kept for broken edges.

## Defaults

Every number here is a working guess, and a spec overrides one only when it must. *(proposed)* Agreed rows say so.

| Default | Value | Status |
|---|---|---|
| A curve ring the spec doesn't place | Halfway up the curve, and three quarters of the way out from the narrow end to the wide end, so the curve bulges out a little. On a profile that runs across the axis, like a tire's sidewall, it bows away from the profile's inside | Built in a probe; only written across the axis |
| Dragging a curve's middle ring (see [map part 6](../map.md#6-presentation)) | From halfway out (a straight cone) to about 0.8 of the way out, staying between its two neighbors' heights. It stops short of all the way out, where one middle ring would make a corner, not a round. A drag never adds rings. Agreed | Built in a probe |
| Tire section | Two beads at the hole, two sidewalls bulging out halfway from the hole to the tread, two rounded shoulders and a flat tread band between them. Where the spec gives no shares, each shoulder rounds over 0.35 of the tire's width, leaving a band 0.3 of it, as on a small wheel; a solid tire takes one bevel of a tenth of its width | Built in a probe on small wheels; the beads and bulges only written |
| A tire's inner liner | One wall in, joining the outside at the two bead toes, so the tire is open between them and the liner shows through the hole. It keeps the bulges and shoulders, each inner shoulder where the outer one is | Built in a probe |
| Lid under a clamp ring, sealed | The body wall stops at the ring's bottom. The curl is as tall as a chime, the ring's top lip reaches in to the body wall, and the lid shows only at its middle | Built in a probe |
| Lid design: small oval opening | A small rounded oval between the rivet and the rim, on the early stay tab | Built in a probe |
| Lid design: teardrop opening | Narrow at the rivet end, widening toward the rim | Built in a probe |
| Lid design: wide pear-shaped mouth | A large opening, narrow by the rivet and broad along the rim, for drinking straight from the can | Built in a probe |

## Open

- **The lid designs' shapes,** until a source or a photo checks them.
- **Liquid in a bottle.**
