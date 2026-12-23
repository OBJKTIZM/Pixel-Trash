# Work boot: baseline

119 triangles (the detailed model has 228). "Under" is 115. One mesh named `work-boot`, one 512 px texture, no
normal map. Same size as the detailed model: 116 x 257 x 305 mm.

| Outline against the detailed model | Baseline | Under |
|---|---|---|
| Area that differs | 1.78% | 1.90% |
| Differs by more than 2 px | 0.94% | 1.05% |
| Farthest off, average of 24 views | 12.6 px | 12.9 px |
| Worst view | 16 px | 18 px |

No hidden triangles and no over-cut flat faces.

The upper is no longer a stack of rings. It is ten columns from welt to collar, and each column keeps only the
heights where its own line turns: two at the back centre, three at the sides and back corners, five round the toe
and instep.

## 1. What is kept

| Part | Triangles | What looks wrong without it |
|---|---|---|
| Sole wall, 12 corners round, welt and outsole in one | 24 | The heel turns into a tapered or square block, and the toe loses its round end |
| Underside, one polygon that follows the arch and toe spring | 10 | The sole is open, or the arch goes flat |
| Welt ledge, one polygon | 10 | No pale step between sole and leather |
| Back of the upper (inner side round to outer side) | 14 | The back corners lose their round; without the waist corner the back runs straight from collar to heel |
| Sides of the shaft | 12 | The ankle waist and the torn collar go |
| Front corners, from toe to collar | 16 | The instep goes straight and the stitching and creases bend |
| Toe, below the lace plate | 8 | The toe box flattens and the worn steel patch changes shape |
| Torn rim corner | 1 | The tear becomes a soft dip instead of a V |
| Lace plate, now the front of the shaft itself | 8 | No instep curve, no print for eyelets and laces |
| Tongue flap | 3 | No flopping tongue |
| Inside of the front | 2 | The backs of the laces show inside the boot |
| Floor of the opening, six corners | 4 | You see down to the pale welt, or the dark opening turns into a sharp wedge |
| Lace end, outer side, one strip | 2 | A loose lace is missing from the outline |
| Lace end, inner side, a strip and one triangle | 3 | It loses its bend, which shows clearly from the front |
| Pull loop | 2 | No loop at the back |

Both lace ends earn their place: they break the outline from the front.

## 2. What moved into the texture or went

- **The welt's 3 mm lip over the outsole.** One wall from tread to welt top, with a painted shadow line at the
  lip. The detailed welt also had no underside, so there was a slot behind the lip.
- **The leather behind the lace plate** (hidden). The plate now is the front surface, so its raised edge is only a
  change of colour.
- **Three of the upper's rings** almost everywhere. Upper and plate rows were redrawn so that texture row goes with
  height, and every band (collar, toe cap, rand, mud, eyelets) stays where it was on triangles of any size.
- The rest of the painting is the detailed model's own.

Still not the same, side by side at full size: the S-curve under the collar is weaker, the flap's tip is straight
instead of slightly peaked, the rim and the dark opening are a bit more angular from above, and the tear has no
pale fold under it.

## 3. The "under" version

It drops the waist corner on the two back columns (4 triangles). The back of the shaft runs straight from collar to
heel, and the collar stitching kinks near the tear.

Other cuts tried, each showing more:

| Cut | Saved | What shows |
|---|---|---|
| Sole with 10 corners instead of 12 | 8 | The heel block gets short and tapers underneath |
| Ankle corner off the two front corner columns | 4 | The front of the shaft goes straight and the stitching shifts |
| Flat back to the heel, no centre corner | 4 | The heel becomes a square box |
| Vamp corner off the two front corner columns | 4 | The instep goes straight and the print breaks up |
| Toe-box corner off the toe's middle column | 2 | The worn steel patch changes shape |

## 4. Rules that were unclear or missing

- **Missing: look inside open, two-sided objects.** Merging a raised part into the surface under it put its print on
  the inside too (laces seen inside the boot). Two triangles fixed it.
- **Missing: texture rows by height.** Where paint is laid out ring by ring, redrawing the rows to go evenly with
  height lets rings be dropped or kept column by column with no stretching. This helped more than any other step.
- **Worth adding for organic shapes:** take normals from the detailed model's surface at the kept corners. Also,
  a corner moved between two old ones often holds a curve that neither of them holds alone.
- **Sheets set just inside a wall** can poke through it where the wall is hollowed, and show as a thin bright
  blade. Set them a few millimetres in and look at full size.
- The outline's worst number stayed near 16 px on this shape. It comes from single rounded corners standing for
  two, which hardly shows in the pictures.
