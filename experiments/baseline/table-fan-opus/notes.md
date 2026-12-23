# Table fan (opus build): notes

Detailed 1,438 triangles, baseline **510**, under **486**. One 1024 px texture, as before. Four materials, one more than before: the wires need their own see-through one.

Outline against the detailed model (24 views): baseline 12.9% of the area differs, 1.17% by more than 2 px, farthest 5.83 px on average, worst 8 px. Under: 13.43%, 1.3%, 5.84 px, 8 px. Nearly all of it is wires a pixel or two aside.

## 1. What each triangle is for

| Part | Triangles | Without it |
|---|---|---|
| Front guard: shell, 16 sides at the rim, 8 at the bend, a point under the logo | 32 | The dome goes flat or the rim turns angular |
| Front guard: one extra corner in the middle of the dent | 2 | The dent is about 6 px too shallow |
| Front guard: logo disc, a square with a round cut-out | 2 | No disc standing proud of the wires |
| Front guard: 8 upright sheets, one for each pair of spokes | 20 | From the side the spokes vanish and it stops being a cage. Three follow the dent (3, 4 and 3), the rest are 2 each |
| Back guard: side band between the two rims, 16 sides | 32 | The rims thin out from the side, and the 8 struts go |
| Back guard: a flat band round each rim, 2 at 32 | 64 | The rims go thin and break up. See section 5 |
| Back guard: cone from the rim into the housing | 16 | No back spokes |
| Back guard: 4 upright sheets | 8 | The back spokes vanish from the side |
| Blades: 4 whole at 2 each, the snapped one 3 | 11 | Nothing left to cut. The third is the notch |
| Housing: body, 10 sides, 7 at the tail | 42 | The bulge or the rounded tail goes |
| Housing: front face, 10 to 7 | 17 | A hole behind the blades |
| Housing: hub, 7 sides to 5, with its end | 15 | A hole in the middle once the guard is off |
| Housing: knob on top, stem of 3 sides, cap of 5 | 22 | It makes the outline. Its underside shows from low down |
| Housing: two tilt knobs, 6 sides | 32 | They make the outline from the front and back |
| Yoke: one U, 4-sided bars | 28 | A thinner bar loses its lit edge. All faces show from somewhere |
| Post, 5 sides | 10 | With fewer, its width changes as you walk round |
| Base: rim, 3 rings of 12 | 48 | See the under version |
| Base: top, 12 to 7 | 19 | - |
| Base: collar, 7 sides, with its top | 19 | The post runs straight into the base |
| Base: underside | 10 | You look straight through it (a fault in the detailed model) |
| Base: control slab, no bottom | 10 | - |
| Keys: 2, no bottoms | 20 | They stand 9 px tall, so paint isn't enough |
| Cord: 3 sides, 4 pieces, one cap | 25 | Fewer pieces and its bends go |
| Cord: 2 copper strands, drawn to a point | 6 | No bare copper |

The front guard, the blades and the back guard are each their own mesh. The hub stays on the housing, and is round enough for the blades to turn about it.

## 2. What moved into the texture

- Every wire: 16 front spokes (one snapped), 2 inner rings, both rims, 8 struts, 8 back spokes. Each has a dark line on one side, so it looks round. The dent is still in the mesh and bends the painted wires with it.
- The blades' outline and the logo's round edge, both cut out. The blades' hollow is only in the shading.
- The logo disc's thickness: a darker disc on the shell behind it, and grey ends on the upright sheets.
- The third key's stub, with a dark line round it, and soft shadows round the other two.
- The texture is cut from the detailed model's own painting code, so colour and wear match.

**Faults fixed:** the tilt knobs floated 6 mm clear of the yoke and now touch it. The base had no underside and now has one.

## 3. The under version

It drops one ring of the base (24 triangles), leaving one ring for the whole rounded rim. The rim turns from a soft pebble into a slab with a hard edge, seen best from behind and low down.

Also tried: 10 sides on the base with 8 on the housing. It saves only 20, and the base looks clearly angular from above.

The blades went from 4 triangles each to 2 with nothing showing, so that became the baseline.

## 4. The rules

- **Missing: cages.** Wires cut out on a shell look right face on, but vanish where the shell turns edge-on, which is the cage's outline from the side. A few flat sheets standing inside, with the same wires printed along their edges, bring them back for 28 triangles here. "At a corner, print it on both panels" is the same idea.
- **"Where the object already has a see-through material" is too narrow.** This fan had none, and adding one took the guard from about 760 triangles to 176.
- **Cut-outs have costs the triangle count hides.** The guard fills far more of the screen with empty pixels, and the tool's wire view looks solid. They should be weighed on the whole scene.
- **Missing: a cut-out's outer edge.** The wire that makes the outline should be solid mesh, not a cut-out. Inside the outline, cut-outs hold up.
- **Missing: how to paint cut-outs.** Keep a little alpha (0.16 here) in the empty parts, or edges go dark. Keep solid pictures about 20 px away from see-through ones, or stray lines appear. Paint wires slightly wider than they are.
- **Missing: shine.** A sheet of painted wires catches the sun all at once and flashes white. It needs a duller material than real round wires.
- **Smooth edges don't survive export.** `alphaToCoverage` isn't stored in a GLB file, so the exported wires are a little bolder and rougher unless the game turns it on. I loaded the exported file back in and it holds up at 2 m and 6 m.

**Known weak spot:** at the far left of the hero view the two inner rings are fainter than the detailed ones. They are still cut-outs.

## 5. Making the rims hold

The first build had 446 triangles. Its two outer rims were only cut-outs along the shell's edges, so they went thin and broke up at the far left of the hero view, at the upper right from behind, and face on without the front guard.

| Way | Extra triangles | What it does |
|---|---|---|
| Fill the texture outside the rims | 0 | Fewer breaks, but the rims are still thin. Kept, as it's free |
| Front rim gets a flat band, back shell runs 2 mm past its rim | 32 | Nearly there. The right edge of the hero view is still thinner, and the back rim is too heavy seen from above and behind |
| **A flat band round both rims** | **64** | Solid from every side. **Used** |
| Real 3-sided wire for both rims | 192 | Solid, but no steadier than the bands, and a little heavy |

Each band is 5 mm wide and lies flat across the shell's edge. The shell's side shows the rim from the side, and the band shows it from the front and back. The bands are solid colour, with no cut-out to break up. They belong to the back guard, so both rims stay when the front guard comes off, and the front one follows the dent.

Dark lines along both edges of a band split it into two thin lines at 2 m. One soft dark edge, on the inside, works.

Checked from the hero view, behind, the side and face on, each with and without the front guard.
