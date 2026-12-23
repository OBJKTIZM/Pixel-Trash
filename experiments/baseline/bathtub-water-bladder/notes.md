# Bathtub water bladder: baseline notes

1,343 triangles → **278**. One step too far: **159**. One material. The same 1024 px colour texture size, plus a normal map of 1024 px. Same size within 2 mm (1434 x 249 x 620 mm against 1434 x 251 x 621).

Outline against the detailed model, in pixels at 2 m:

| | Triangles | Area that differs | By more than 2 px | Farthest off, average | Worst view |
|---|---|---|---|---|---|
| Baseline | 278 | 1.01% | 0.14% | 6.2 px | 8.5 px |
| Under | 159 | 1.9% | 0.74% | 11.63 px | 16.6 px |
| First baseline, replaced | 336 | 0.91% | 0.09% | 4.71 px | 5.8 px |

The first baseline had room left: away from the full end, its cuts could not be told apart at full size. So the full end kept its corners, and the middle, the empty end, the tube and the neck were cut further.

## The parts, rethought

- **Pillow, flap and empty end are one skin.** The detailed model lays the flap over a second surface that runs on underneath it. Here the pillow stops just under the flap's free edge and tucks up against it. The edge still stands clear, with a real dark gap below it, and nothing is buried.
- **The flange and the underside are one flat sheet.** The skin stands on it. What sticks out is the flange, what lies inside is the underside. 19 triangles instead of a ring of 152, and the bag gets the bottom it didn't have.
- **The spout is one shape,** plus a low cone for its base. The collar is painted.

## 1. What is kept

| Part | Triangles | What looks wrong without it |
|---|---|---|
| Pillow, up to the flap's free edge | 94 | The round full end goes blunt from the side and from above, so 30 of its corners sit there. The flat top and round shoulders need few. Three hidden corners tuck it under the free edge and close the slit there |
| Flap and roll | 54 | With 14 fewer on the whole skin (a try at 264 in all) the flap's round shoulder gets a flat cut, seen from the tail end. The free edge keeps 8 corners so it stays ragged. Each end of the roll is left open on purpose, as it was |
| Empty end | 24 | The two crumples flatten into one straight ridge |
| Flange and underside | 19 (21 corners) | With 14 corners the edge is a plain polygon |
| Neck, flare and cap | 59 (neck 7 sides, cap 10) | The neck can lose sides, the cap can't: its top shows as an octagon at 8 |
| Spout base | 10 | At 6 it is a hexagon from above |
| Pump tube | 17: 3 pieces, 3-sided | With 2 pieces it loses its slump. The underside is left out where it lies on the pillow |
| Patch's lifted corner | 1 | The patch lies flat |

The tool calls 7 triangles never seen. Four are the underside of the tube where it hangs clear. Without them the tube showed as two thin strands from the tail end, so they stay. Three are on the neck and cap. I did not trace which, and kept them so the shape stays closed.

## 2. What moved into the texture

- **The shading of every fold and crease,** as a normal map. At each point it holds the turn from the low skin's shading to the detailed surface's own. This did the most: the folds look as soft as before on about a fifth of the triangles, so corners were only needed for the outline.
- The thread collar and the gap under the cap, the base's edge, the weld line and dirt on the underside.
- Nothing along the flap's free edge. The first version had painted shadow strokes and a pale line there, and they showed from above as a seam with two sharp bends. Rendered without the paint, the seam was gone. Turning the normal map off as well changed nothing there, so neither the real step nor the normals were to blame. The dark gap seen from the side is real shape and stays.
- The print, patch, dust, scratches and wrinkles are the detailed model's own painting. It was drawn from straight above, so a corner's place in the picture is simply its place on the plan, and nothing had to be baked.

## 3. The under version

159 triangles: 92 on the skin, 14 corners on the flange, 6 sides on the cap and the base, 5 on the neck, 2 tube pieces.

What gives it away at full size, the plainest first:

- **The spout.** From above, the cap and its base are hexagons.
- **The empty end.** From the side and the tail end its crumples become one flat ridge.
- **The outline of the pillow.** The full end is blunt, and the flap's shoulder and free edge run in straight cuts.

The shading gives nothing away: the normal map still draws the folds softly. The first under version, at 229, was too close to tell apart for that reason.

## Faults fixed, and small changes

- The detailed model has no underside. From below you look into it. Now it is closed by the sheet.
- The empty end's tip had a pale vertical face where the colour ran off the painting. The film's colour now carries on past the edge.
- The sides of the bag are still a little streaky, as on the detailed model, because the painting is seen from above.
- The roll's open ends show a bit more blue floor than before, most clearly from the front.
- A thin steep face just behind the free edge showed as a dark streak from low on the tail side. Turning one edge between two triangles removed it at no cost.

## How the corners were found

A small script cut the detailed surface down one edge at a time, always the edge that changed the outline from 20 views and the surface the least, and moved the corners a little after each cut. Then single corners were added back at the two ends, where the pictures still showed blunt spots. For the 278 version the script ran again with the full end's corners barred from being cut.

## 4. The rules

- **Missing: a normal map baked from the detailed surface,** for soft things. The rules allow one for detail taken out of the mesh. It is worth more for the big soft shading: then triangles only have to make the outline.
- **Missing: a flat rim round a thing that lies on the ground** can be the underside's own sheet, standing out past the foot. It costs corners minus 2.
- **Missing: a flap lying on something** needs only its free edge as a real overlap. Behind that, one skin.
- **Missing: when a painting is seen from above, keep the low sides sloping.** The script liked upright sides, which are right for the outline but stretch the picture into stripes. A limit on steepness fixed it.
- **Missing: weigh the ends of a long thing more.** Fitted evenly, the round end gets too few corners, because it is a small part of the whole outline.
- **Missing: paint no line where a real step already is.** The shape draws its own edge. A painted one on top reads as a seam, and it follows the low corners, so it shows where they bend.
- **Unclear: how far "one step too far" should be.** With a normal map a small step hardly shows, so the under version here is cut by over 40%. The small round parts give it away first, because no map can round an outline.
