# Bicycle: baseline

2,502 triangles down to **826**. The same two materials and one 1024 px texture, no normal map. `make("under")` is **794**.

Outline against the detailed model, 24 views at 3 m:

| | Area that differs | By more than 2 px | Farthest off, on average | Worst |
|---|---|---|---|---|
| Baseline, 826 | 12.12% | 1.3% | 13.27 px | 19.4 px |
| Under, 794 | 12.17% | 1.3% | 13.27 px | 19.4 px |

The differences are mostly thin parts moved by under a pixel. The farthest-off spots are thin things left out on purpose: the rod over the mudguard and the rails under the saddle.

## What was kept, and why

| Part | Triangles | What looks wrong without it |
|---|---|---|
| Tires and rims, each: a crown, two widest lines and the rim's inner edge, 24 corners each | 192 × 2 | With 20 or 22 on the crown the wheel is a polygon from the side. With 16 on the widest line the turned wheel is plainly kinked, and with 20 slightly. Without the crown the tire is square seen from the front, and loses its line of light |
| Spokes, 28 ribbons of 2 | 56 | The wheels are empty |
| Hubs: a bar and two five-sided plates each | 20 | The spokes meet at nothing |
| Head tube, with its top closed | 5 | The frame has no front |
| Top tube, down tube | 8 | The diamond |
| Seat tube and saddle post, as one bar | 4 | The diamond, and the saddle floats |
| Four stays | 16 | The rear wheel has nothing to hang from |
| Saddle: 3 rings of 10 corners | 56 | With 8 corners on top it has a notch at the back. With no thick side it comes to a sharp edge |
| Clamp under the saddle | 4 | The rust-red bar under the saddle, plain from behind |
| Fork: steering tube, and both legs with the crown as one bent bar | 24 | The legs' bend shows from the side |
| Handlebar, one bent bar | 12 | The swept-back shape |
| Grips, 4-sided, outer end closed | 20 | With 3 sides the end is a black triangle against the sky |
| Stem, brake levers | 16 | The rust block in the middle; the levers stick out in the outline |
| Bell: 6 corners, then 3, then a flat top | 10 | A lump on the bar's outline |
| Brake cable | 4 | A dark line across the basket, plain from the front |
| Basket: 8 edges and 10 posts as bars, 3 floor wires as ribbons | 78 | As ribbons, the edges break into dashes from above and some posts vanish |
| Rack: struts as bars (16), rails and cross wires as ribbons (12) | 28 | As ribbons, the struts vanish from straight behind |
| Reflector: its back and its top | 4 | The red mark |
| Mudguard, one sheet | 17 | With 7 pieces it has corners. The two edges' corners alternate, so it still shows seen from the side |
| Chainring (8), cog (6) | 14 | Two rust discs |
| Cranks and axle as one bent bar, and the snapped pedal's stub | 16 | The pedal floats, and the left side loses its crank |
| Pedal, open underneath | 10 | Without its ends you see through it from the side |
| Chain: top run, and the hanging run in two | 12 | As ribbons, the hanging run vanishes from some sides |
| Kickstand leg and its foot, a low ridge | 8 | The bicycle leans on nothing |

The tool finds no hidden triangles. It counts 2 spare ones on the front tire's flat foot, where both halves of the tread lie in one plane. They can't go: the crown's two corners there also belong to the tread on either side.

## How the bars got so cheap

Most bars are a 3-sided tube with **one side left out**, and two-sided faces: 4 triangles, not 6. The outline is the same as the whole tube's from every side, because it still has all three corner lines. From the open side you see the inside of the other two, which reads as a tube at this size. The open side faces down, or in towards the wheel.

The thinnest wires (spokes, floor of the basket, rack, cable) are **ribbons of 2**, twisted by 48 to 74 degrees from end to end. A flat ribbon vanishes edge-on, and a full quarter turn or more makes it look tapered.

## What moved into the texture

- The rim: a band on the tire's inner side.
- The steel cups at both ends of the head tube.
- The change from teal seat tube to chrome post.
- Shading at those joints: thin dark lines.

They are painted into the empty lower half of the same 1024 px texture, copied from its own paint. The teal bars look up the same place as before, so most of the rust lands where it did. Seen from a bar's open side, the rust is the far side's.

## What was left out

The rod from the mudguard to the frame, the two rails under the saddle, the bottom bracket's shell (the crank axle is thicker instead), the plate at the kickstand's top (its leg is wider there), and the three short basket brackets, which sat within a few pixels of the bar and head tube.

## Coming off

Each wheel is one mesh with its hub and spokes, placed by its own axle, so it can spin. The frame is whole without them. The cog and chain stay with the frame, or the chain would end in the air. On a real bicycle the cog leaves with the wheel.

## Faults fixed

- The detailed model's cog floated about 10 mm off the frame. It is now a low cone that reaches it.
- The rear tire hung 3 mm above the ground. Both tires and the kickstand's foot now touch it, within half a millimetre.

## The widest line needs all 24 corners

The first build gave the tire's widest line 16 corners against the crown's 24. Side on it looked right. Once the wheel is turned, though, the widest line is the outline, not the crown, and it showed as kinks. On both wheels:

- **16:** kinks at the front wheel's lower left and right edge, seen at the judging distance.
- **20:** close, but the front tire still wavers at its upper left in the hero view, and has a corner on its right edge from behind.
- **24:** as round as the detailed tire in both near pictures.

So 24 is needed. The idea of a third fewer corners on the widest line only holds for wheels seen side on, which a loose or leaning wheel never is.

Part of the kink at the front wheel's foot had another cause, and the fix was free. The flat tire stood on a corner. It now rests on an edge, as the detailed one does, so its foot is flat and wide instead of pointed.

## Under

The widest line goes from 24 corners to 20 on both wheels: 32 triangles less. What shows is the slight waver described above.

## Weak spots

- From below, the front wheel's spokes are fainter than the detailed model's.
- The saddle has lost the plank-like stripes round its side, which came from a stretched picture. It looks smoother.
- The mudguard's rust is back on its tail, but its streaks are a little narrower than the detailed one's, and a few now show from behind too.
- 16 draws against 2, because the parts keep their names. Merged on export, the frame would be 2 and each wheel 1.

## About the rules

- **Missing: leave one side off a thin tube.** "3 sides are enough" stops at 6 triangles. With two-sided faces, 4 give the same outline. It saved about 100 triangles here. It should help the lawn chair, office chair and shopping cart too.
- **Missing: thin wires.** Say when 2 triangles will do: a slightly twisted ribbon under about 3 pixels wide. Wires that make a box's edge still need 4.
- **Unclear: cut-outs.** A wheel's spokes are the best case for one, but the rule allows it only where the object already has a see-through material, and this has none. So the spokes are real. A cut-out would save about 50 triangles, and cost a third material and spokes that thin out with distance. The owner may want to decide that for wheels in general.
- **Worth adding:** on a tire, the widest line needs as many corners as the crown. It is the outline whenever the wheel is turned. "Rings can have different side counts" tempts you to cut it.
- **Worth adding:** a flat spot on a round shape should rest on an edge between two corners, not on a corner.
- **Worth adding:** a thin curved sheet can alternate the corners of its two edges, for one extra triangle, instead of getting a fold down the middle.
