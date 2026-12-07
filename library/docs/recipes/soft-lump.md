# Soft lump

Part 5 of the [map](../map.md). Words are defined in [words.md](../../../docs/words.md). Agreed unless marked *(proposed)* or *(open)*. What every model shares, like triangle steps, piece names, texture layout and damage, is in the [builder notes](../builder-notes.md).

## What it makes

A bag or sack of thin film or woven cloth, filled with something loose, gathered into a neck and resting on the ground. It has no hard frame, so gravity gives it its shape: it sags, spreads where it touches the ground, and shows what's inside only as bulges. It carries the [filled trash bag](../specs/filled-trash-bag.md), the [sandbag](../specs/sandbag.md), the [plastic shopping bag](../specs/plastic-shopping-bag.md) and the [chip bag](../specs/chip-bag.md), which differ mostly in whether the bag stands or lies, and in its top. Sacks of flour or cement could follow.

## What the spec writes

- **Recipe line:** `rests: standing` or `rests: lying`, in the shared lists' [words](../shared-lists.md#recipes). A soft lump needs no `layout` lines, and has no points to drag on the model: its size sliders do the job.
- **Flat sizes** are the bag as sold, laid flat, and marked `outline: false`, unless a seal keeps that size in the filled bag. The flat length is a share of the flat width; for a bag with a neck, at least about 1 standing and about 1.7 lying, so the film or cloth never runs short at a range corner. A bag sealed at both ends needs only about 1.3. The cloth needn't be taut: slack spreads evenly into the creases. For a bag with handles, the filled height plus half the filled depth fits inside the flat length less the handles. A puffed bag fits round its middle, its girth of twice the flat width covering the lens of its filled width and height, and along its length, the film between its seals covering the arc over its body. *(proposed)*
- **Gusset.** A bag with its sides folded in has a third flat size, `gusset`, a share of the flat width; its filled depth is a share of the gusset. *(proposed)*
- **Filled sizes and the neck** are shares of the flat sizes, for the spec's first lump. The filled sizes leave the neck out. A bag with handles has no neck: it writes `handle length` and `handle width` instead, and a knotted state's `neck` as a share of the handle length. *(proposed)* Ball or pillow is not a choice of its own: the filled sizes give it.
- **Neck length** runs from where the body has narrowed to about a quarter of its width to the tip, knot, flaps and bow included.
- **Lumps.** An irregular object describes its few hand-made shapes as a pick, `lump`, one short phrase each, explained in the prose under Shape. Each names one or two of the moves in step 3; the spec writes no sizes for them. The first lump is the one the filled sizes measure. When each state has only one shape, the prose names them and there is no `lump` pick. *(proposed)*
- **Fill level** is not a number of its own: the filled sizes are the usual fill, and slump and overstuff are the emptier and fuller ones. A lump that changes only the surface, like a sandbag set hard with cement, keeps its shape and differs in the texture. *(proposed)*
- **Closure:** a `closure` pick names how the neck is closed (step 3). *(proposed)* A bag with only one way to close has no pick: the state that closes it names it, like the shopping bag's knotted state. *(proposed)*
- **Contents.** Contents that pour, like sand, spill as a low heap built as its own piece when a switch says so; contents that are library objects are the pile builder's. *(proposed)*

## Build steps

1. **Standing or lying.** The bag is built resting on the ground, already sagged, so turning a standing bag on its side does not make a lying one.
   - **Standing, neck up** (trash bag): a rounded lump, wider at the bottom than the top, its widest point about a quarter of the way up. Its widest side faces the front. The neck rises from the middle of the top.
   - **Lying, neck at one end** (sandbag): a squashed pillow, its long side to the front, top and bottom flatter than the sides, its edges rounded by about half its height. The neck comes out of the end on the right (+X), so the hero angle shows it.

   Where it meets the ground, either one is pressed flat over about two thirds of its footprint, measured across the width and the depth, not by area, so it sits instead of rocking.

   - **Puffed** (chip bag): a pouch sealed with gas inside is shaped by the gas, not gravity: taut, nearly the same top and bottom, pressed flat over only about a third of its footprint. Its seals keep the flat width while its middle draws in. Its filled length is about 0.9 of the flat length. Along it, the top stays near full height over the middle and falls over the last fifth before each seal, in about 9 rings, the two seal lines among them. *(proposed)*

   Round its girth it takes its class's sides on round parts; from bottom to top, about half as many rings.

   The body is the object's main round part, so in [triangle steps](../builder-notes.md#triangle-steps) its sides drop under step 6, main round parts, not step 5, rounded edges.
2. **Lump.** Build the first lump at its filled sizes. Every other lump is a change from it, made with the moves its pick names:
   - **Slump** (half full): height and the two other sizes as in Defaults. Standing, the top half folds over and sags to one side. Lying, the contents pool at the closed end and the rest lies flat. Where the slump's shares run the film short, as on a puffed pouch, the spec writes the state's own sizes. *(proposed)*
   - **Overstuff:** the surface pulled tight, with few folds.
   - **Tamp:** top and bottom pressed flat and the ends squared.
   - **Loosen:** the opposite of tamp, the contents settled toward the closed end and the top rounded. Like tamp, it keeps about the same volume.
   - **Press out:** the same sizes, with three to six bulges and flat spots where hard things push on the bag. A corner pressing out is one sharp point stretching the surface.
3. **Neck.** The neck starts where the body has narrowed to about a quarter of its width. The body's top gathers in from about a third of its width, where the folds start, to that quarter; this gather is part of the body and inside the filled sizes. From there the neck is a short cone down to a pinch. A gathered neck takes 6 sides, like thin tubes. Then close it as the `closure` pick says:
   - **Tied:** a band round the pinch (a drawstring bow, a twist tie or a cord), with a short frill of loose ends above it.
   - **Knotted:** the bag's own ends tied over in a knot, two short ears sticking up.
   - **Folded under:** no tie; the neck lies flat under the bag and adds nothing to its length.
   - **Crimped** (a pouch sealed at both ends): no neck. Each end is pressed into a straight band as wide as the flat bag, a flat fin one strip of faces deep, its fine ridges in the normal map. Its `seal height` is a share of the flat length. Opened, it pulls apart into two stiff lips over the mouth. The seals are the bag's own film, not a closure: they count with the bag, and there is no `closure` pick. *(proposed)*
   - **Open** (a state, not a closure): the neck loose and folded down round the mouth. The mouth is a shallow, wide dip with a dark inside printed on it, not a cut hole: shallow enough, and opened toward the camera, that its dark floor shows from the hero angle at the judging distance.
     - The folded-down rim has to read on its own, since on black film the printed floor is hardly darker than the film.
     - The `neck` size still measures the film above the neck's start: folded down, about a quarter of it stands above the start, and the rest hangs outside as the rim.
     - The mouth is part of the body's girth, so it takes the body's sides, not the neck's 6.

   **Handles** in place of a neck (shopping bag): the top's middle is cut away into the mouth, and the film left at each side is a handle, a flat loop of film a few faces long, not a tube. A loop reads as a handle only where its hole shows, so it narrows toward its top and, at rest, tips out over its side. Open, the mouth is the open mouth above without the folded-down rim; knotted, the two handles are tied over it. *(proposed)*

   Standing, the neck stands up. It may instead flop to one side. *(proposed)*

   Lying, a tied neck lies on the ground beyond the end: it bends down from the body's end, so the pinch rests on the ground and the frill lies flat beyond it. Nothing stands out level in the air, which reads as a bottle lying down; the neck's length is measured along the ground.
4. **Details.** Folds running out from the neck, creases pulled between bulges, wrinkles just above the ground, and the weave on woven plastic or hessian go in the normal map. *(proposed)* Contents are never modeled inside; they show only as bulges.
5. **Texture layout.** Unwrap the bag as it was made: front and back halves side by side, each with the flat bag's proportions and its neck end up, so print lands where it would on the real sack. They take most of the sheet; the bottom, the knot and the ties share the rest. The empty bag keeps this layout too.
   - Print on a lying sack faces up. *(proposed)*
   - With a gusset, each half is half the film round, the flat width plus the gusset. *(proposed)*
6. **States and damage.**
   - **Empty:** built from the flat sizes, not the lump: the flat bag crumpled into a low sheet, with any tie hanging loose. It is clearly crumpled, not flat: folds standing up to about a tenth of the flat width, in three or four big ridges.
     - On a low sheet the tallest ridge is never under about 6 cm, so a narrow sack, like a sandbag, still reads crumpled.
     - That suits a heavy sack. Thin film crumples into a wad instead, on a smaller footprint, at its spec's own height. *(proposed)*
   - **Snagged:** built from the flat sizes, like the empty bag: caught by one point, like a handle's top, and hanging about its flat length below it, half puffed with air. It reads as caught only with a sign of the catch: a twist and bend at the hold, a lean, a trailing end. Its pivot and size class are as [map part 3](../map.md#3-specs) says for a hanging state. *(proposed)*
   - **Torn:** a split where the load pulls, at the side or bottom standing, or along a seam or the weave lying. The gap shows its ragged edges with a dark inside behind.
   - **Flattened, shot, melted:** pressed down and spread, small holes printed with a dark ring, or the surface sagged and fused with beaded holes.

## Defaults

Every number here is a guess, none checked against a real bag, and a spec overrides one only when it must. *(proposed)* Agreed rows say so. Each move's sizes are shares of the first lump's.

| Default | Value | Status |
|---|---|---|
| Ground patch | Two thirds across each way. Agreed | Built in a probe |
| Slump | Height about 0.6, the two other sizes about 1.15, never past the flat sizes | Built in a probe |
| Overstuff | Height about 1.15, the two other sizes about 0.95, the neck about half as long | Built in a probe |
| Tamp | From a rounded lump, height about 0.8, the two other sizes about 1.1 | Built in a probe |
| Loosen | Height about 1.25, the longer of the two other sizes about 0.85 and the shorter about 0.9 | Built in a probe |
| Press out | At a small bag's 12 sides the bulges barely show: it needs more sides, or deeper bulges | Only written |
| Pinch | About 0.08 of the flat width across | Built in a probe |
| Tied neck's frill | About a third of the neck long | Built in a probe |
| Empty bag's ridges | Up to about a tenth of the flat width; the tallest at least about 6 cm on a low sheet. The tenth is agreed | Built in a probe |

## Open

- **A bag whose contents must show,** like the filled clear bag in the catalog. Other thin film stays opaque, as the [builder notes](../builder-notes.md) say. *(open)*
- **A sack with a square bottom,** like a paper leaf bag, which may be a soft lump or a [folded sheet](folded-sheet.md). *(open)*
