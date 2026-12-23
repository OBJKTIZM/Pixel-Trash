# Rain barrel: baseline notes

1,448 triangles down to **585**. "Under" is 557. One 1024 px texture, one material, one part (`rain barrel`), one draw
(the detailed model has two). Size 711 x 920 x 695 mm against 706 x 922 x 697.

The wall and ribs have 14 columns, one of them on the dent. The foot and the rim keep 18.

## What was kept

| Ring, part or group | Triangles | What looks wrong without it |
|---|---|---|
| Rounded foot: ground edge, chamfer, shoulder, 18 sides | 72 | It is the line the barrel stands on |
| Wall, foot to lower rib (18 to 14) | 32 | Holds the barrel |
| Lower rib, three rings: two feet and a crown | 56 | The rib is in the outline |
| Wall between the ribs, with one corner more on the dent | 30 | No dent in the middle of the side |
| Upper rib, three rings | 56 | As the lower one |
| Wall, upper rib to the rim roll | 28 | Holds the barrel |
| Rim roll, outside (14 to 18) | 32 | The mouth loses its rolled edge |
| Top of the rim: two bands, 18 sides, with the crushed place | 72 | The lopsided rim, the line the eye follows |
| Bowl, down to the screen (18 to 12) | 30 | The top no longer sinks |
| Screen and hole, one flat face | 10 | Open top |
| Black gap under the screen where the bowl has sagged | 4 | The screen looks glued into the bowl from behind |
| Underside | 16 | A hole when knocked over |
| Tap: flange 6 sides (16), body 6 (12), nose 6 (20), spout 5 (13), stem 3 (6), lever (12) | 79 | One of the two things that say rain barrel |
| Overflow: collar 6 sides (16), pipe 6 (16), drop 6 (16), elbow lid 6 (20) | 68 | The other one |

Tube ends that sit inside their neighbour are left off. The ring at the inner edge of the lip is shaded twice (steep
above it, gentle below), so one ring does the work of two.

## Moved into the texture, or dropped

- The torn mesh screen is painted over the black hole in the top. Only black showed through it, so it looks the same,
  and the second material and the see-through pass are gone.
- The walls of the hole under the screen.
- Eleven wall rings: on the plain stretches and the flat of the foot.
- The rim roll's two top rings are one. The picture there is laid out by true length, so the pale scuffs keep their
  width and place and the top stays plain.
- The bowl's in-between rings.

No normal map. Smooth shading is read from the detailed shell; the ends of the long plain stretches are shaded nearly
upright.

## Cuts tried from 704

| Cut | Saved | Result |
|---|---|---|
| Top of the rim, three bands to two | 36 | Kept |
| Ribs, four rings to three | 56 | Kept. The crown is a ridge, not a flat; not missed at full size |
| Collars and tube sides of the tap and overflow | 18 | Kept |
| Spout 5 sides to 4, lever from a box to a three-sided bar | 7 | Put back: the spout looked thinner and the lever pointed |
| Tap nose into its body, elbow lid into its drop | about 32 | Not kept: both fittings lose a step |

## For the reviewer

The ribs' crowns are the thing to look at: worst outline difference is now 7.8 px (it was 6 px).

## The "under" version

12 columns (557 triangles): the dent's edge turns into a sharp notch that hides part of the first letter of "NOT", and
the sides run straighter in some views (outline 11 px off). It is a small change; the dent is where it shows.

## Rules that were unclear or missing

- "Flat things painted" also covers a see-through screen with nothing but black behind it. Worth saying, since it can
  remove a whole material.
- A flat part resting on a surface that has been pushed down leaves a gap. When painting it away, check the gap from the
  damaged side.
- When a ring is dropped, a picture that runs by ring number stretches. It has to be laid out again by true length.
