# Sandbag baseline: notes

324 triangles → **86** (body 73, neck 13). One step too far: **78**. Same 1024 px colour and normal maps, same size
within 1 mm (528 x 118 x 250 mm against 528 x 117 x 249).

An earlier build at 62 went too far: straight top edge, a chamfered box underneath, the neck flowing straight out of the
bag and a kinked weave at the gather.

Outline against the detailed model, in pixels at 2 m:

| | share of area that differs | by more than 2 px | farthest off, average | worst views |
|---|---|---|---|---|
| Baseline, 86 | 3.41% | 0.82% | 5.85 px | 9.9, 9, 8.1 |
| Under, 78 | 3.67% | 0.91% | 5.91 px | 10, 9, 8.1 |
| The earlier 62 | 5.06% | 1.9% | 6.83 px | 9.9, 9.2, 8 |

## What was kept

The body is five lines of corners running along the bag: the underside's edge, where the side rolls under, the widest
line, the top shoulder and the flat top's edge. A line has a corner only where its shape turns.

| Group | Triangles | Without it |
|---|---|---|
| Square end face | 4 | a hole |
| Sides rolling under, and their run into the neck | 20 | the bag tucks in to a flat chamfer |
| Shoulders, widest line to top shoulder | 14 | a flat-sided prism |
| Top shoulder to the flat top's edge | 16 | no rounding over the top, no dome |
| Gather into the neck, upper part | 4 | a hole |
| Flat top | 11 | a hole |
| Underside | 4 | a hole seen from below |
| Neck, root to pinch | 6 (4 sides + 2 under) | no neck |
| Neck, pinch to flared end | 6 (4 sides + 2 under) | no tie and no flare |
| The mouth, one face painted dark | 1 | the neck ends open |

## What each corner added since the 62 bought

A corner on one side costs 2 triangles, so a pair costs 4. No whole ring was added.

| Corners, both sides | Triangles | Buys | Area that differs without it (tried on a 94 build, 3.27% with all) |
|---|---|---|---|
| Where the side rolls under, at two places | 8 | the soft lower side, and the thin shadow under the edge | 6.03%, worst view 18 px |
| Dome's peak, top edge | 4 | the top edge bends instead of running straight | 3.64% |
| Dome's peak, top shoulder | 4 | the round shoulder along the middle | 3.87% |
| Dome's far end, top edge | 4 | the top stays high to the middle, then drops | 3.48% (mild: about 4 px in the back view) |
| Gather's top shoulder | 4 | the weave curves round the gather instead of kinking | 3.32% (hardly in the outline) |

Changes that cost nothing:

- The end's rounding ring moved down and in, so the top rises to the dome.
- The widest line moved out to 125 mm where a middle corner had carried the bulge. The bulge corner then went.
- The neck's root moved 4 mm in and narrowed. The body's side of it faces forward and the neck's side faces up, which
  makes a crease there.
- The lower sides read their normals from lower on the detailed shape.
- Every strip is cut the way that bulges most, worked out in code.

## What moved into the texture

One thing was painted that the detailed model made with shape: a soft dark ring where the neck leaves the body, with a
faint light lip on the neck's side. The creases, weave, seam and tie cord were already in the two maps. The rest of the
painting code is the detailed model's (without the damage and sand parts this bag doesn't use).

Dropped from the detailed model: the neck's inner faces (now the one dark mouth face), a cap inside the body under the
neck and the neck root pushed into it (7 triangles never seen). The baseline is one closed surface.

## The "under" version

It drops the dome's far corner and the gather's top shoulder (78). The top runs straight from the peak to the gather,
and a straight kink crosses the weave on the gather. Both are mild; they are the least-showing of the cuts turned down.

Cut because nothing showed: a bulge corner on the widest line (replaced by widening its neighbours) and an underside
corner that lay almost on the line between its neighbours.

Tried and left out: a corner to round the square end's upper corners (+4). It moves about 5 px and hardly reads. The
end is where the baseline still differs most to the eye: a few straight edges where the detailed one has a curve.

## The rules

- **Missing:** for soft shapes, compare the shading enlarged, not only the outline. The 62 build's outline numbers were
  fine while it looked stiff.
- **Missing:** add single corners on the lines that run along a shape, not whole rings. Each costs 2 triangles.
- **Missing:** look for corners on a flat face that lie almost on the straight line between their neighbours.
- **Unclear:** "3 sides under about 20 pixels" for tubes. This neck is about 45 px at its root and 3 sides still
  worked, because it lies on the ground.
- **Useful:** normals read off the detailed model's smooth surface at the same spot.
