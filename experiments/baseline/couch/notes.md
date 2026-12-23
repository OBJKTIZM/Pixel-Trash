# Couch: baseline notes

Detailed 2,164 triangles. Baseline 461. One step too far (`make("under")`) 445.

Outline against the detailed model, 24 views at 3 m:

| | Area that differs | Off by more than 2 px | Farthest off, average | Worst views |
|---|---|---|---|---|
| Baseline | 1.01% | 0.33% | 7.51 px | 9.7 px (turn 50, up 8), 9.4 (140, 8), 9.4 (185, 8) |
| Under | 1.22% | 0.37% | 7.51 px | the same three |

Size 2137 x 922 x 1348 mm (detailed 2137 x 918 x 1344). One 2048 texture, one material, no normal map. The tool finds 15 triangles under 1% seen and none spare on flat faces (detailed: 711 and 505). The 15 are listed below.

## What was kept

A cushion or frame part is a block with one chamfer on each edge that shows. Each corner takes its flat face's normal, so one chamfer shades as a round edge.

| Part | Triangles | What looks wrong without it |
|---|---|---|
| Base: front, its two long chamfers, top, bottom | 10 | No front rail or crease under the cushions; without the top, you see through the gaps between cushions. Bottom shows from below. No ends (inside the arms) or back (inside the panel). |
| Back panel: block without the front foot, or the buried half of each end's foot edge | 38 | The back gets hard corners and ends; without the back foot chamfer the bottom edge moves about 6 px. |
| Arms, 23 each: upright faces, four-corner plan chamfers, rounded foot | 46 | Boxy arms, no crease where arm meets base and seat. Open at the top, inside the roll (the top is drawn in 1 mm so no crack shows beside it); the inner back corner is sharp, inside the panel. |
| Rolls, 36 each: 10 sides, two flat ends | 72 | Ends read as octagons at 8. |
| Left seat cushion | 24 | Top fan (4) round one middle corner holds the puff. Front with two chamfers (6) makes the dark crease over the base. Inner side and its edges (8) keep the groove closed. Outer edge (6); no outer side, it lies on the arm. |
| Middle seat cushion | 28 | As above, both sides inner, plus a corner in the top edge behind the front chamfer, which shows the sink. |
| Right seat cushion | 24 | As the left. The split's sag is in its corners. |
| Back cushions, 38 each | 114 | Front fan (5) holds the puff and the peaked top; chamfers, top, sides and upper back are the outline above and behind the panel. No bottom: it sits on the seat. |
| Three standing legs, 4 sides and a foot, 10 each | 30 | Four sides are about as few as a 40 px leg can take (3 not tried). Foot closes the leg against the floor. |
| Broken leg (own mesh, "broken leg"): 4 sides, both ends | 12 | The leg on the ground goes. |
| Two bricks | 24 | Unchanged. |
| Six foam lumps: the outermost corners of each detailed lump, wrapped, inward faces and the one inside the arm dropped | 39 | The foam is the damage: fewer corners made the upper arm lump visibly shorter. |

## What moved into the texture

- **Buttons** (9 cones, 108 triangles): six-sided dark studs with a faint dimple round each.
- **Tuft dimples**: that soft dark patch, no dents in the mesh.
- **Shading on the frame** (darker near the ground and at each part's foot): painted by height into the front, back and side projections, with the factor converted to sRGB. The corners keep only the darker sides, so nothing smears across the big faces.
- **The slot where the base meets each arm**: a thin dark strip.

Cushion shading stays in the corners' colours; the chamfer and middle corners are enough to hold it. The plaid and stains are the detailed model's own painting code, unchanged.

Fixed rather than copied: the detailed rolls smear the plaid down one side (the print wraps backwards across one face). It now has one clean seam, where the roll sinks into the arm. The detailed base's back also lay in the same plane as the panel's back; it is gone.

## The 15 the tool counts as never seen

All of them are slivers that show from some angle, mostly in the slots between cushions. Removing them lets the background or an inside show.

| Which | Triangles |
|---|---|
| Base top, the floor of the gaps between cushions | 2 |
| Back panel front, one half | 1 |
| Middle seat cushion, left side (2) and half the right side (1) | 3 |
| Middle back cushion, half the back (1) and left side (2) | 3 |
| Right back cushion, the back face | 2 |
| Right back cushion, the slanted edges between its back and sides | 3 |
| Upper brick, half its top | 1 |

The right back cushion's back face reads 0.00% in the tool, but seen from behind and to the left, 50 degrees up, a thin sliver of it shows, so it stays.

Removed as buried: half of each panel end's foot edge (2), inside the arm and base; one foam face flat against the arm (1). Removed as spare: a corner splitting each arm's back face (2); a corner in the middle cushion's front edge (2). That last one had been filled over, so the front edge was straight all along: the earlier note that it made the sunk edge was wrong. A real dip in that edge would cost the 2 back.

## Under, and other cuts judged too far

- **Under: rolls with 8 sides (-16).** Hardly shows from the front; the spiral ends read as octagons close up, mostly from behind. It shows least of the cuts below.
- Seat cushions without the bottom chamfer: the crease over the base goes, and cushion and base read as one block.
- Back panel without its back foot chamfer: a band about 6 px wide along the back's bottom edge (-4).

Cut and not missed: the back cushions' bottom chamfers and bottoms, the side middle corners on every cushion's front.

## About the rules

- Unclear: do faces that rest on the ground count as "lying against another"? I kept them (leg feet, brick bottoms); they show only from below ground.
- Missing: rounded soft edges. One chamfer, cut at about 0.65 of the radius and shaded with the flat faces' normals, matched a three-ring rounded edge here.
- Missing: what to do with shading held in vertex colours. It costs no triangles, so keep it where the corners left can hold it, and paint it where they can't. Multiply in the texture needs the factor raised to 1/2.2.
- Rule 2 and the brief's "size within 2 px" pull apart on long edges: the panel's back foot was hard to see in the near picture but plain in the outline.
