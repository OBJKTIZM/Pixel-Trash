# Dumpster: baseline notes

1,310 triangles detailed, **201** baseline (body 167, lid 34), 193 "under". Same 2048 px texture, the same 2 materials, same size (1848 x 2848 x 1541 mm). A 1024 px normal map is new.

| Outline against the detailed model (24 views, 3 m) | Area differs | By more than 2 px | Farthest, average | Worst |
|---|---|---|---|---|
| Baseline | 0.49% | 0.13% | 6.22 px | 12.4 px |
| Under | 0.62% | 0.24% | 7.82 px | 12.4 px |

The worst view (turn 275, up 60) is a few specks at the hinge, not a wrong edge.

## What was kept

| Part or group | Triangles | What looks wrong without it |
|---|---|---|
| Outer walls | 8 | No box. Each is flat: the dents are shading |
| Underside | 2 | Open when knocked over |
| Inner walls | 8 | You see through the box from above |
| Floor inside | 2 | No floor to see down to |
| Rolled rail: 4 faces on each of 4 sides | 32 | With 3 faces the corners go pointed (that is "under"). The faces against the walls are gone |
| Two fork pockets: 3 sides each, in 2 lengths | 24 | The bent mouth and the crushed one go straight |
| Pocket mouths: 4 flat ends, painted | 8 | Open ends with nothing in them |
| Three skids, open underneath | 30 | The box sits on nothing. With one side left out, a notch shows |
| Four hinge brackets | 34 | The blocks along the back edge go. A side is 1 triangle where the rail hides its other corner, 2 on the outermost two |
| Hinge pin and the bent stub | 14 | Nothing left of the lost lid. 3 faces would be waste: the lower one never shows |
| The lost lid's knuckle | 5 | No sign that a lid tore off |
| Lid: outer and inner sheet | 6 | No lid. 3 each because of the broken corner |
| Lid: skirt | 6 | The lid reads as a card from the side |
| Lid: two hinge straps, open ended | 12 | The lid floats off its pin |
| Lid: handle, a block with two cut-out long sides | 10 | No light under the bar |

## What moved into the texture

- The dents in all four outer walls: normal map, baked from the detailed walls. The mesh there is dead flat.
- The rail's eight flats: shading over 4 faces.
- The dark inside of the fork pockets and the cut edge round each mouth: paint. A real funnel cost 16 more and looked the same at 3 m.
- The gap under the lid's handle: cut out.
- Not baked: the dents on the inside. Opposite inner walls share one picture, so they can't have different shading. The difference hardly shows in the dark.

## What "under" cuts

The rail goes from 4 faces a side to 3. Its corners turn from blunt to pointed, clearest at the front corners from the side and at the back corners from behind.

## Rules

- The tube rules stop at 20 pixels wide. This rail is about 40 and sits on a wall's edge: it takes 4 faces, only the ones that show, with its roundness as shading. With 3, its corners show against the background.
- Nothing says what a dent in a flat wall costs. It costs no triangles unless it bends an edge you can see.
- Nothing says that a normal map on a two-sided material turns inside out when the face is wound the wrong way. The rail's shading came out reversed until it was turned.
- The other gaps are in the skip bin's notes.
