# Septic tank lid: baseline notes

1,014 triangles down to **456**. "Under" is 435. One 1024 px texture, one material, six parts (`lid`, `ribs`,
`ring rib`, `bosses`, `bolts`, `grip`; the detailed model is one unnamed mesh, so this draws 6 times until export merges
them). Size 598 x 106 x 598 mm against 600 x 106 x 600. Nothing comes off.

The disc has 18 corners round instead of 24. Three of them (15 degrees apart) make the bite, and the other fifteen are
20.6 degrees apart. The radius is 0.4% bigger to keep the average width.

## What was kept

| Ring, part or group | Triangles | What looks wrong without it |
|---|---|---|
| Side wall, one band | 36 | It is the outline |
| Flat rim top | 36 | The raised rim turns paper thin on the near side |
| Rim inner wall | 36 | No raised rim: the plate is level with the edge |
| Plate, one flat 9-sided face, corners hidden in the rim | 7 | Nothing under the ribs |
| Underside, one flat 18-sided face | 16 | A hole when knocked over |
| Four bars right across, top and two sides, ends capped | 40 | A must-show |
| The cracked rib's dropped end | 10 | The crack stops being a break |
| Centre boss cap, 8 sides | 6 | The bars' tops fight where they cross |
| Ring rib, a tent of two bands, 16 sides | 64 | With one leaning band it vanishes on the near side and reads as a shadow |
| Eight bolt bosses, 5 sides and a top | 104 | The bolts lose their pale pads |
| Seven bolt heads, 5 sides and a top | 91 | A must-show |
| Grip, one block | 10 | A must-show |

## Moved into the texture, or dropped

- The centre boss's side and dome: the cap, with a soft dark edge and light arc painted round it.
- The gap under the grip is painted on the block's front and back. The two legs and the bar are one box.
- The underside's 65 mm hollow, its 12 mm lip and inside wall: one dark floor 6 mm up. The hollow was near black, so
  from below it reads almost the same; the faint streaks on its wall are gone.
- The ring rib has its own 36 px strip: the plate's paint unrolled round the ring. With the flat top-down picture, the
  painted light line wandered on and off the straight pieces and the ring looked wavy. A faint light line was added
  along its top.
- The flat rim top is tipped toward the bite at its two shoulders (normals only), and the side wall's worn edge follows
  the bite down as before.
- Ribs, bosses and grip keep the detailed model's top-down picture, smear and all.

No normal map.

## The "under" version

Square bolt heads (435 triangles, 3 fewer per bolt). At full size they read as square nuts, most clearly from above.

Also tried: a 12-sided ring rib (16 fewer; plainly a dodecagon), 15 corners round the disc (21 fewer; the outline shows
corners), and a ring rib of one leaning band (32 fewer; it disappears on the near side).

## For the reviewer

The bolts and bosses are 5-sided, where the detailed bolts are hex and the bosses 8-sided. At full size they match;
enlarged, the bolt heads are pentagons.

## Rules that were unclear or missing

- A texture mapped flat from above stops working on a round rib built from straight pieces: a painted circle drifts
  across them. The rules could say to unroll such paint into a strip.
- The underside of a hollow shell has no rule. Where the hollow is dark anyway, a floor just inside the foot costs the
  same as nothing and looks the same.
