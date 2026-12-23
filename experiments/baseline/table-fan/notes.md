# Table fan: baseline

822 triangles, from 1,438. Under: 814. Same 1024 px texture, three materials.

| Version | Triangles | Area differs | By more than 2 px | Farthest, average | Worst view |
|---|---|---|---|---|---|
| baseline | 822 | 4.06% | 0.16% | 4.31 px | 7.4 px |
| under | 814 | 4.09% | 0.16% | 4.31 px | 7.4 px |

Much of the outline difference is the cord, fixed on purpose (below). The three-sided post and the flatter blades show as thin slivers too.

## What was kept

| Part | What it is | Triangles | What looks wrong without it |
|---|---|---|---|
| base | bottom ring to rim, 12 sides | 24 | at 10 sides the round base reads as a polygon |
| base | rim to top bevel | 24 | the soft top edge |
| base | top, in to the collar's 7 sides | 19 | the top has a hole |
| base | collar sides and top, 7 sides | 19 | the foot of the post; at 5 sides it reads as a nut |
| base | bottom cap | 10 | open underneath (the detailed model was) |
| base | control slab, five faces | 10 | the keys have nothing to sit on |
| keys | two red keys, five faces each | 20 | must show |
| post | three sides | 6 | nothing to hold the head |
| cord | five three-sided spans and an end cap | 31 | the bends go; a dropped corner makes it stiff |
| cord | two bare strands, three-sided spikes | 6 | must show |
| housing | four rings of 9 sides, two caps | 68 | without the ring at -60 mm the top turns into a bent line |
| knobs | oscillation knob: 3-sided stem, 5-sided cap | 22 | the knob on top; a 4-sided cap reads square |
| knobs | two tilt pins, 5 sides, outer end capped | 26 | the motor floats between the yoke's arms |
| yoke | one U, pulled out | 28 | the head has no holder |
| guard-back | back rim, 16 spans | 64 | the cage's depth and outline |
| guard-back | 8 spokes, one span each | 32 | the back grill |
| guard-front | 16 spokes, the snapped one a single span | 124 | must show; the middle corner makes the dome |
| guard-front | 8 pieces across from rim to rim | 32 | the two rims float apart |
| guard-front | inner ring, 12 spans | 48 | at 8 it is an octagon, face on |
| guard-front | middle ring, 16 spans | 64 | a ring missing from the cage |
| guard-front | front rim, 16 spans | 64 | the outline |
| logo | disc, 8 sides | 28 | at 6 it is a hexagon |
| hub | 7-sided cone, both ends | 24 | the blades have no centre; the back closes it when they come off |
| blades | four whole (6 each), one snapped (5) | 29 | must show |

**The wire.** Each span is a three-sided tube with the face turned into the cage left out, drawn two-sided: 4 triangles, not 6. Two faces cover the same outline as three from every side, and I saw no difference. It saves 214 triangles over three-sided wire. A single flat ribbon (2 triangles) is the next step, and it shows: some spokes go fat and others thin away.

**Parts that come off.** `front-guard` (the wires and the logo disc) and `rotor` (hub and blades, on the fan's axis, so `rotation.z` turns them). The pieces across the rim go with the front, so the back half is left clean. Both were hidden in turn to check what is behind.

## Moved into the texture

- The broken key's stub, painted with its socket on the slab's top. That face has its own patch, taken from half of the copper swatch.
- Nothing else. No normal map. The blades' middle column (their cup) is gone; its shading stays in the corners' normals.

Also gone outright: the middle corner of each back spoke (1.5 px off a straight line), the blade station near the root (3 px on one edge, behind the guard), and every buried face.

## Faults in the detailed model, fixed

- The tilt knobs floated 6 mm outside the yoke, and the motor touched neither arm. The pins now run through the arms into the motor.
- The hub stood 6 mm in front of the motor. It now reaches back to it.
- The base had no bottom.
- The cord was squashed nearly flat where it runs sideways. It is now round all along.
- The stem of the top knob stopped just short of the motor.

## Under

The logo disc with 6 sides instead of 8 (-8). Face on it reads as a hexagon nut. It shows least of the cuts judged too far.

The others, and what showed:
- inner ring at 8 spans (-16): an octagon, face on;
- base at 10 sides (-12): flats round its outline;
- motor without its middle ring (-18): a bent line along the top;
- collar at 5 sides (-8): a nut shape;
- knobs at 4 sides (-10): square pins;
- cord without its droop corner (-6): stiff;
- flat ribbons for the back spokes (-16) or the pieces across the rim (-16), or for all spokes (-94): uneven wire and glints.

## Rules that were wrong, unclear or missing

1. **Tubes:** add that a thin three-sided wire seen from all round can lose one face if it is two-sided. Same outline, a third fewer triangles. It needs a two-sided material, which I counted as the same material.
2. **Wire cages:** nothing says what to do with one. Cut-outs are allowed only where the object already has see-through material, so I did not try a cut-out guard. The rule should say whether a cage may use one.
3. **Under:** "the cut that shows least" can end up saving almost nothing (8 triangles here), which proves little about where the floor of the big part is. Perhaps ask for the one that shows least on the biggest part.
4. **Caps with a picture that runs from the middle out** (the back of the motor): with no centre point the grime cannot be radial. I mapped it flat and kept the rim's tone near the band's. Worth a line.
