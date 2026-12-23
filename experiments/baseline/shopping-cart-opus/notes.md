# Shopping cart: baseline, Opus build

1,246 triangles down to **194**. Same two materials, same 1024 px texture, no normal map. `make("under")` is **178**.

Outline against the detailed model, 24 views at 2 m:

| Version | Triangles | Area that differs | By more than 2 px | Farthest off, average | Worst views |
|---|---|---|---|---|---|
| Baseline | 194 | 27.91% | 4.42% | 9.19 px | 15, 14, 13.3 px |
| Under | 178 | 27.92% | 4.43% | 9.19 px | 15, 14, 13.3 px |

Read these with care. The see-through wires count as outline, so a grid moved by a pixel or two reads as a large difference, and the numbers barely move when a wheel changes.

## 1. What each triangle is for

| Part | Triangles | Without it |
|---|---|---|
| Side tubes, 3 sides, 4 lengths each | 48 | The frame is gone. With one piece in the bend, not two, the corner over the back wheel looks snapped (12 triangles) |
| Side tubes' front ends | 2 | You look into a hollow tube from the front |
| Handle, 3 sides, cut on the slant to share the side tubes' last corners | 6 | No handle. It needs no end caps, and nothing is hidden inside a joint |
| Base front, 3 sides | 6 | The frame is open at the front |
| Basket sides, floor, front | 8 | No basket |
| Back gate, one sheet out to the uprights and up to the hinge rod | 2 | No gate, hinge rod or upper brackets |
| Flat strip on top of the rim | 8 | Hardly shows in the near picture, but from above the rim breaks into dashes |
| Lower brackets, one flat face each | 4 | The basket's bottom floats clear of the uprights |
| Child seat, one flat face | 2 | No seat. Its 12 mm edge is hardly missed |
| Ad panel, a front and a back, 8 mm apart | 4 | With one face the letters read backwards from the front |
| Wheel sides, a square with a round wheel cut out in the texture, 2 a wheel | 16 | No wheel faces |
| Wheel treads, 8 sides | 64 | See "under" |
| Forks: a plate and two bars, all flat | 24 | The wheels float |

Each caster is its own group, `caster front left` and so on, holding a wheel mesh and a fork mesh. Nothing is missing behind them.

## 2. What went into the texture

- The corner wires, the gate's frame, the hinge rod and the upper brackets, 4 to 18 px thick. A corner wire is printed on both panels that meet there, so it is never seen edge-on.
- The rim's side. The strip on top gives it its width from above.
- The bumpers and the red grip, as bands of colour on the tubes.
- The round of the wheels, the thickness of the fork's plate and bars, and the gap under the front plates.

Each panel now has its own piece of the texture, at 0.72 pixels a millimetre (it was 0.61), so the printed wires stay crisp.

These parts have no mesh of their own any more: corner wires, gate top wire, hinge rod, handle grip and corner bumpers.

**What still differs, if you look for it:** the bumpers toe in a little and end in a point, because they carry on along the side tubes; the handle's ends are plain corners, not capped stubs; the fork and seat have no real thickness; from some angles there is a small notch between a wheel's side and its tread.

## 3. The "under" version

The treads go from 8 sides to 6 (16 triangles). The notch between tread and side gets deeper, and on the front wheels a dark sliver of the far side shows past the tread. It is close: at full size it takes a second look.

Also tried:

- **One piece in each bend** (12 fewer): shows at once.
- **No strip on the rim** (8 fewer): fine from the front, breaks up from above.
- **The trade the other way, 10-sided treads and straight bumpers** (28 more): cleaner enlarged, little gained at full size.

## 4. The rules

- **Missing: a round flat face can be a cut-out.** Two triangles with a circle in the texture are rounder than any number of sides. The sides round it then only fill the gap, so 8 do. It needs a see-through material, which this object already had.
- **Missing: thin wires along a panel's edge can be printed on it.** At a corner, print on both panels.
- **Missing: tubes that meet at a corner can share one slanted cut.** That saves the caps and hides nothing.
- **Missing: a two-sided material** makes one flat face do for a plate. Letters on it read backwards from behind.
- **Rule 5, 3-sided tubes:** a triangle centred on its tube looks shifted toward its flat side. Moving it 1.5 mm toward the corner lined it up better from most sides; the bottom runs still sit a pixel or two low from some.
- **Shading "about halfway back to flat"** was too much here. It left a hard line along the grip and burnt out the base front. A quarter looked right, with no dotted glints.
- **The outline numbers** say little about a see-through object. Measuring with the panels filled in would help.
- **The picture tool:** its PNGs are partly see-through along cut-out edges. A viewer that ignores that shows bright specks which aren't in the model. Saving them on a solid background would fix it.
