# Folded sheet

Proposed, 2026-12-04. Part 5 of the [map](../map.md). Words are defined in [words.md](../../../docs/words.md).

This page follows the headings of the [spun profile](spun-profile.md). Like every recipe for now, it is words: the code that builds throwaway models from it stays in the Field Guide's probes. Three probes have built the cardboard box (`field-guide/probes/cardboard-box/`), and the guesses that built and read well are kept here as defaults, unchecked. On this page the **flat sheet** is the board or paper the object folds from, and the **texture** is the picture wrapped on it.

## What it makes

A box, carton, sleeve or bag folded from one flat sheet of board or paper: cut to shape, creased along straight fold lines, then folded up and glued, tucked or taped. Its outline is flat panels meeting at folds, and most of its look is where the folds, slots and cut edges fall. Because it was flat once, it can lie flat again, and that flat sheet is also its texture layout.

It carries one object so far, the [cardboard box](../specs/cardboard-box.md). Map part 5 names no other for it yet. From the object list it could carry other cardboard styles, like a box with a lift-off lid (board game box, file box, gift box) or a produce tray; the pizza box; paperboard cartons like the cereal box, tissue box, soap box and cigarette pack; the milk carton and juice box; the paper shopping bag and paper lunch bag; and the takeout carton, borrowing its wire handle from the [tube frame](tube-frame.md). Step 3 gives each its style. They differ mostly in how the ends close.

## What it reads from a spec

The recipe reads only the spec's facts block, the [shared lists](../shared-lists.md) and part 3 of the map. The block's fields are explained in the [template](../specs/template.md).

| From the spec | What the recipe does with it |
|---|---|
| `recipe` | Which style: how the ends close and how many layers of flaps (step 3) |
| `sizes` | Length, width and height, and the board's thickness; then the sizes of details, like the tape or a handle hole. A generated version picks inside the ranges |
| `variants` and `each variant` | Which sizes and details change, and the states to build, like shut, open or broken down flat |
| `picks` and `switches` | Things present or missing, like tape or handle holes |
| Parts and details | The glued strip, cut edges, holes and windows, set where their phrase says (step 5) |
| `material` | Cardboard or paper: whether the sheet is drawn with edges or as one thin sheet (step 1) |
| `damage`, `tints`, `labels` | What gets creased or torn afterward, and what the texture holds |
| `exceptions` | A spec's own hero angle or triangle budget |

A folded sheet needs no `layout` line: the style places every panel.

## Steps

1. **Sizes.** Take the variant's sizes. Length, width and height are inside sizes, as the box trade measures, unless the spec's sizes line says outside. The outside is one board more on every wall, and each shut end adds one board for each layer of flaps: a regular slotted box, two layers at each end, is four boards taller shut. The outside's longest side gives the size class, and the class gives the triangle budget and the texture size. Board 1 mm thick or more, like corrugated board, is drawn as a slab its own thickness, so its cut edges show and the outside comes out right. Thinner board and paper is one thin sheet: two faces back to back, no edge faces. The shared lists' thin-part rule is for thin parts like rods and wire, not for a sheet whose thickness the spec gives.
2. **Flat sheet.** Lay the object out flat before folding it. For a tube style: four wall panels in a row with a glued strip on the end of the last, and flaps above and below each panel. A fold line runs where each flap meets its panel and where panels meet; a slot one board wide runs between neighboring flaps, at every panel boundary. On a regular slotted box the whole slot is cut from the short flaps, so each is the inside width across and fits between the long walls' extra board, and the long flaps keep their wall's full length. *Proposed 2026-12-06, from the cardboard box's third probe.* Every other style lays out its own pieces the same way: panels, flaps and strips joined at fold lines, with slots or cuts between. Each piece keeps its size in every state, so the flat state is never a sum the spec has to write.
3. **Style.** One of these, named in the spec's `recipe` line as `style` (the words agreed 2026-12-05, in the [shared lists](../shared-lists.md#recipes)). Each word's trade code is written here, not in the spec; the spec's reference file may cite it. Codes other than FEFCO 0201 are unchecked.
   - **Regular slotted** (FEFCO 0201; the cardboard box): a tube with four flaps at each end, every flap half the outside width long from its fold, so the long flaps meet in a seam. Shut, the short flaps fold in first and the long flaps lie over them. The long walls reach one board past the short ones at each shut end, top and bottom, so the long flaps lie flat on the short flaps with no slit under them, which the second probe found. The bottom closes as the top does, so the extra board is at both ends, and the outside stays four boards taller than the inside. *Proposed 2026-12-06, from the cardboard box's third probe.*
   - **Half slotted** (FEFCO 0200): the same with no top flaps. The top is open, or takes a separate lid.
   - **Telescope** (FEFCO 03xx; board game box, file box, gift box): two trays, the lid one board wider all round, sliding down over the base, part way or to the floor.
   - **Tray** (produce tray, paperboard food tray): a floor with low walls folded up, corner flaps glued inside, open on top. A tray may slide into a sleeve, a tube open at both ends, as a matchbox does.
   - **Mailer** (like FEFCO 0427; the pizza box): one sheet folded into a tray whose back wall goes on into a hinged lid, with a front flap that tucks in. The walls are two layers, rolled over their top edge.
   - **Tuck end** (cereal box, tissue box, soap box, cigarette pack): a paperboard tube whose ends close with one flap over two small dust flaps, tucked in or glued flat. Tucked and glued look the same from a meter away, so they aren't a choice.
   - **Gable top** (milk carton): a square tube whose top folds into a peaked roof sealed by a fin. Opened, one side of the roof is pushed out into a spout. The bottom is folded flat.
   - **Brick** (juice box): a sealed tube with a fin across the top and the bottom, the ends' corners folded into flat triangular ears pressed against the sides.
   - **Square bottom bag** (paper shopping bag, paper lunch bag): a tube with a gusset folded in down each side, its bottom folded into a flat rectangle, its top open or folded over. Twisted paper handles are swept as thin tubes, borrowed from the tube frame. A paper bag that holds its folds is a folded sheet; one filled until it bulges, like a full leaf bag, is a [soft lump](soft-lump.md).

   Only regular slotted has been built.
4. **Fold.** Fold the flat sheet into the object, each piece turning on its fold line. Nothing stretches: a state only turns pieces. When length equals width, the walls across the length are the short ones. Shut, every flap lies flat. Open, the flaps turn out to the angle in the state's name, measured from shut; when the name gives none, 110 degrees, leaning past upright as a used box's do. Broken down flat, the glued tube is pressed flat at its front left and back right corners: two boards thick, the front and right walls facing up, the back and left underneath, the flaps lying out flat. Wherever the inside shows, in an open or flat state, the inside walls, the floor and the board's top edge are modeled.
5. **Details.** Each where its phrase puts it, printed unless the spec says otherwise:
   - **Fold lines** are a shallow groove in the normal map. A fold's edge is plain.
   - **Cut edges** of corrugated board carry a printed wavy line, the board's flutes seen end on, about one wave for every two boards of thickness, the same size on every edge (step 6). Folds aren't cut edges.
   - **The glued strip,** where the spec doesn't place it, joins the tube at the back right corner, a band 35 mm wide printed outside and inside.
   - **Tape** is printed, never modeled. It runs along a shut end's seam and 50 mm down each wall it reaches, the same at top and bottom. Only a shut end carries it, so an open top or a flat sheet has none, and an open box keeps the tape on its shut bottom. *Proposed 2026-12-06, from the cardboard box's third probe.*
   - **Holes,** like handle holes and windows, are printed dark on both faces of their wall unless the spec says cut, with fully round ends. A hole is left out where its wall is too small for it: when its drop plus its height is more than the wall's height, or its length plus twice its height is more than the wall's width. The fit uses the wall's inside sizes, the smaller face, so a hole that fits shows whole on both faces. *Proposed 2026-12-06, from the cardboard box's third probe.*
   - **A label** with no size in the spec is a frame about 0.4 of its wall's length wide and half as tall, centered and upright.
6. **Texture layout.** The flat sheet is the layout: the pieces as they lie flat, outside faces on the top half of the texture, the inside faces in the same order under them, then one strip for the cut edges, and spots for the floor seen from inside and for broken edges. Every state shares it, so one look fits shut, open and flat, and every damage keeps it. The cut edges' strip is as long as the longest cut edge at the texture's scale, with the wave printed along it; every cut edge maps from the strip's start for its own length, so the wave is the same size on a long flap's end and a short slot. *Proposed 2026-12-06, from the cardboard box's third probe.*
7. **Damage.** Only after the whole model is built, keeping every piece on its spot of the texture. Board creases rather than dents: a bend is a straight crease across a panel, so damage adds cuts along crease lines and turns the pieces between them. Only a face that bows is split into a grid. Until the shared lists say how far each damage goes, these are the defaults:
   - **Sagged:** the top bows in by 0.08 of the width and the walls belly out by 0.04. Each big face is split 6 by 6 to bend, each edge 6 by 1.
   - **Crushed from the side:** one wall pushed in along a crease down its middle, the walls beside it leaning in.
   - **Crushed end-on:** the top pressed down, the walls folding out in a band of creases near the top.
   - **Flattened:** pressed flat under weight, with creases at random, unlike the neat broken down flat state.
   - **Torn:** a flap or a corner ripped away along a ragged line, the torn edge shown on the spot kept for broken edges, in layers on corrugated board.

## Measurements

| Measurement | Where it comes from |
|---|---|
| Length, width and height | The spec's anchors and ranges, inside unless its sizes line says outside |
| Board thickness | The spec |
| Outside sizes | One board more on every wall; shut, one board more for each layer of flaps at each end |
| Long walls on a regular slotted box | One board past the short walls at each shut end, top and bottom |
| Flap length on a regular slotted box | Half the outside width, from the fold |
| Slot between flaps | One board wide; on a regular slotted box, cut from the short flaps, which are the inside width across |
| Glued strip | 35 mm wide, at the back right corner |
| Flaps open, when the state gives no angle | 110 degrees from shut |
| Tape's run down a wall | 50 mm |
| Wave on a cut edge | About one wave for every two boards of thickness, the same size on every edge |
| Label frame, when the spec gives none | 0.4 of its wall's length wide, half as tall |
| Whether a hole fits its wall | Step 5, against the wall's inside sizes |
| Sag | Top in 0.08 of the width, walls out 0.04; faces split 6 by 6 |
| Sides, triangles and texture | The size class in the shared lists; a spec's exception overrides them |
| Front, pivot, hero angle, camera | The shared lists and map part 3 |

Every number this recipe gives is a proposed default and unchecked. The glued strip, the open angle, the tape's run, the texture layout and the sag were the second box probe's guesses, which built and read at 2 m. The third probe built the long walls' extra board at the top, the hole fit and the wave with no fault; the slot's place and the hole fit's inside sizes were its guesses, kept. The extra board at the bottom, the wave's one strip for every edge length, the label frame's shares and every damage but sag are new here, for a probe to test. A spec overrides one only when it must.

## Style rules

The rules in [map part 3](../map.md#3-specs) and the [shared lists](../shared-lists.md) hold here and aren't repeated. The ones a folded sheet meets every time: a long side faces the front, and a flat sheet's label faces up and reads upright from the hero angle; outline in the mesh, fold lines in the normal map, print, tape and small holes in the texture; a must-have reads at the judging distance, so corrugated edges are a close-up detail; insides only in states that show them; an opening state's angle in its name; and a gap round every piece of the texture layout, with a spot kept for broken edges. A whole box of flat panels comes in far under its class's lowest triangle count, which is only a guide.

## What it leaves open

- **Untested.** Three probes built the regular slotted box. Every other style, the thin sheet, the long walls' extra board at the bottom, the wave's shared strip and every damage but sag are only written.
- **Coated board,** like a milk or juice carton's: whether it ages as cardboard, or needs its own material in the shared lists.
- **The glued strip's place.** On a back corner, as the box spec has it, it hardly shows from the hero angle.
- **Printed art all over** versus a label, like the appliance box's, open in the box spec.
- **How a generator picks a version** inside the ranges, and **how a prompt is put together** from a spec and this page.
- Looks, open where they live. How far each damage goes is in the [shared lists](../shared-lists.md#damage-shapes); this page's numbers for its own damage are the defaults for a folded sheet.
