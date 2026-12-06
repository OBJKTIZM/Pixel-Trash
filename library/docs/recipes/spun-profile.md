# Spun profile

Proposed, 2026-12-04. Part 5 of the [map](../map.md). Words are defined in [words.md](../../../docs/words.md).

This is the first recipe page, so its headings are the shape every recipe page follows: what it makes, what it reads from a spec, the steps, measurements, style rules, and what it leaves open. For now a recipe stays words: it is written down here and never built in the library, and the code that builds throwaway models from it stays in the Field Guide's probes.

## What it makes

A round object made by drawing one side of it, from the bottom up, as a line of points, then turning that line round an upright axis, the way a potter or a lathe would. Cans, bottles, caps, jars and cups all come out this way.

It carries four objects so far: the [drink can](../specs/drink-can.md), the [beer bottle](../specs/beer-bottle.md), the [bottle cap](../specs/bottle-cap.md) and the [paint can](../specs/paint-can.md). They differ mostly in what sits on top.

## What it reads from a spec

The recipe reads only the spec's facts block, the [shared lists](../shared-lists.md) and part 3 of the map. The block's fields are explained in the [template](../specs/template.md).

| From the spec | What the recipe does with it |
|---|---|
| `recipe` | Which top to build (step 4) |
| `rings` and the Shape prose | How many points the profile line has, and which edge each one is |
| `sizes` | Where each point sits: anchors, a variant's own sizes, then shares. A generated version picks inside the ranges |
| `variants` and `each variant` | Which sizes, parts and picks change, and the states to build, like sealed and opened |
| `picks` and `switches` | Choices of design, like the bottle's shoulder or the can's lid design, and things present or missing, like a neck label |
| Parts and details | Small pieces built apart and set where their phrase says (step 5) |
| `material` | Glass adds an inside; a finish says how the surface ages |
| `damage`, `tints`, `labels` | What gets bent or broken afterward, and what the texture holds |
| `exceptions` | A spec's own hero angle or triangle budget |

## Steps

1. **Sizes.** Take the variant's sizes, work out the shares, and check that the parts fit, as the template asks of ranges. The outline's longest side gives the size class, and the class gives the number of sides, the triangle budget and the texture size. On a can almost every size is a share of the body's diameter. A range's low end has to clear the parts below it at the shortest size, like wax that must reach past the lip on the shortest bottle. A seam or rim of fixed width fits only where the share it sits on is capped: at most the smallest body less two seams, over the smallest body. *Proposed 2026-12-05, from the spec revisions.*
2. **Profile.** Lay the rings from the bottom edge to the top, each at its height and radius, as the spec's Shape prose names them. Where a ring marks a curve, like a shoulder or a foot, and the spec doesn't place it, it sits halfway up the curve and three quarters of the way out from the narrow end to the wide end, so the curve bulges out a little (a proposed default, from the probes' guesses). A spec overrides it only when it must, as the bottle's long and sloped shoulder does: nearly a straight cone. Dragged on the model, a curve's middle ring moves from halfway (a straight cone) to about 0.8 of the way out, and stays between its two neighbors' heights. *Proposed 2026-12-05, for outline editing (map part 6).* All the way out, one middle ring makes a corner, not a round, and a drag never adds rings (agreed 2026-12-06, from the probes' outline points). The bottom comes from the sizes: a domed foot, a flat seamed bottom, a rounded foot, or nothing at all on an open shell.
3. **Spin.** Turn the profile round the axis with one number of sides from bottom to top, so every ring joins. Where an inside is seen, spin it too, one wall in: glass, a shell open at the bottom, an opened can with a wide mouth. The inside is simpler than the outside: it follows only the rings where the outline turns, like the shoulder and the neck, so a straight body inside is one band, and its floor is flat. *Proposed 2026-12-05, from the owner's note that the bottle's inner walls looked over-modeled.*
4. **Top.** One of four, named in the spec's `recipe` line:
   - **Lid below a rim** (drink can): a flat lid sunk below a rolled rim, with its opening printed and a tab or ring on it.
   - **Crown finish** (beer bottle): a thick lip ring round an open mouth. Sealed, it carries the [bottle cap](../specs/bottle-cap.md), built from that spec and crimped on.
   - **Plug lid in a ring** (paint can): a lid nearly flush inside the top seam, its own loose part, off when opened.
   - **Closed top on an open shell** (bottle cap): the top is the shell's flat face, and the bottom stays open.

   The spec's `recipe` line names one as `top`, in the words of the [shared lists](../shared-lists.md#recipes) (agreed 2026-12-04, format 5).

   **Lid designs.** Lids differ between makers, so the design is a choice made here; the drink can's `lid design` pick names which. Each sets the opening's shape and the beads pressed into the lid, inside the spec's opening sizes, and changes no size. Their shapes are unchecked:
   - **Small oval opening:** a small rounded oval between the rivet and the rim, on the early stay tab.
   - **Teardrop opening:** narrow at the rivet end, widening toward the rim.
   - **Wide pear-shaped mouth:** a large opening, narrow by the rivet and broad along the rim, for drinking straight from the can.
5. **Details.** Build each part and detail as its own small piece, where its phrase puts it: a tab, a pull ring, labels on glass, a bail through two ears. Flutes, seams' grooves and beads go in the normal map, not the mesh. A thin wire, like the bail, is bent along a path rather than spun: the one step this recipe borrows, from the tube frame.
6. **Texture layout.** Unwrap the straight body into a strip whose middle faces the front, and give it the top half of the sheet, where the label goes. Everything else, rings, top, bottom and small parts, shares the bottom half. Where the label faces up, like a bottle cap's, the top takes the top half instead and the body shares the rest (agreed 2026-12-05, from the probe reports). Every damage keeps this layout.
7. **Damage.** Only after the whole model is built: move its points, adding rings where a bend needs them, and keep every piece on its spot of the sheet. A damage that breaks a piece off, like a snapped neck, shows its broken faces on the spot kept for broken edges. How far each damage goes is in the spec's Goes together.

## Measurements

| Measurement | Where it comes from |
|---|---|
| Widest diameter and height | The spec's anchors and ranges. Its name differs: body diameter, diameter or inside diameter |
| Heights along the profile, like body height or foot rise | The spec, often as shares of the height or diameter |
| Diameters at other rings, like the neck top or the opening | The spec, often as shares of the widest diameter |
| The top's own sizes, like the rim, finish or lid | The spec |
| Wall thickness | The spec for glass; a sheet under 1 mm is "one sheet in", said in a part's phrase |
| Sides, triangles and texture | The size class in the shared lists; a spec's exception overrides them |
| Where a diameter is measured, front, hero angle, camera | The shared lists and map part 3 |
| The label strip on the top half of the sheet | This recipe (proposed, from the drink can's reference and both probes) |

## Style rules

The rules in [map part 3](../map.md#3-specs) and the [shared lists](../shared-lists.md) hold here and aren't repeated. The ones a spun profile meets every time: where a round object's front is and where a label facing up points; outline in the mesh, bumps in the normal map, print in the texture; small openings printed, not cut; one side count per profile and diameters at the polygon's corners; glass with its inside, labels on glass as their own faces; and a gap round every piece of the texture layout, with a spot kept for broken edges.

## What it leaves open

- **Untested.** Probes have built the lid and the crown finish. The plug lid, the open shell, the curve default and the three lid designs are only written.
- **The lid designs' shapes,** until a source or a photo checks them.
- **How a generator picks a version** inside the ranges.
- **How a prompt is put together** from a spec and this page.
- Liquid in a bottle and looks, open where they live. How far each damage goes is in the shared lists.
