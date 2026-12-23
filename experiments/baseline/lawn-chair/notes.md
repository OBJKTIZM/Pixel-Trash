# Lawn chair baseline: notes

Classic, open, plastic arm caps only. No folded, variant or damaged builds.

| | Detailed | Baseline | Under |
|---|---|---|---|
| Triangles | 628 | 228 | 204 |
| Size, mm | 520 x 748 x 605 | 520 x 748 x 608 | same as baseline |
| Never seen / spare flat | 8 / 0 | 0 / 0 | 0 / 0 |
| Outline area differing / by over 2 px | | 5.99% / 2.11% | 6.01% / 2.12% |
| Farthest off, average | | 7.42 px | 8.13 px |
| Worst three views, px | | 9.5, 9.5, 9.2 | 10.9, 10.5, 10.0 |

The worst views of the baseline are the leg tops, which are longer on purpose (the fault fixed below).

## Kept

| What | Triangles | What looks wrong without it |
|---|---|---|
| Legs, 4 straight runs, 3 sides | 24 | No frame. Two sides would be a flat ribbon |
| Base braces: the 2 bars on the ground | 12 | No bar on the ground |
| Base braces: 4 bends, 2 pieces each | 48 | 1 piece each reads as a cut corner (the under) |
| Seat and back frames: sides and top runs | 36 | No frame |
| Seat and back frames: 4 bends, 2 pieces each | 48 | The back's top corners read as chamfers |
| Seat back tube and back foot tube | 12 | Webbing hangs from nothing |
| 8 tube ends, one triangle each | 8 | See into a hollow tube at the pivots |
| Arm rest and cap, one box each side | 24 | No arm rests |
| Stops: front, back and outer end | 12 | Front or back: the tab is missing or see-through. Outer end: a 3.7 x 18 px sliver goes from the side |
| Webbing, a quad each | 4 | No seat or back |

Each pair of legs and its brace is now one bent tube. The mesh names split it where the bend starts, so it costs no triangles.

## Moved into the texture

- The strip's 5 mm edge: a grey metal band along the bottom of the cap's sides.
- Round tube ends: a dark disc in a metal rim, so the triangle doesn't look like an arrowhead.
- The webbing's far corners, cut to transparent (18 mm) so they don't stick out past the bends.

No normal map. The textures are the same two 1024 px sheets.

## Under

The base braces' bends drop to one piece (24 triangles). They are the lowest and least seen bends, and at 2 m the front corners still show two hard angles.

## Changed on purpose

- **Fault fixed:** the detailed model's legs stop 12.5 mm short of the arm rests, so the arm rests float. The legs now run into them, with no end caps.
- The back's top tube runs 4 mm lower, so the chair is still 748 mm tall. The back brace's bar sits 5 mm lower along its leg so it rests on the ground.
- The seat's front tube reaches 3 mm further forward, from the triangle's corner.
- **The arm cap can no longer come off.** The strip is only an underside now. A removable cap or the bare-strip pick would cost about 24 more triangles.
- Stops are open at the bottom and inner end.

## For rules.md

1. **Say how to place a bend's points.** Sharing the turn evenly (30, 30, 30 degrees for 2 pieces) stays within 1.5 mm of the true arc. Points sampled on the arc turn 22.5, 45, 22.5 and look much sharper.
2. **3 sides can replace 6 with no stretch.** A triangle as wide as the tube has the hexagon's perimeter, so the same average width and the same texture strip, and the same front and side extents.
3. **Turn a flat face of a 3-sided tube to the viewer** where bands are printed. Where two faces show, straight bands bend into a V.
4. **Check what was fitted to the round shape.** A triangle's corner poked through the webbing and the webbing's corners showed past the shorter bends.
5. **A mitred ring shears printed bands** near a bend. Give each corner its own u from its place along the straight run (no extra triangles).
6. **Loose parts are unclear.** "Two parts that always touch and never move can be one shape" against keeping names and parts that can come off.
7. **"To the millimetre" can't be met exactly** with 3 sides. A few millimetres under 4 px seems the honest limit.
8. **The outline numbers count fixed faults as differences.** The tool could say which parts were changed on purpose.
