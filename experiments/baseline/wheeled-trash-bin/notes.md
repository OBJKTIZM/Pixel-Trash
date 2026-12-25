# Wheeled trash bin baseline

766 triangles to 387 (bin 269, lid 118), "under" 365. Same 1024 px texture and one material. No normal map.

The detailed shape is still built in code first, which also settles the lean. The baseline takes its corners, texture
places and shading from it, so the pose and the paint line up. Parts "bin" and "lid" are kept, and the lid turns on its
hinge as before.

## What is left

| Part | Triangles | What looks wrong without it |
|---|---|---|
| Bin: bevel round the foot, 12 sides | 24 | The bottom corners turn square and the dark bottom edge goes |
| Bin: wall, 12 sides, with one point for the dent | 26 | (the wall itself; the point keeps the dented front corner) |
| Bin: moulded ridge, one leaning face, not across the front | 22 | The corners lose their notch, the sides and back their band |
| Bin: lip underside | 24 | The lip would not stand off the wall, and its dark line goes |
| Bin: lip, outer face | 24 | The thick rim goes |
| Bin: lip, top | 24 | The pale rim seen from above goes |
| Bin: inner wall, down to four corners | 18 | No inside to look into |
| Bin: floor | 2 | No bottom |
| Handle bar, 4 sides with ends | 20 | No handle |
| Handle brackets, two boxes | 20 | The bar floats |
| Hinge sockets, two boxes | 22 | The lid has nothing to hang on |
| Axle, 4 sides | 8 | The wheel floats |
| Bare stub where the other wheel was, 3 sides | 7 | The missing wheel reads as never there, and the lean has no support |
| Wheel: tyre band, 12 sides | 24 | The wheel is flat card |
| Wheel: two flat faces, squares with the circle cut out | 4 | No wheel |
| Lid: skirt | 24 | The thick edge goes |
| Lid: bevel | 24 | The soft edge turns hard |
| Lid: shallow dome | 12 | The top goes flat and shades as a board |
| Lid: inner wall | 24 | The tray under the lid goes |
| Lid: ceiling | 10 | The lid is open from below |
| Lid: hinge ears | 24 | The lid does not reach its hinge |

Rounded corners are two pieces instead of three.

The ridge does not cross the flat front, where the detailed one hardly shows. On the front and the two sides the picture
is laid evenly, at the size it has at the number's height, on the flats' own copies of the corner points. Laid ring by
ring as before, it sheared along each tall face's diagonal and broke the "42" and the panel line at the ridge. The
ridge's lower edge carries the picture of the wall it covers.

## What moved into texture

Only the round outline of the wheel's flat faces, as a cut-out (the one material now has an alpha test; still 2 draws).

## Under

The whole ridge goes: 365. The sides become plain walls, and the outline moves by up to 21 px.

## Things to look at

- The wall's ring at 220 mm is gone (only the dent keeps its point there), so the side walls are a little straighter.
  This is most of the outline figure: with the ring it was about 7 px farthest on average, without it 9.8 px. Side by
  side the difference does not show.
- The number panel on the front now has upright sides; the detailed one leans out a little with the taper.
- Two faults of the detailed model are fixed: its inner wall came through the dent on the front corner, and there was a
  narrow slit under the lid's rim.
- A few triangles are never seen with the lid on (bin 9, lid 7). They are kept because the lid comes off.

## Rules that were unclear or missing

- Lofted shapes: it helps to say "take the corners, texture places and shading from the detailed model". New shading
  turned the one-face ridge into a pale stripe; the detailed ridge's own shading did not.
- A dent in a flat wall can be one free point, without a whole ring round the object.
- A tall tapered face is two triangles, and a picture that was laid over several rings shears on them. It is worth
  saying to lay the picture evenly on such a face, above all where it carries print.
