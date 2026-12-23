# Office chair: baseline notes

Detailed 1,324 triangles. **Baseline 461. Under 441.** One 1024 px texture, no normal map, one material.

Outline at 2 m (24 views): area differing, area off by more than 2 px, farthest off on average, three worst views.

- Baseline: 0.83%, 0.07%, 4.78 px; worst 7.2, 7.1, 6.7 px.
- Under: 0.84%, 0.08%, 4.81 px; worst 7.2, 7.1, 6.7 px.

The worst spots are under the seat: the arm bar's mitred bend and the three-sided lever, where the detailed model has a rounded bend and a box.

## What was kept

| Part | Triangles | What looks wrong without it |
|---|---|---|
| Legs: four sides, two pieces each (5 × 16) | 80 | With one straight piece the level run over each caster goes, and the legs read as flat sticks |
| Leg tip caps (5 × 2) | 10 | Open leg ends |
| Hub: eight sides (16) and two ends (12) | 28 | The round boss at the middle; its underside shows from low down |
| Column cover: six sides, no ends | 12 | The column. Both ends are against other parts |
| Casters: six-sided outline (5 × 12) | 60 | Fewer sides come to a point; they are the chair's feet |
| Caster outer faces (5 × 8) | 40 | Open casters; each comes off |
| Mechanism: box without a top | 10 | The box under the seat |
| Lever: three sides and the outer end | 7 | The lever. A flat sheet would vanish edge-on |
| Tilt knob: six sides and a bottom | 16 | The knob under the front; with four sides it is a square block from below |
| Cushion walls, shell rim included (2 × 24) | 48 | The thick seat and back, with round corners in two pieces; one piece shows as cut corners, most on the back |
| Cushion bevels, straight sides (2 × 8) | 16 | The soft edge: it carries almost all the shading |
| Cushion bevels, corners (2 × 12) | 24 | With one point at each top corner the seat's far corner sticks up as a spike |
| Cushion flat tops (2 × 6) | 12 | The seat and the back's front |
| Cushion undersides (2 × 10) | 20 | The seat from below and the back from behind |
| Spine: one mitred bend, top end cap | 18 | Joins the back to the seat |
| Arm bars: one mitred bend, inner end cap (2 × 18) | 36 | The arms' posts |
| Arm pads (2 × 12) | 24 | The top of the T |

Each arm is a group (`arm left`, `arm right`) holding its bar and pad. Each caster is one closed mesh, `caster wheels k`, hood included. Each cushion mesh includes its shell.

## What moved into the texture, and what went

- The 12 mm shells: a dark band at the foot of each cushion's wall.
- The change of tone where the detailed model's edge round began.
- The split between hood and wheel on each caster's outer face, and the pin.
- The welt is painted as before; a corner's points take the square corner's print, so it turns the corner.
- Gone: the column inside its cover, the caster stems, the hidden faces between cushion and shell.
- The casters now meet the legs along a flat top, not at a corner.
- The bevel is not a true quarter round's chord: it is 26 mm deep on a 37.5 mm round (back 23.6 on 33.75) and reaches 30 mm in (back 27), which stays within about 3 px of the round.

## Under

Five-sided casters (20 fewer). The casters come to a point on one side and on top. This is the closest call: at full size it hardly shows, and a judge could take 441 as the baseline.

Judged too far and showing more:

- one point at each cushion's top corner (16 fewer): a spike at the seat's far corner;
- one piece in each cushion corner (32 fewer): cut corners;
- straight legs (40 fewer).

Tried the other way: eight-sided casters (40 more) hardly show at full size, so they are not in.

## The rules

- Nothing covers a rounded slab. What worked: one bevel with the slab's own normals, two pieces in each corner as seen face on, and two points at each corner of the flat top.
- Rule 6 asks for two pieces at a right angle. On a flat bar with a 16 mm bend (12 px) one mitre was enough; the rule could go by the bend's size on screen.
- A part that comes off needs faces that the tool counts as never seen (casters, arm bars). The spine's two hidden ones are kept too: without them a sliver behind the seat is see-through.
- The brief wants the lever and mechanism seen from low down, but the near pictures only look from above. Only -below.png and the outline views check them.
- "Keep the part names" doesn't say what to call two parts made into one shape.
