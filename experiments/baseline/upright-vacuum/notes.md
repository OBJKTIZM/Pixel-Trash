# Upright vacuum: baseline notes

412 triangles (detailed model 1,444). "Under" is 400. One material, one 1024 px texture, no normal map.

## What is kept

| Part | What it is | Triangles | What looks wrong without it |
|---|---|---|---|
| floor-head | wall from the ground to y 56 mm, 12 corners | 24 | no head; the bumper's dark wall goes |
| floor-head | rounded edge, 56 to 76 mm (carries the name) | 24 | a square-shouldered box, and the lettering bends |
| floor-head | slope up to the crown, 12 corners to 8 | 20 | the head's hump goes |
| floor-head | crown, 8 corners | 6 | hole on top |
| floor-head | sole | 10 | hole underneath, seen when knocked over |
| bag | 8 sides; bands between heights 170, 250, 400, 560, 680, 762 mm | 80 | each ring is a turn of the outline. Without the 560 ring the belly turns into a diamond |
| bag | bottom | 6 | hole under the dark frame |
| bag-clip | foot of 8 corners shared with the bag, 5 corners above, and a top | 16 | no stub on the bag. With its own corners the foot crossed the cloth in a zigzag |
| housing | 8 sides; bands between 70, 160, 550, 605 mm | 48 | 160: the waist at the base; 550 and 605: the dome |
| housing | top point, inside the collar | 8 | open top |
| housing | bottom | 6 | see into the shell from low down |
| collar | 4 sides and a top | 10 | the stem goes straight into the cream shell |
| pivot-knuckle | only the part hanging below the housing | 10 | gap between head and housing |
| stem | 3 sides and an end | 7 | no stem |
| grip | 4 sides, 7 pieces, two flat ends over the stem | 60 | with 5 pieces the D is visibly angular. With 3 sides it was thick, pointed at the top and missed the stem |
| wheel | 8 sides, two faces | 28 | no wheel |
| axle | 3 sides, both ends buried | 6 | no bare axle |
| wheel-brackets | two 4-sided posts | 24 | wheel and axle float |
| cord | 3 sides, 3 pieces, cut end | 19 | with 2 pieces the droop is a hard elbow |

## What moved into the texture

- The bumper's 4 mm step: a dark band on the head's wall, with a lit top edge.
- The belt cover (48 triangles): painted on the head's slope.
- The bag's dark frame: the bottom of the bag's own shape, painted dark.
- Where the pivot barrel pokes through the housing: dark patches on the housing.
- The wheel's chamfer and stepped hub: rings painted on flat faces.
- Gone: the release pedal (32 triangles), wholly inside the housing. The hidden overlap of head and bumper, and the barrel's upper half.

The detailed model's texture runs by ring number, not by height. The painting is therefore copied texel by texel into a new layout of the same 1024 canvas, where height (or the view from above) places each row, so rings could be removed without the print moving. The dark and chrome noise got smaller areas. The lettering kept its resolution.

Faults fixed:

- The detailed housing is open underneath; this one is closed.
- The detailed model's three tubes (stem, grip, cord) are inside out: their faces point inward, so you see the far wall. That is why the round discs show at its grip's ends from views that should not see them. Here they face outward.

## The "under" version

The floor head's back corners get one piece each instead of two (10 corners, not 12): 12 triangles. It shows only faintly, as a sharper back corner from the side and from below. From the front it looks the same. Two other cuts showed more: a 5-piece grip, and the bag without its 560 mm ring (both tried before the grip got four sides).

## Outline

The worst views (just under 10 px, looking down from 60 degrees) are at the grip, where a square tube with square ends differs most from a round one. From the side the D matches.

## Rules: wrong, unclear or missing

- "Start from the detailed model's painting code" and "look up its place again" don't cover a texture that runs by ring number. Copying the paint into a layout that runs by height frees the rings.
- Lettering on a slope must be mapped along the surface. Projected from above it lost most of its rows.
- "Three sides under about 20 px" leaves 20 to 30 px open. At 27 px, three failed on the grip: it needed four.
- "Flat face to the viewer" matters at a tube's open end too: a diamond end reads as a point, a square one as blunt.
- Where a small part stands on a soft one, the rules could say to share the corners, as they do for two tubes.
- "Under" is unclear when the next cut hardly shows: is it a new baseline or the floor?
