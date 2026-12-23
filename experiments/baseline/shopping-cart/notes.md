# Shopping cart: baseline

| Version | Triangles | Outline differs | By more than 2 px | Farthest off, average | Worst views |
|---|---|---|---|---|---|
| Detailed | 1,246 | | | | |
| Baseline | 322 | 7.65% | 1.33% | 7.08 px | 11 px (turn 5, up 60), 9.5 (95, 30), 8.1 (50, 60) |
| Under | 310 | 7.69% | 1.36% | 7.29 px | 11 px (turn 5, up 60), 9.5 (185, 8), 9.5 (95, 30) |

Same size (619 x 1016 x 1016 mm), two materials, one 1024 px texture, no normal map. Nothing never seen, no spare flat triangles.

## What is kept

| Part | Triangles | What looks wrong without it |
|---|---|---|
| Side tubes, 3 sides, two pieces at the bend | 48 | The frame. One piece at the bend shows as a chamfer. |
| Corner bumpers, 3 sides and a cap | 14 | Dark ends at the front corners; open without the cap. They share a ring with the side tube. |
| Base front | 6 | The front of the frame. |
| Handle bar and its two caps | 8 | Silver ends past the grip; open without the caps. |
| Handle grip, no caps | 6 | The red grip. The bar fills its ends. |
| Rim wire | 18 | The crisp line round the top. |
| Gate top wire (closes the rim loop) | 6 | The back of the rim. With it, the rim has no open ends. |
| Back gate frame, down, across and up | 18 | Posts to the hinge rod, and the bright bottom wire at the back of the floor. |
| Hinge rod | 6 | The second bar under the handle. |
| Basket sides, floor, front, gate panel | 10 | The see-through basket. |
| Brackets, one twisted quad each | 8 | The basket floats. |
| Child seat, one double-sided quad | 2 | The red flap. |
| Ad panel, two faces | 4 | With one face, the lettering is mirrored from the front. |
| Caster wheel treads, 10 sides | 80 | Round wheels. 8 sides show flats. |
| Caster wheel faces, flat | 64 | The wheels' sides and hubs. |
| Fork top plates, one twisted quad each | 8 | Wheels not joined to the frame; the twist gives the plate its thickness from the side. |
| Fork legs, one twisted quad each | 16 | Wheels not read as held in forks. |

Each caster is still a wheel mesh and a fork mesh. The side tubes are closed without them.

## Moved into the texture or dropped

- **The four corner wires** (80 triangles): 7 mm strips on the panels' edges. The panels reach 3.5 mm past each corner, so the outline holds. The back pair prints on the gate panel beside the gate frame.
- **The wheels' bevels:** a slightly lighter ring at the edge of the wheel's face.
- **The front swivel bearings:** dropped, not printed. The front plates twist a little more and cover most of the spot.
- **Dropped:** tube caps inside other parts, the grip's caps, the box sides of the seat, ad panel, plates and legs, and the bend pieces on the rim and gate.
- Flat parts use the double-sided wire panel material, on solid patches of the texture.

## Under

`make("under")` gives each big bend one piece instead of two: 12 triangles less. The foot of each upright reads as a chamfer, from the side and from behind. It is slight.

Cuts that show more, so were not chosen:

- 8-sided wheels (32 less): flats.
- The gate's bottom wire printed (6 less): the bright line at the back of the floor goes.
- A one-faced ad panel (2 less): mirrored lettering from the front.

Trade tried: 12-sided wheels (32 more) looked no different at 2 m from 10.

## Still different, close up

- Bumpers and handle ends are triangles where the detailed model has hexagons.
- The front casters have no neck under the plate.
- The printed corner wires take less highlight than a tube.

No plain fault was found to fix in the detailed model.

## Rules that were wrong, unclear or missing

- **Rule 5, a triangle's turn.** Flat to the viewer or corner to the viewer puts the outline off the tube's middle one way. Turned 15 degrees from there, it is as wide from the side as from above. On this frame that took the outline difference from 8.5% to 7.7%.
- **Smooth shading on 3 sides.** Leaning normals halfway left shiny tubes reading as flat white bands. Three quarters round matched the 6-sided tubes better, with no dotted glint seen.
- **Missing: a sleeve over a tube** (a grip) needs no end caps if the tube inside fills it. Both need the same turn, or the inner tube pokes through.
- **Missing: wires on see-through panels.** A wire along a panel's edge can be printed there if the panel reaches the wire's outer side. It loses its highlight, so keep the lines that must read as tubes.
- **Rule 8** also covers plates and straps. One quad with two opposite corners moved shows from two directions, at no extra triangles.
