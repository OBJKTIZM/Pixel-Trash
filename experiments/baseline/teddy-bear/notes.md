# Teddy bear: baseline notes

481 triangles, down from 1,270. The under version is 382. One material and one 1024 px texture, as before.

| | Triangles | Outline area that differs | By more than 2 px | Farthest off, average | Worst view |
|---|---|---|---|---|---|
| Baseline | 481 | 2.40% | 0.41% | 6.41 px | 9 px |
| Under | 382 | 3.22% | 0.86% | 8.15 px | 9.9 px |

The first baseline had 381 triangles. It was judged too angular for a plush toy, so it became the under version, and the baseline got corners back where the outlines peaked.

Every soft part is a ball with no rings. A small script moved a fixed number of corners about until the outline and the faces lay as close as they could to the detailed ball, then left out the faces buried in a neighbour. The second round counted the outlines from the front, the side, above, the usual angle and behind most. I tried several corner counts for each part and picked by eye.

## 1. What is kept

| Part | Triangles | What looks wrong without it |
|---|---|---|
| Body | 76 (40 corners) | With 36 the back comes to a point between two straight lines, seen from the side. With 28 the hips and shoulders turn into corners |
| Head | 72 (38 corners) | With 34 the back of the head peaks from the side. With 28 the cheeks are corners from the front |
| Snout | 22 | With one corner less, the chin caves in under the mouth and the smile breaks |
| Nose | 17: a rim of 8, 4 corners in front, 3 faces closing the top | With one corner less in front and an open top it ends in a spike in profile |
| Eye | 11: a rim of 7, 3 corners in front, turned to follow the face | A plain cone of 7 is a sharp sliver in profile |
| Left ear, right ear | 17 + 13 | The round top turns into a point |
| Ear stuffing | 8 | The tuft becomes a spike |
| Collar | 16: 9 sides below, 7 above | The top edge is mostly under the head, so it needs fewer. With 8 and 6 it starts to look angular |
| Bow | 18: 7 for each loop, 2 for each tail | With 6 for each loop it sank into the collar |
| Belly stuffing | 21: three lumps, flat faces | One lump loses the clump |
| Arms | 40 + 40 (22 corners) | With 21 the left paw ends in a straight cut from the front. With 16 both do |
| Legs, with the pads | 48 + 48 (26 corners, 7 of them round the pad) | With 21 the undersides are long straight lines that meet in a corner |
| Tail | 14 | With 8 corners it is a cube |

The tool calls 5 triangles never seen: one each on the body, tail, right leg, left ear and belly stuffing. I kept them: my own check, with rays from every direction, does see a little of each.

## 2. What moved into the texture

- The foot pads are printed on the flat end of each foot, and the inner ears on the front of each ear (36 triangles gone).
- The knot, the folds and the shading of the bow.
- All the fur, stitches, patch, rip and mouth are the detailed model's own painting, baked onto the new faces in a front and a back view of each part. So the print sits where it did and doesn't swim on big faces.

## 3. The under version

This is the first baseline: 12 corners fewer on the body, 10 on the head, 6 on each arm, 5 on each leg, and the simpler eye and nose. It shows at full size. The cheeks are corners from the front, the paws end in square cuts, the legs' undersides are straight lines, the back is straight between shoulder and tail, and the eye is a sliver in profile. The face still holds.

## Kept or changed on purpose

- On the detailed bear the foot and the ear bulge through the flat pad and inner ear, so brown fur shows in the middle of them. That is how it looks now, so it is printed the same way.
- The tail used the body's whole painting. The baseline tail only takes the plain back, so the patch can't show up on it.
- The bow's loops now touch the collar instead of standing clear of it, so they need no backs.
- The bow's tails are turned a little outwards, so they don't vanish from the side. From the exact side they are still thinner than before.

## 4. The rules

- **Missing: how to cut a ball.** "Sides times rings" is the wrong way to think about one. Corners spread freely need far fewer triangles for the same outline: 72 against 168 on the head.
- **Missing: corners should stand slightly outside the old surface,** but on big parts not by more than about 3%. Further out, single corners show as peaks: that is where the cheeks and paws went wrong.
- **Missing: soft parts need checking view by view.** An even fit all round still left peaks in the outline from the front and the side. Count the outline in the views that are judged.
- **Missing: mirror the snout and nose.** The best numbers gave a crooked snout. The head didn't need it: free corners gave a rounder outline. Spend extra corners round the nose and mouth, where people look.
- **Missing: small round things on a face** (eye, nose) should be turned to follow the surface they sit on.
- **Missing: when corners move a lot, bake the old painting** onto the new faces rather than looking up each corner. Looking up corners bends the print on big triangles.
- **Unclear: the "never seen" count.** It looks from 72 views, so it can call a face hidden that shows a little from others.
- The rules changed from draft 3 to draft 4 while I was building. I followed draft 4 at the end.
