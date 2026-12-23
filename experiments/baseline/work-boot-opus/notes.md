# Work boot baseline: notes

Detailed 228 triangles, baseline **88**, under **86**. One mesh, one material, one 512 px texture, no normal map.

| | Outline area that differs | Over 2 px | Farthest off, average | Worst views |
|---|---|---|---|---|
| Baseline | 3.03% | 1.77% | 17.73 px | 27.4 px (turn 140, up 8), 25 px (turn 320, up 60), 24.6 px (turn 320, up 30) |
| Under | 3.25% | 1.97% | 18.21 px | the same three |

The worst three are all beside the lace tails, which moved a few millimetres when their tops were joined to the edge of the lace plate.

## 1. What is left

| Part | Triangles | What looks wrong without it |
|---|---|---|
| Sole wall and welt edge, one band: 12 corners at the ground, 10 at the welt | 22 | The outline of the sole. The ground row has two corners more, for the raised arch that makes the heel. Without the back centre corner (tried) the heel turns square |
| Tread | 10 | The underside. Its rungs run side to side, so the fold at the arch falls on an edge |
| Welt's top, one flat piece under the leather | 8 | The pale ledge. Its middle is the insole you see down the shaft |
| Toe band, foot to a row of 3 corners | 6 | The toe goes flat. Without the row's centre corner (tried) it looks square and its stitching runs crooked |
| Instep, toe row to ankle | 5 | The rise to the ankle |
| Lower sides, up to one ankle corner a side | 4 | The narrowing from the sole to the ankle |
| Outer side of the shaft | 4 | The shaft, and the collar's torn dip |
| Inner side and back of the shaft | 7 | The shaft, and the round back of the opening |
| Beside the lace plate | 6 | The bend where the instep turns up into the shaft |
| Lace plate: 2 flat pieces, one bend | 4 | The front of the shaft, and the sharp laces and eyelets |
| Lining behind the plate | 2 | The laces' print shows through, back to front, inside the boot |
| Tongue flap | 2 | The tongue flopping forward |
| Lace tail, outer side | 2 | It stands out past the outline from the front |
| Lace tail, inner side, with its bend | 4 | Without it (tried) the boot plainly has one lace missing |
| Pull loop | 2 | The loop above the collar |

## 2. What went

- The lace plate was a second skin over the leather. It is now the leather itself, on the same sharp part of the texture, with a painted dark edge for its step.
- The welt's 3 mm step out from the sole is a painted shadow. The wall leans out instead.
- The welt's ledge was a fan of 12 round a centre point; the tread too.
- The upper's rows at 155 mm and 200 mm, and the ankle row round the back and sides: the back is straight to within a few pixels. A trial pair of heel-bulge corners (4 triangles) hardly changed the picture or the numbers.
- The centre column of the plate and tongue, and the centre of the collar's back edge, which the pull loop covers.
- The dark floor in the shaft. You now see down to a dark insole. From straight above, the inside is browner and deeper than the detailed boot's black disc.
- The sole wall's print is mirrored left and right, so it has about twice the pixels along its length. The tread and welt top have their own places in the old empty space.

Faults fixed: the lace tails floated clear of the boot and now start at the edge of the lace plate, the bent one in one piece.

Differences left: the torn collar reads as a sagging dip with its band following it, not a sharp V. The shaft is a little straighter, without the slight waist under the collar.

## 3. The under version

It drops one corner on each side of the collar's back (2 triangles). From above and behind, the opening turns from round to square-cornered. From the front it hardly shows.

Other cuts tried and judged worse: the toe row's centre (2), the sole's back centre at the ground (2), the whole heel centre column (6), the inner lace tail (4).

One trade tried: 4 triangles for a heel bulge. Not worth it.

## 4. The rules

- **Missing: which way the diagonals run.** With few triangles it matters as much as where the corners are. The shortest diagonal across a rounded corner caved the shaft in. Across the instep it pinched the stitching. Turning an edge is free, so try it before adding a corner.
- **Missing: a corner's place in the texture.** When a corner moves, look up the detailed surface's texture point at the new spot. Keeping the old one bent the toe stitching.
- **Missing: the back of a single skin.** Joining two skins can put a print where it shows from inside. Here the fix cost 2 triangles.
- **Rule 1 could say more.** A flat piece running under another part (n - 2) is cheaper than a ledge round it (2n), though most of it is hidden.
- **Outline numbers:** loose strips a few millimetres out of place set the worst views here, not the boot's shape.
