# Wicker basket baseline

1,368 triangles to **406**. "One step too far" is **390**. One 1024 px texture as before, no normal map, 2 materials (was 3).

| Version | Triangles | Outline area that differs | Over 2 px | Farthest, average / worst |
|---|---|---|---|---|
| Baseline | 406 | 2.14% | 0.16% | 4.78 / 6.4 px |
| Under | 390 | 2.23% | 0.18% | 4.88 / 6.8 px |

A first build of 366 was sent back: rim corners, a handle in straight pieces, square feet with a point inside the bowl, and a
bare patch too bright and pink.

## What is kept

The rim has 20 sides, the bowl below it and the floor 14, joined by one band.

| Part | Triangles | What looks wrong without it |
|---|---|---|
| wall: bottom corner (base to foot) | 28 | The rounded bottom turns into a hard corner, several px off |
| wall: lower curve (foot to belly) | 28 | The bowl turns into a cone |
| wall: upper wall, where 14 sides become 20 | 34 | Same |
| wall: underside of the rim | 40 | The rim no longer rolls out from the wall, it is only a flare |
| wall: rim top, outer face | 40 | The rim reads as a thin lip, not a thick roll (tried) |
| wall: rim top, inner face | 40 | Same |
| inner wall, one straight band, 20 to 14 | 34 | No inside, or corners along the inner edge of the rim |
| floor, flat 14-corner face | 12 | Hole in the bottom, from above |
| base, the same underneath | 12 | Hole, once knocked over |
| handle: 13 lengths of a 3-sided tube, joints by how much it turns | 78 | The arch shows straight pieces. Four joints mark the bare patch |
| two handle feet: slim bindings from under the rim to the handle | 36 | The handle doesn't hug the rim, and the outline loses 11 px there |
| loose strand, 3 sides, pointed | 9 | A "must show" |
| 5 broken strands, 3-sided spikes | 15 | A "must show" |

## The rim: joined band against a whole wall

Joined was cheaper. A whole wall of 20 sides is 454, of 24 sides 518. A rim of 24 cost 32 more than 20 and could not be told
apart at full size. A lower bowl of 16 could not be told from 14.

## Moved into the texture

- The thin cane band under the rim (192 triangles as its own ring): cane stripes, a dark line below, a light edge. Enlarged,
  it lacks a bump of about 5 px on each side of the outline.
- The floor's centre-to-edge mapping, unwrapped into a round patch so the face needs no centre point.
- The body weave is redrawn so it runs evenly with height (the old one was uneven by ring), so rings can sit anywhere.
- The bare patch is toned down to the colour seen on the detailed model. The strands keep their own untoned copy.
- Layout: body rows 0 to 512, cane strips 512 to 768, floor and strand cane 768 to 1024.

## Under: 12 sides below the rim instead of 14

The base and the lower sides show corners.

## Faults in the detailed model, fixed and not copied

- **Both floors faced the wrong way.** Looking in, you saw the bright outer weave; from below, the dark inner floor. The floor
  now faces up in the inner wall's colour (the intended, darker floor colour read as a black hole). **This is the most
  visible difference from the detailed model, seen from above.**
- Rim, handle and handle feet were inside-out tubes, showing their far inner side. They now face out, so their light and
  shade differ a little. The bare patch is matched from the front; from behind it is darker than the detailed model's.
- The inner wall used back-side drawing, which a GLB file can't carry. It is now wound inward.
- The handle feet were open at both ends; now closed. The handle's ends, hidden inside them, are gone.

## Rules: unclear or missing

- "Same colours" and "fix a plain fault" clash when the fault is large and visible. Say whether to copy what is seen or what
  was meant.
- A curved tube has no rule for how many lengths. Up to about 15 degrees of turn a joint looked smooth here; 17 did not.
- Joining two side counts by one band works well for an open rim, and could be named under "Round shapes".
- At full size a rim under 20 sides showed corners here, though the outline numbers barely moved.
- Pointed tips drop under a pixel and inflate "farthest off". Lengthening the point by about 8% fixed it.
- Check the detailed model's tubes for winding before copying its normals or its look.
