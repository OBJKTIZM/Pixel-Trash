# Heating oil tank: baseline notes

2,778 triangles down to **916**. "Under" is 876. The detailed model's own 2048 px painting and one material, with one soft
line added at each weld. Size 1529 x 1414 x 715 mm against 1528 x 1414 x 714.

The detailed model is one mesh without part names. The baseline has ten named parts: `tank`, four legs, `filler`, `gauge`,
`vent`, `valve`, `drain plug`.

An earlier baseline had 1,130. Its "under" (1,058, the weld without its foot) didn't show at full size, so it was cut again.

## What was kept

| Part or group | Triangles | What looks wrong without it |
|---|---|---|
| Shell: 18 sides (8 round the top, 8 round the bottom, one for each straight side), two rings at each end | 144 | The crest of the weld stands on the outline. Without it the end is a plain cone |
| Shell: three rings for each of the two bands, and the plain wall between | 180 | The bands stand 6 px clear of the outline along the top |
| Corners added for the three dents | 14 | The front dent goes flat; the two small ones notch the outline at the top back and the front bottom |
| Two flat ends | 32 | They close the tank |
| Leg flanges, 7 sides, no upper face | 19 each | From below they are the widest thing on the leg |
| Leg collars, 5 sides, with an underside | 13 each | The step between pipe and flange |
| Leg pipes, 5 sides | 10 each, 20 on the kinked leg | The kinked one needs a joint |
| Feet, 8 sides, open underneath | 22 each | With 7 sides they showed a point beside the round ones |
| Sleeve at the kink, 5 sides, open ends | 10 | It is 2.5 px proud and marks the bend |
| Filler: base 22, neck 10, cap 16, bar 4 | 52 | Three clear steps against the sky, with the bar on top |
| Gauge: base 19, neck 8, plate 19, dome 33 | 79 | With one ring and a point the dome looked like a tent |
| Vent: base 19, post and knuckle 28, arm and bell 24 | 71 | The bend, the knuckle and the open bell are its outline |
| Valve: body 19, stem 4, wheel 17, copper line 4 | 44 | The wheel is 3 px thick and seen edge-on from the front |
| Drain plug: neck 8, hexagon 16 | 24 | It stands outside the tank's end from the front |

The filler's bar, the valve's stem and the copper line are open Vs of two faces, seen from both sides.

## Moved into the texture, or dropped

- The foot of the weld, at both ends. A soft dark line and a faint light one stand for it.
- The detailed shell's six in-between rings and the extra corners on the straight sides.
- One of the four rings at each end. The crest moved 10 mm out to stand for two.
- The shallow dish of the ends. They are flat now, 5 mm further out. The pressed step in them (8 mm) was already painted.
- The undersides of the feet, the filler's cap, the gauge's plate and the valve's wheel. The material is two-sided, so the
  upper face shows from below. The feet read as shallow cups from there.
- The nut under the valve, the valve's stub, the hidden ends of pipes, and the wheel's side inside the tank: all buried.
- The vent's arm and bell are one bent tube, and its post and knuckle are one piece.

Smooth shading is read from the detailed shell's normals at each new corner. No normal map was needed.

## The "under" version

7 pieces round the top and the bottom instead of 8 (40 triangles). The tank goes flat along the top and the bottom. It
shows from the end, and from behind, where the top of the near end turns into a straight edge.

Also tried: post, knuckle, arm and bell of the vent as one tube (4 fewer). The knuckle went, and it looked like a cut block.

## Rules that were unclear or missing

- An even number of pieces round a half circle keeps a corner at the very top and bottom, so height and outline stay
  put. An odd number leaves a flat there.
- A small dome needs a small flat top, not a point. At 34 px wide the point shows, however good the shading.
- A dent on a cut-down shell is cheap when its corners are added on the lengthwise edges only: 2 triangles each.
- Judge "under" at full size first, not enlarged. Enlarged, almost every cut seems to show.
