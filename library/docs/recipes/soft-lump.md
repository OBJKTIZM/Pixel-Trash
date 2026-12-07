# Soft lump

Proposed, 2026-12-04. Part 5 of the [map](../map.md). Words are defined in [words.md](../../../docs/words.md).

This page follows the headings of the [spun profile](spun-profile.md). Like every recipe for now, it is words: it is written down here and never built in the library, and the code that builds throwaway models from it stays in the Field Guide's probes.

## What it makes

A bag or sack of thin film or woven cloth, filled with something loose, gathered into a neck and resting on the ground. It has no hard frame, so gravity gives it its shape: it sags, spreads where it touches the ground, and shows what's inside only as bulges. Sacks of trash, sand, flour or cement all come out this way.

It carries two objects so far: the [filled trash bag](../specs/filled-trash-bag.md) and the [sandbag](../specs/sandbag.md). They differ mostly in whether the bag stands or lies. Others it could carry are named in map part 5.

## What it reads from a spec

The recipe reads only the spec's facts block, the [shared lists](../shared-lists.md) and part 3 of the map. The block's fields are explained in the [template](../specs/template.md).

| From the spec | What the recipe does with it |
|---|---|
| `recipe` | Standing or lying (step 2) |
| `sizes` | The flat sizes are the bag as sold, and not the outline. The filled sizes and the neck are shares of them, for the spec's first lump. The filled sizes leave the neck out (agreed 2026-12-04) |
| `variants` and `each variant` | Which sizes and material change, and the states to build, like tied and open, or filled and empty |
| `picks`: `lump` | How the bag has settled, each named by the moves in step 3 (agreed 2026-12-04). The first one is the one the filled sizes measure |
| `picks`: `closure` | How the neck is closed (step 4) |
| `switches` | Extras, like a corner pressing out or a heap of spilled sand |
| Parts and details | The knot, a tie cord or a seam, set where their phrase says (step 5) |
| `material` | Film or weave: what the normal map holds, and how it tears |
| `damage`, `tints`, `labels` | What gets torn or crushed afterward, and what the texture holds |
| `exceptions` | A spec's own hero angle or triangle budget |

## Steps

1. **Sizes.** Take the variant's flat sizes and work out the filled sizes and the neck from their shares. The outline's longest side gives the size class, and the class gives the number of sides, the triangle budget and the texture size. The flat sizes are marked `outline: false`, so they don't decide the class. The flat length is a share of the flat width, at least about 1 for a standing bag and about 1.7 for a lying one, so the film or cloth never runs short at a range corner. The cloth needn't be taut: slack goes into creases. *Proposed 2026-12-05, from the spec revisions.*
2. **Standing or lying.** One of two, named in the spec's `recipe` line. The bag is built resting on the ground, already sagged, so turning a standing bag on its side does not make a lying one.
   - **Standing, neck up** (trash bag): a rounded lump, wider at the bottom than the top, its widest point about a quarter of the way up. Its widest side faces the front. The neck rises from the middle of the top.
   - **Lying, neck at one end** (sandbag): a squashed pillow, its long side to the front, top and bottom flatter than the sides, its edges rounded by about half its height. The neck comes out of the end on the right (+X), so the hero angle shows it.

   Ball or pillow is not a choice of its own: the filled sizes give it. Where it meets the ground, either one is pressed flat over about two thirds of its footprint, so it sits instead of rocking: two thirds across each way, measured on the width and the depth, not by area (proposed 2026-12-06, from the re-probe of the trash bag and sandbag). Round its girth it takes its class's sides on round parts; from bottom to top, about half as many rings. The body is the object's main round part, and its rounded edges are its girth, so the [triangle steps](../shared-lists.md#triangle-steps) take its sides under rule 6, main round parts, not rule 5, rounded edges (agreed 2026-12-06, from the re-probe of the six older specs). The spec's `recipe` line names one as `rests: standing` or `rests: lying`, in the words of the [shared lists](../shared-lists.md#recipes) (agreed 2026-12-04, format 5).
3. **Lump.** The spec's first lump is built at its filled sizes. Every other lump is a change from it, made with one or two of these moves, which the spec's lump pick names; the spec writes no sizes for them (agreed 2026-12-04). The numbers are guesses, and a spec overrides one only when it must:
   - **Slump** (half full): height about 0.6 of the first lump's, the two other sizes about 1.15. Standing, the top half folds over and sags to one side. Lying, the contents pool at the closed end and the rest lies flat.
   - **Overstuff:** height about 1.15, the two other sizes about 0.95, the neck about half as long. The surface is pulled tight, with few folds.
   - **Tamp:** top and bottom pressed flat and the ends squared. From a rounded lump, height about 0.8, the two other sizes about 1.1.
   - **Loosen:** the opposite of tamp, height about 1.25, the longer of the two other sizes about 0.85 and the shorter about 0.9, the contents settled toward the closed end and the top rounded. Like tamp, it keeps about the same volume, as a move on poured contents should (proposed 2026-12-06, from the re-probe of the trash bag and sandbag).
   - **Press out:** the same sizes, with three to six bulges and flat spots where hard things push on the bag. A corner pressing out is one sharp point stretching the surface.

   A lump that changes only the surface, like a sandbag set hard with cement, keeps its shape and differs in the texture. Fill level is not a number of its own: the filled sizes are the usual fill, and slump and overstuff are the emptier and fuller ones.
4. **Neck.** The neck starts where the body has narrowed to about a quarter of its width, and its length runs from there to the tip, knot, flaps and bow included (agreed 2026-12-05, from the probe reports). The body's top gathers in from about a third of its width, where the folds start, to that quarter, where the neck starts; this gather is part of the body and inside the filled sizes (proposed 2026-12-06, from the re-probe of the trash bag and sandbag). From there the neck is a short cone down to a pinch about 0.08 of the flat width across. Then close it as the `closure` pick says:
   - **Tied:** a band round the pinch (a drawstring bow, a twist tie or a cord), with a short frill of loose ends above it, about a third of the neck long.
   - **Knotted:** the bag's own ends tied over in a knot, two short ears sticking up.
   - **Folded under:** no tie; the neck lies flat under the bag and adds nothing to its length.
   - **Open** (a state, not a closure): the neck loose and folded down round the mouth. The mouth is a shallow, wide dip with a dark inside printed on it, not a cut hole: shallow enough, and opened toward the camera, that its dark floor shows from the hero angle at the judging distance, where a deep mouth hides (agreed 2026-12-05, from the probe reports). The folded-down rim has to read on its own, since on black film the printed floor is hardly darker than the film. *Proposed 2026-12-05, from the spec revisions.* The `neck` size still measures the film above the neck's start: folded down, about a quarter of it stands above the start, and the rest hangs outside as the rim. The mouth is part of the body's girth, so it takes the body's sides, not the neck's 6 (proposed 2026-12-06, from the re-probe of the trash bag and sandbag).

   Standing, the neck stands up or flops to one side. Lying, a tied neck lies on the ground beyond the end: it bends down from the body's end, so the pinch rests on the ground and the frill lies flat beyond it. Nothing stands out level in the air, which reads as a bottle lying down; the neck's length is measured along the ground (proposed 2026-12-06, from the re-probe of the trash bag and sandbag). A gathered neck takes 6 sides, like thin tubes.
5. **Details.** Seams, the tie cord and the knot go where their phrases put them. Everything finer goes in the normal map: folds running out from the neck, creases pulled between bulges, wrinkles just above the ground, and the weave on woven plastic or hessian. Contents are never modeled inside.
6. **Texture layout.** Unwrap the bag as it was made: front and back halves side by side, each with the flat bag's proportions and its neck end up, so print lands where it would on the real sack. They take most of the sheet; the bottom, the knot and the ties share the rest. Every damage and state keeps this layout, the empty bag included.
7. **States and damage.** Only after the whole model is built, keeping every piece on its spot of the sheet:
   - **Empty:** built from the flat sizes, not the lump: the flat bag crumpled into a low sheet, with any tie hanging loose. It is clearly crumpled, not flat: folds standing up to about a tenth of the flat width, in three or four big ridges, since a timid 4 cm reads as a flat sheet (agreed 2026-12-05, from the probe reports). The tallest ridge is never under about 6 cm, so a narrow sack, like a sandbag, still reads crumpled (proposed 2026-12-06, from the re-probe of the trash bag and sandbag).
   - **Torn:** a split where the load pulls, at the side or bottom standing, or along a seam or the weave lying. The gap shows its ragged edges on the spot kept for broken edges, with a dark inside behind. Contents that pour, like sand, spill as a low heap built as its own piece, when the spec's switch says so; contents that are library objects are the pile builder's.
   - **Flattened, shot, melted:** pressed down and spread, small holes printed with a dark ring, or the surface sagged and fused with beaded holes. How far each goes is in the [shared lists](../shared-lists.md#damage-shapes).

## Measurements

| Measurement | Where it comes from |
|---|---|
| Flat width and length | The spec's anchors and ranges: the empty bag laid flat, as sold |
| Filled sizes and neck length | The spec, as shares of the flat sizes, for its first lump |
| Neck length | The spec, outside the filled sizes (agreed 2026-12-04) |
| Widest point, ground patch, edge rounding | This recipe, step 2 (proposed) |
| How each other lump changes the sizes | This recipe, step 3 (proposed guesses) |
| The neck's cone, pinch and frill | This recipe, step 4 (proposed) |
| Height of the empty bag | This recipe, step 7 (proposed) |
| Sides, triangles and texture | The size class in the shared lists; a spec's exception overrides them |
| Front, pivot, hero angle, camera | The shared lists and map part 3; which side faces the front, step 2 |
| The flat-bag texture layout | This recipe (proposed) |

## Style rules

The rules in [map part 3](../map.md#3-specs) and the [shared lists](../shared-lists.md) hold here and aren't repeated. The ones a soft lump meets every time: outline in the mesh, folds and weave in the normal map, print in the texture; openings printed, not cut; contents shown only as bulges, with poured contents part of the object and object contents the pile builder's; print on a lying sack faces up, and reads upright from the hero angle; and a gap round every piece of the texture layout, with a spot kept for broken edges.

## What it leaves open

- **Probed, not measured.** The trash bag and sandbag probes built from this page on 2026-12-06 and it read, but its numbers are still guesses, none checked against a real bag.
- **The empty state's outline,** a known limit in the template.
- **A see-through bag,** like the filled clear bag in the catalog, whose contents would show.
- **A sack with a square bottom,** like a paper leaf bag, which may be a soft lump or a folded sheet.
- **How a generator picks a version** inside the ranges, and **how a prompt is put together** from a spec and this page.
- Looks, open where they live.
