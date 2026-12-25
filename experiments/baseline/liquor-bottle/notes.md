# Liquor bottle: baseline notes

496 triangles before, 250 after. The same three materials and one 512 px texture.

| Part | Triangles | Why |
|---|---|---|
| Glass, foot bevel | 24 | the chamfer shows in the outline |
| Glass, straight body | 24 | 12 columns, three to a corner, none down the flat sides |
| Glass, shoulder and neck base (4 bands) | 96 | the front outline, and the streaks bend with it |
| Glass, neck | 24 | runs up inside the cap |
| Glass, bottom and mouth | 20 | flat, no middle point |
| Cap: side, soft edge, top | 58 | 12 sides, crooked, with its dent |
| Label curl | 4 | unchanged |

**Into the texture:** the cap's groove and bottom step; the bottle's bottom and the cap's top, drawn flat; the lip, thread and dark mouth. The texture's seam moved from the back's middle to a corner.

**Shading** on the glass is taken from the detailed shape. On the cap it is set by hand.

**Cap off:** the cap is drawn from both faces, so it is hollow inside for no extra triangles.

**Still different:** the body's corners are a touch crisper. The scratches that ran to a middle point on the bottom and the cap's top are now loose scratches, on purpose. The mouth is painted flat, so it has no depth close up.
