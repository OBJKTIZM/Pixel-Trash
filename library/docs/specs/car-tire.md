---
format: 7
name: Car tire
status: draft 0.4, 2026-12-07
reference: car-tire-reference.md
also called: [tyre, car tyre, used tire, scrap tire, spare tire, radial, whitewall]
group: Vehicles
category: Wheels
id: null                     # not assigned yet
goes with: [steel rim, alloy rim, hubcap, tire iron, tire rack]

tags:
  material: [rubber, steel]
  era: about 1900 to now
  place: [junkyard, roadside, ditch, gas station, garage, trailer park yard, dump, river bank, vacant lot]

shape:
  complexity: single shape
  recipe: {name: spun profile, top: hole through the middle}
  rings: 12
  sizes:                     # mm. Built lying flat, the axle upright. The anchor is real, rounded to 1 mm. The range is where the generator may go
    outer diameter: {anchor: 635, range: [540, 730]}                         # across the tread, the widest point; the outline
    section width:  {ratio: 0.34, range: [0.24, 0.42], of: outer diameter}   # across the sidewalls' bulge; lying flat, the height
    hole diameter:  {ratio: 0.64, range: [0.56, 0.72], of: outer diameter}   # at the beads' seat, measured at its flats; the rim size in the tire's code
    tread width:    {ratio: 0.78, range: [0.7, 0.85], of: section width}     # the flat band across the tread, edge to edge
    bead width:     {ratio: 0.77, range: [0.7, 0.85], of: section width}     # across the two beads' outer faces, as on its rim
    tread depth:    {anchor: 9}                                              # new; in the normal map, not the mesh
  loose parts: []
  fixed details:
    - tread, round the tread band, its pattern by the tread pick
    - beads, the two edges of the hole, each a flat face 20 mm across along the axle, where it seats on a rim
    - inner liner, the inside, one wall in, from one bead's toe to the other's, 10 mm thick at the sidewalls and 20 mm under the tread; open between the toes and seen through the hole
    - sidewall lettering, molded 1 mm proud on each sidewall from 0.25 to 0.55 of the way out from the hole to the tread, the letters' tops toward the tread; the brand 70 degrees round centered on the back, the size code 40 degrees round centered a quarter turn from it toward +X

variants:                    # each one writes only what differs from the object
  passenger: {}
  suv and pickup:
    outer diameter: {anchor: 808, range: [700, 840]}
    section width: {ratio: 0.34, range: [0.3, 0.4]}
    hole diameter: {ratio: 0.53, range: [0.5, 0.62]}
    tread depth: 12
    era: 1990s to now
  light truck:
    outer diameter: {anchor: 833, range: [740, 900]}
    section width: {ratio: 0.34, range: [0.3, 0.4]}
    hole diameter: {ratio: 0.49, range: [0.44, 0.6]}
    bead width: {ratio: 0.71, range: [0.65, 0.8]}
    tread depth: 12
    tread: all terrain
    era: 1980s to now
  space saver:
    outer diameter: {anchor: 582, range: [540, 660]}
    section width: {ratio: 0.23, range: [0.2, 0.27]}
    hole diameter: {ratio: 0.7, range: [0.62, 0.76]}
    tread depth: 4
    tread: highway ribs
    without: [whitewall]
    era: 1980s to now
  bias ply:
    outer diameter: {anchor: 687, range: [620, 760]}
    section width: {ratio: 0.29, range: [0.25, 0.34]}
    hole diameter: {ratio: 0.52, range: [0.46, 0.6]}
    tread width: {ratio: 0.66, range: [0.6, 0.72]}
    tread: highway ribs
    era: about 1930 to early 1980s

picks:
  tread: all season or highway ribs or all terrain
switches:
  - whitewall, a white band on each sidewall, from 0.6 to 0.9 of the way out from the hole to the tread, clear of the lettering

damage: [torn, burned]
tints:
  tire: black
  lettering: black or white      # white is painted on the raised letters
labels: false

exceptions:
  sides: 24
---

# Car tire

The facts are in the block above, and this page explains them. Built on the [template](template.md). Sources and reasons: [car-tire-reference.md](car-tire-reference.md).

A rubber ring that a car's wheel wears, worn out and thrown away by the billion. It is the junkyard's commonest sight, lying in heaps, floating in ditches and standing on the tread against a fence.

## Must-haves

1. A thick black ring with a round hole through the middle, the hole about two thirds of the way across.
2. A band of grooved tread round the outside.

Both show from the default hero angle at 2 m, with the tire lying flat: the upper sidewall and hole from above, the tread band and its pattern in front. The sidewalls' bulge isn't a must-have: on a passenger tire it stands only about 24 mm past the tread's edges, and the probe found it reads weakly at 2 m. No size can make it read more without leaving real tires, since the section width and tread width are both measured. On the space saver, the hole is nearly three quarters of the way across and the tread is shallow; it still reads as a narrow tire.

## Shape

The tire is the tire alone, with no rim; a rim is its own object. It is built lying flat, its axle upright, as the recipe spins. Lying flat is how a loose tire rests, so the pivot is at the middle of the lower sidewall's bulge, where it touches the ground. The outline is the outer diameter across and the section width high. Standing on the tread, leaning or stacked are poses, the scene builder's and the pile builder's.

**Reading a tire's code.** A tire's size is molded on its sidewall, like 205/55R16: the section width in mm, the sidewall's height as a share of it, and the hole in inches. So the hole is 16 × 25.4 = 406 mm, each sidewall is 0.55 × 205 = 113 mm, and the outer diameter is the hole plus two sidewalls, 632 mm. The code's numbers are nominal; a measured tire comes out a few mm bigger.

**The twelve rings** follow the recipe's tire section, from the bottom bead's inner edge round the outside to the top bead's: the bottom bead's toe and heel; the lower sidewall's curve; the lower bulge; the lower shoulder; the tread's lower edge; the tread's upper edge; then the same five back down the top half to the top bead's heel and toe. The bead faces are the hole's wall, at the hole diameter. The heels sit the bead width apart, and each toe sits a bead face's width inside its heel. The bulges sit the section width apart, and the tread's edges the tread width apart at the outer diameter. The section width, against the tread width and the bead width, sets how far each sidewall bulges; the bias ply's narrower tread makes its shoulder rounder.

**Tread.** Each pick has its own pitch, how far round the pattern repeats; all are far finer than the sides, so no tread pick changes the mesh.

- **All season:** four grooves running round, about 10 mm wide, with blocks cut by narrow grooves about every 30 mm.
- **Highway ribs:** five unbroken ribs between four zigzag grooves about 7 mm wide, the zigzag repeating about every 30 mm.
- **All terrain:** big blocks between three wide grooves about 14 mm across, repeating every 45 to 60 mm round with wide gaps, so they read as blocks, not stripes; the shoulder blocks run onto the outer eighth of the sidewall, in the normal map like the rest.

**Lettering and texture.** The lettering's tops face the tread, as on every tire, so the brand sits at the back, where it reads upright from the hero angle across the hole. The lower sidewall shares the upper's spot on the sheet, its strip running round the other way so its letters read the right way round from below. So both sidewalls carry the lettering, as real tires do, and a whitewall is on both sides. The lettering stays inside the bulge, so the brand's tops don't curl out of sight from the hero angle, and the whitewall sits outside it, so white letters never sit on white. The mirrored strip puts the lower size code at −X, a quarter turn the other way; nobody sees both at once, so it stays. Real whitewalls were mostly on one side, but the lower side is hidden lying flat, and a second spot isn't worth its texture.

**Wear.** A tire wears differently from bare rubber. Along the wear slider, the tread's grooves first grow shallow, to bald at 1.6 mm, before the sidewalls crack and chalk as rubber does. Worn bald is wear, not damage: the outline loses no more than the tread depth.

## Goes together

- The light truck takes all terrain, and the space saver and bias ply highway ribs. White lettering is mostly on light truck tires.
- The whitewall is mostly a bias ply's and early radials', until about 1990.
- Torn takes the tread: a strip about a quarter of the way round, between the front and +X, peeled off the casing from its +X end. It is the tread and the rubber under it, about one and a half tread depths thick. It stays on at its front end; the free end leaves along the tread's direction, curls a little outward and lies twisted on the ground, with the casing's cords printed where it was. A gash in the sidewall isn't a damage of its own; torn covers it.
- Burned takes all the rubber, not only the thin parts: a tire fire burns until only its steel is left. The two bead wires stay as rings at the hole diameter, each a bundle about 8 mm thick swept like a thin wire, lying on the ground one over the other. The steel belt stays as a band of see-through wire mesh at the outer diameter, about 0.9 of the tread width high, standing on its edge round the beads, a little out of round and torn through in a few places. A few charred lumps of rubber cling to the bead wires. With the rubber gone, the remains take the steel's material, and the belt its own see-through one, as the shared lists allow.

## References

To add: a free-to-use photo of a used passenger tire lying flat, one of a tire standing on its tread showing the tread, and a burned tire's wires.

## Exceptions

Sides: 24. The whole outline is one round part about 0.6 to 0.9 m across. The probe found that at the medium class's 16 sides the corners show at 2 m, above all on the hole's rim, while 24 reads round. 24 costs 864 triangles, well inside the medium budget; 20 is the fallback if the budget ever matters.

## Open

Unchecked estimates: the tread width share, the bead width of a tire off its rim, the bead faces, the wall thickness, the lettering's place and relief, the whitewall band, the tread patterns' grooves and pitches, the torn strip's thickness, the bead wires' and belt's sizes when burned, the eras, and the SUV and pickup tire and the bias ply, read from search summaries.
