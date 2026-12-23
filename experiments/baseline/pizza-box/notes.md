# Pizza box: baseline notes

Detailed 82 triangles, baseline **12**, under **10**. The shut box is one plain box, 368 x 57 x 365 mm, the same size and place as the detailed model. Every wall sits flush with the lid and floor, so nothing stands out at the corners.

Outline against the detailed model (both versions print the same): 0% of the area differs, 0% by more than 2 px, farthest off 0.08 px on average, worst 1 px (turn 140, up 30 and turn 320, up 30).

## Kept

| Part | Triangles | What looks wrong without it |
|---|---|---|
| lid (top face) | 2 | No top: the box is open and the print is gone |
| front outer (front face, with the lid's and floor's edges) | 2 | See-through front |
| back wall | 2 | See-through back |
| side outer left | 2 | See-through side |
| side outer right | 2 | See-through side |
| floor (bottom face) | 2 | Nothing while it lies flat. Tipped or picked up, it is a hole |

## Moved into the texture

- **Lid's edge and floor's edge:** a band 3 mm wide, a shade darker than the white, along the top and bottom of the four walls.
- **Cut ends of the walls at the corners:** brown stripes with the wave on the two side faces, 6 mm at the front (two boards) and 3 mm at the back.
- **Thumb notch** (28 triangles of cut edge, plus the hole in the face): a dark half circle with the same 12-sided outline, and a brown rim for the cut edge, widest at the bottom. The normal map leans the rim in toward the middle, so the light falls on it as on the real edge.
- **Tuck flap:** only its dark print showed, through the notch. It is part of the painted notch.
- **Fold grooves:** the detailed model already had them in its normal map. They are redrawn on the box's faces.
- **Lid print:** unchanged.

Both textures went from 1024 to 512 px at the same texel density (0.83 px per mm), because only the outside faces are needed now.

**What is lost:** the painted notch has no depth. From high above, the detailed model shows the brown bottom of the recess, and the baseline shows mostly dark. It is about 2 px at 2 m, and the near pictures match.

## Under

It drops the floor (10 triangles). From above and from the sides it is identical. From below you see into the box and out through it. There is no other cut to try: every other face of a box shows at once.

## Rules and brief

- The brief asks for brown board at the lid's edge. In the detailed model the lid's edge is a fold, painted a darker white; brown shows only at the corners. I matched the model.
- The brief says the notch is about 38 mm across. It is 51 mm, which is about 38 px at 2 m.
- rules.md doesn't say whether the face an object rests on counts as hidden. I kept it, and used it as the under version.
- rules.md says "no more texture than it had" but not whether a smaller one is wanted. It is free here, so I took it.
- Nothing else in the detailed model was changed or fixed.
