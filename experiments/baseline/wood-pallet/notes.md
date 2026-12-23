# Wood pallet: baseline notes

Detailed 420 triangles. **Baseline 280.** One step too far 264. One 1024 px texture, the same layout and painting.

Outline against the detailed model (24 views at 2 m):

| Version | Area that differs | By more than 2 px | Farthest off, average | Worst |
|---|---|---|---|---|
| Baseline | 0.04% | 0% | 2.46 px | 4 px |
| Under | 0.04% | 0% | 2.65 px | 4.8 px |

Never seen: 0 (the detailed model has 6). Flat faces with spare triangles: 0.

## What is kept

| Group | Triangles | What looks wrong without it |
|---|---|---|
| 7 top boards, plain boxes | 84 | The deck and its gaps. All six faces of each are seen: the underside from below and between the stringers, the 16 mm edges (12 px) from any side. |
| 5 bottom boards, plain boxes | 60 | The second deck, seen through the top gaps, from the ends and from below. |
| Outer stringers, outer face with round notch corners (2 × 14) | 28 | The notches, which are the outline from the long sides. Two straight pieces per corner; one reads as a slanted cut. |
| Outer stringers, inner face with slanted notch corners (2 × 10) | 20 | The stringer is open from inside. |
| Outer stringers, notch walls (2 × 16) | 32 | Holes in the ceiling of each notch. |
| Outer stringers, top, two ends, bottom between the notches (2 × 8) | 16 | Holes seen through the deck gaps, at the ends and between the bottom boards. |
| Middle stringer, both faces with slanted corners | 20 | The third timber. |
| Middle stringer, notch walls | 12 | Holes in its notches. |
| Middle stringer, top, two ends, bottom between the notches | 8 | As on the outer ones. |

## What changed from the detailed model

- **Notch corners.** Three pieces became two on the outer faces of the outer stringers, and one slant everywhere else.
- **Hidden faces.** The detailed notch stops 6 mm short of the lead board, leaving a sliver of stringer bottom. Each outer
  notch corner now starts at the board's edge, so the bottom under the lead boards is covered and its two walls are gone
  (4 triangles a stringer). The middle stringer's inner corners start at the middle boards' edges too.
- **Shading.** Notch normals come from the detailed round, so the flat pieces shade as a curve.

## Moved into the texture

Nothing new. Nail heads, grain and each board's shade were already painted. No normal map.

## The under version (264)

The outer faces of the outer stringers take the same single slant as the rest. The notch corners read as straight angled
cuts and not as rounds, most clearly at the notches near the middle. It is slight at full size and plain at twice the size.

## Rules: unclear or missing

- **Move an edge a few millimetres onto a neighbour's edge** so a sliver of face is covered and can go. No rule says
  whether this is allowed; here it costs at most about 4 px at one corner.
- **The two faces of a pushed-out outline can differ,** like rings with different side counts: round on the face that makes
  the outline, simpler on the back, with the walls joining them in triangles. "Flat faces" and "Round shapes" don't cover it.
- For plain boards there was nothing to cut: 144 of the 280 triangles are 12 boxes, all seen.
