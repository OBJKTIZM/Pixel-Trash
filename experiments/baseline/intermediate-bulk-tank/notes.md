# Intermediate bulk tank: baseline notes

1,410 triangles down to **634**. "Under" is 590. One 1024 px texture, one material. Size 1200 x 1160 x 1020 mm, the same.
The detailed model is one mesh; this has six named parts: `tank`, `lid`, `vent`, `tap`, `pallet`, `cage`.

## What was kept

| Part or group | Triangles | What looks wrong without it |
|---|---|---|
| Tank sides: 12 corners round, two pieces to each soft corner, five heights | 96 | The rounded foot, the slight bulge and the soft shoulder are its outline between the bars |
| Five corners for the dent | 10 | The bent bar would press on a flat wall |
| Tank top: one more ring of 12, then four corners and a middle | 44 | The top is a low dome, seen against the sky from low down |
| A patch under the tank at the broken corner | 3 | You look up through the hole into an empty shell |
| Lid: 12 sides, collar and cap | 68 | The step between them is 13 px |
| Vent, 6 sides | 16 | Stands on the outline |
| Tap: flange 22, body 19, outlet 12, coupling 24, stem 6, handle 12 | 95 | Each step is 6 px or more, in plain view at the front |
| Pallet deck with its broken corner | 40 | Every corner of the break is 13 px deep or more |
| Three skids, no upper side | 30 | The fork gaps |
| Broken piece, hanging | 12 | It is 12 px thick |
| Cage: 24 level tubes and 23 upright ones, two faces each | 188 | See below |
| The bent bar, two faces, four pieces | 16 | Its kink |
| Four corner posts, two faces each | 16 | The cage's corners. Four-sided posts with tops (40) were tried and looked no better |

The cage is solid mesh, no cut-outs. Each tube is an open V of two faces with its edge outward, seen from both sides. It
covers as much as a three-sided tube from every angle, with 4 triangles for the detailed model's 12. A flat cut-out panel
would be far cheaper, but its 11 to 13 px wires would go thin seen from the side.

## Moved into the texture, or dropped

- The tank's in-between rings and mid-side corners; half of the top's rings.
- The skids' upper sides, the backs of the tap's pieces, the lid's centre fan.

No normal map was needed.

## Faults fixed

- **The cage and the deck's upper face were built inside out,** so they were lit from the wrong side: dark in the sun and
  bright in the shade. Now they are lit rightly. No one paint matches both sides, so the cage and the deck are painted a
  little darker than the original, about halfway: a bit lighter than the detailed model from the front and above, a bit
  darker from the back.
- The label's print was mirrored. It now reads the right way round.
- The tank floated 20 mm over the deck. Its foot now reaches down to it.

## The "under" version

One piece to each soft corner of the tank instead of two (44 triangles). The corner is 66 px round, so it reads as a cut
edge from the front and above, and the shoulder gets a hard corner.

## Rules that were unclear or missing

- "Leave one side out" worked on every cage tube. Worth adding: point the V's edge outward, and bend its shading to round.
- The rule on inside-out tubes asks for two things that pull apart: fix it, and keep the colours as they look now. Fixing it
  swaps the light and the dark side, so no one paint colour matches both.
- The outline tool looks from 2 m, where this object is cut off by the picture's edge. It gives worst figures of 24 to
  27 px, but its own overlay picture showed no such spot. A separate overlay of six views, three of them its worst, found at
  most 4 px away from the picture's edge. The edge is the likely cause, not a proven one.
