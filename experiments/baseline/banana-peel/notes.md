# Banana peel: baseline notes

272 triangles down to **146**. The step too far is **122**.

Each strip is a V across (two edges and a keel) where the detailed strip has four corners, with rows placed where it turns. The three whole strips end in the detailed strip's last ring and tip, which make their curl. Each strip has two faces back to back, dark skin and pale inside, that meet at the edges.

## What was kept

Strip counts include both faces.

| Part | Triangles | What looks wrong without it |
|---|---|---|
| Stalk, five sides | 10 | With four sides it reads as a square post. |
| Stalk, broken top | 3 | Open top; the break is a must-show. |
| Stalk, foot | 3 | Open hole from below. |
| Strip back: stalk to first row (no keel at the root) | 6 | The strip leaves a gap at the stalk. |
| Strip back: two middle spans | 16 | With one span the strip is a bent stick. |
| Strip back: last row to end ring | 8 | The end is a straight stub, not flared and lifted. |
| Strip back: end ring to tip | 4 | The end is cut off open. |
| Strip long: stalk to first row (keel at the root) | 8 | Without the root keel the broad pale shoulder goes thin. |
| Strip long: two middle spans | 16 | A row fewer makes a straight plank. |
| Strip long: last row to end ring | 8 | The rolled lip goes flat, and the raised tip goes from behind. |
| Strip long: end ring to tip | 4 | The end is cut off open. |
| Strip front: stalk to first row (keel at the root) | 8 | Without the root keel it thins to flat slivers by the stalk. |
| Strip front: two middle spans | 16 | A row fewer makes a straight plank. |
| Strip front: last row to end ring | 8 | The dark turned-up end becomes a thin sliver. |
| Strip front: end ring to tip | 4 | The end is cut off open. |
| Torn strip: stalk to first row (no keel at the root) | 6 | Gap at the stalk. |
| Torn strip: middle span | 8 | With one span fewer it is a straight board. |
| Torn strip: ragged end, four points | 10 | The torn end is no longer torn. |

## Moved into the texture

- The five small raised blooms on the pale inside (2 mm lifts). Their mould was already painted there.
- The stalk's middle ring, which stepped in by 1.6 px.
- The flat floor of each strip's trough and the small waves along its edges. The normals come from the detailed model, so the trough still shades as one soft curve.

The painting code and the 512 px texture are unchanged.

## Faults in the detailed model, fixed

- The strips started a few millimetres clear of the stalk, with background showing between. Their roots now start inside it. This is the worst outline number (21.8 px, from behind and above).
- The two skins of each strip were open along the edges. They now meet there, at no cost.

## The step too far

`make("under")`, 122: one row fewer along each whole strip, curled ends kept. It shows in the near pictures: the strips go straight and stiff, the sag and the S bend flatten, and the peel stands 4 mm lower (38 mm against 42).

## Tried and turned down

- **Blunt ends without the end ring** (134 in all): the three tips stopped curling up, which is a must-show, and the front one had a stray point.
- **Four corners in each end ring** (158): the long strip's lip is a little rounder. It can hardly be told apart at full size, so it stayed out.
- Two-corner ends, a four-sided stalk (square post), one middle row fewer on the torn strip (a board).

Still different from the detailed model: the long strip's lip is a little sharper.

## Rules

- "One two-sided face" for a thin strip doesn't work when the two sides are painted differently: a two-sided face shows one picture on both. It takes two faces back to back.
- Worth adding: closing two skins at their edges is free.
- Worth adding: compare each tip or end one by one against the detailed model. A lost curl moves the outline numbers very little and is easy to miss in the whole picture.
- The two near pictures missed the gap at the stalk; other views showed it.
