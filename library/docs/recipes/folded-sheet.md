# Folded sheet

Part 5 of the [map](../map.md). Words are defined in [words.md](../../../docs/words.md). Agreed unless marked *(proposed)* or *(open)*. What every model shares, like triangle steps, piece names, texture layout and damage, is in the [builder notes](../builder-notes.md).

This whole recipe is *(proposed)* until a second object uses it, except for three things: its style words, its lack of drag points, and the build steps the cardboard box probes built for the regular slotted style. Those build steps carry no mark; build steps no probe has built are marked *(proposed)*.

On this page the **flat sheet** is the board or paper the object folds from, and the **texture** is the picture wrapped on it.

## What it makes

A box, carton, sleeve or bag folded from one flat sheet of board or paper: cut to shape, creased along straight fold lines, then folded up and glued, tucked or taped. Its outline is flat panels meeting at folds, and most of its look is where the folds, slots and cut edges fall. Because it was flat once, it can lie flat again, and that flat sheet is also its texture layout.

It carries the [cardboard box](../specs/cardboard-box.md), the [pizza box](../specs/pizza-box.md), a mailer, and the [milk carton](../specs/milk-carton.md), a gable top. Step 3 names the objects each other style could carry.

## What the spec writes

- **Recipe line:** `style`, one of the styles in step 3, in the shared lists' [words](../shared-lists.md#recipes). Each style's trade code, like FEFCO 0201, is written here, not in the spec; the spec's reference file may cite it.
- **No layout lines:** the style places every panel. A folded sheet has no points to drag on the model: its size sliders do the job.
- **Inside sizes.** Length, width and height are inside sizes, as the box trade measures, unless the spec's sizes line says outside, as a thin sheet's does.
- **Board thickness** is a size from 1 mm up. Board that thick, like corrugated board, is drawn as a slab its own thickness, so its cut edges show and the outside comes out right. Thinner board and paper is one thin sheet: two faces back to back, no edge faces, its thickness said in the Shape prose. It leaves off the glued strip, cut-edge strip and fold strip, which don't read and have nothing to hold. A fin or seam that is part of the outline stays modeled as a sheet, even under the thin-part size. *(proposed)*
- **No sums.** Each piece keeps its size in every state, so the flat state is never a sum the spec has to write.

## Build steps

1. **Outside.** The outside is one board more on every wall, and each shut end adds one board for each layer of flaps: a regular slotted box, two layers at each end, is four boards taller shut. A mailer's outside is two boards more at the front and sides, one at the back, and one each for the floor and lid. *(proposed)* The outside's longest side gives the size class. A folded sheet object usually comes in under its class's triangle range, and that's fine. *(proposed)*
2. **Flat sheet.** Lay the object out flat before folding it. For a tube style: four wall panels in a row with a glued strip on the end of the last, and flaps above and below each panel. A fold line runs where each flap meets its panel and where panels meet; a slot one board wide runs between neighboring flaps, at every panel boundary. On a regular slotted box the whole slot is cut from the short flaps, so each is the inside width across and fits between the long walls' extra board, and the long flaps keep their wall's full length. Every other style lays out its own pieces the same way: panels, flaps and strips joined at fold lines, with slots or cuts between. A mailer's sheet runs front to back: the front wall's two layers, the floor, the back wall, the lid and the tuck flap, with the side walls' two layers off each side of the floor and the side flaps off each side of the lid. *(proposed)*
3. **Style.** One of these. Codes other than FEFCO 0201 are unchecked, and regular slotted, the mailer and the gable top have been built.
   - **Regular slotted** (FEFCO 0201; the cardboard box): a tube with four flaps at each end, so the long flaps meet in a seam. Shut, the short flaps fold in first and the long flaps lie over them. At the top, the long walls reach one board past the short ones, so the long flaps lie flat on the short flaps with no slit under them. The bottom closes the same way, with the same extra board. *(proposed)*
   - **Half slotted** (FEFCO 0200): the same with no top flaps. The top is open, or takes a separate lid. *(proposed)*
   - **Telescope** (FEFCO 03xx; board game box, file box, gift box): two trays, the lid one board wider all round, sliding down over the base, part way or to the floor. *(proposed)*
   - **Tray** (produce tray, paperboard food tray): a floor with low walls folded up, corner flaps glued inside, open on top. A tray may slide into a sleeve, a tube open at both ends, as a matchbox does. *(proposed)*
   - **Mailer** (like FEFCO 0427; the pizza box): one sheet folded into a tray whose back wall goes on into a hinged lid, with a front flap that tucks in. The front and side walls are two layers, rolled over their top edge; the back is one, going on into the lid. Shut, the lid lies on the walls' tops, as wide as the box, and its tuck flap and side flaps fold down two boards in from its edges, over the walls' inside faces, so they drop inside the walls. The fold takes up those two boards, so on the flat sheet the flaps join the lid's edge and the lid stays full size. *(proposed)*
   - **Tuck end** (cereal box, tissue box, soap box, cigarette pack): a paperboard tube whose ends close with one flap over two small dust flaps. Tucked and glued look the same from a meter away, so they aren't a choice. *(proposed)*
   - **Gable top** (milk carton): a square tube of thin board whose top folds into a peaked roof sealed by a fin, its bottom folded flat. Its sizes are `width`, `height` from the base to the fin's top, `roof height` and `fin height`; the walls stand the height less the roof and the fin. *(proposed)*
     - **Roof:** a roof panel stands above each wall panel, the fin strip above them all. The front and back panels lean in to meet at the ridge, which runs side to side. Each side panel has two scores at 45 degrees from its eave corners to the ridge's end: the triangle under them stays upright as the gable end, and the part above folds in half, inward between the roof panels. The scores fix the roof height at half the width, so it takes no range.
     - **Fin:** the four layers pressed together, standing up from the ridge.
     - **Opened:** the right gable's folded-in part pulls out past the wall into a spout. Its two lower faces run from halfway up the gable's sloped edges to the tip, meeting in a crease from the gable's middle, a quarter of the roof height up, to the tip, and its mouth from the ridge's end to the tip, printed dark. The roof panels and the fin stay put. A screw cap carton opens at its cap instead, a closure on a spout ring. A spout ring or cap stands square to its sloped roof panel.
   - **Brick** (juice box): a sealed tube with a fin across the top and the bottom, the ends' corners folded into flat triangular ears pressed against the sides. *(proposed)*
   - **Square bottom bag** (paper shopping bag, paper lunch bag): a tube with a gusset folded in down each side, its bottom folded into a flat rectangle, its top open or folded over. Twisted paper handles are swept as thin tubes, borrowed from the [tube frame](tube-frame.md); so is the takeout carton's wire handle. A paper bag that holds its folds is a folded sheet; one filled until it bulges, like a full leaf bag, is a [soft lump](soft-lump.md). *(proposed)*
4. **Fold.** Fold the flat sheet into the object, each piece turning on its fold line. When length equals width, the walls across the length are the short ones. Shut, every flap lies flat. Open, the flaps turn out to the spec's angle size, measured from shut; when it has none, to the default in Defaults, leaning past upright as a used box's do. Flaps on a lid, like a mailer's, keep their fold instead, at right angles to the lid. *(proposed)* Broken down flat, the glued tube is pressed flat at its front left and back right corners: two boards thick, the front and right walls facing up, the back and left underneath, the flaps lying out flat. An unglued style, like a mailer, opens out into its whole flat sheet instead, outside face up. A mailer's sheet lies with its lid toward the front, so the lid's print reads from there. *(proposed)*
5. **Details.** Each where its phrase puts it, printed unless the spec says otherwise:
   - **Fold lines** are a shallow groove in the normal map. A fold's edge is plain.
   - **Cut edges** of corrugated board carry a printed wavy line, the board's flutes seen end on, the same size on every edge. Folds aren't cut edges. They are a close-up detail: from the judging distance they hardly read.
   - **The glued strip,** where the spec doesn't place it, joins the tube at the back right corner, printed outside and inside. A mailer has no glued strip and no tape. *(proposed)*
   - **Tape** is printed, never modeled. It runs along a shut end's seam and down each wall it reaches, the same at top and bottom. An open top or a flat sheet has none, and an open box keeps the tape on its shut bottom.
   - **Holes,** like handle holes and windows, are printed dark on both faces of their wall unless the spec says cut, with fully round ends. A hole is left out where its wall is too small for it: when its drop plus its height is more than the wall's height, or its length plus twice its height is more than the wall's width. The fit uses the wall's inside sizes, the smaller face, so a hole that fits shows whole on both faces. A cut that is round takes 12 sides, as small round parts do. Where a cut shows the same board behind it, like a tuck flap behind a notch, that piece is printed dark in the cut's shape, run a little past the cut's edge. *(proposed)*
   - **A label** with no size in the spec is a frame centered and upright on its wall. On a flat sheet it faces up. *(proposed)*

   Wherever the inside shows, in an open or flat state, the inside walls, the floor and the board's top edge are modeled.
6. **Texture layout.** The flat sheet is the layout: the pieces as they lie flat, outside faces on the top half of the texture, the inside faces in the same order under them, then one strip for the cut edges, one plain strip for the fold edges, a shade darker than the outside, and spots for the floor seen from inside and for broken edges. Every state shares it, so one look fits shut, open and flat. Where only a damage shows the inside, like a torn carton, the inside takes a smaller scale, so the outside gets more of the texture. *(proposed)*
   - The cut edges' strip is as long as the longest cut edge at the texture's scale, with the wave printed along it; every cut edge maps from the strip's start for its own length, so the wave is the same size on a long flap's end and a short slot. *(proposed)*
7. **Damage.** Board creases rather than dents: a bend is a straight crease across a panel, so damage adds cuts along crease lines and turns the pieces between them. *(proposed)* Only a face that bows is split into a grid. How far each damage goes is in the shared lists' [Damage shapes](../shared-lists.md#damage-shapes); this is how board takes them:
   - **Sagged:** each big face is split into a grid to bend, as in Defaults.
   - **Crushed from the side:** one wall pushed in along a crease down its middle, the walls beside it bulging out. *(proposed)*
   - **Crushed end-on:** the top pressed down, the walls folding out in a band of creases near the top. *(proposed)*
   - **Flattened:** pressed flat under weight, with creases at random, unlike the neat broken down flat state. A gable top lies on its back, front up. *(proposed)*
   - **Torn:** a flap or a corner ripped away along a ragged line, in layers on corrugated board. *(proposed)*

## Defaults

Every number here is a working guess, and a spec overrides one only when it must.

| Default | Value | Status |
|---|---|---|
| Flap length on a regular slotted box | Half the outside width, from the fold | Built in a probe |
| Long walls on a regular slotted box | One board past the short walls at each shut end | Built in a probe at the top; only written at the bottom |
| Slot between flaps | One board wide, cut from the short flaps | Built in a probe |
| Glued strip | 35 mm wide | Built in a probe |
| Mailer walls | Every wall, and each layer of a two-layer wall, stands the inside height. The front and back walls run the box's whole outside length, the side walls fit between them, and the corners aren't joined | Built in a probe at the front; only written at the back |
| Mailer lid | The box's outside length across and its outside width deep, lying on the walls | Only written |
| Mailer flaps | The tuck flap 0.8 of the inside height deep, the lid's side flaps 0.6. Each side flap is the inside width long, less one board at each end | Built in a probe |
| Flaps open, when the spec has no angle size | 110 degrees from shut | Built in a probe |
| Tape's run down a wall | 50 mm | Built in a probe |
| Wave on a cut edge | About one wave for every two boards of thickness | Built in a probe |
| Gable top fin height | 0.13 of the width | Built in a probe |
| Gable top spout, opened | Its tip 0.2 of the width out from the wall, at 0.75 of the roof height | Built in a probe |
| Gable top spout ring | 3 mm proud of its roof panel | Built in a probe |
| Gable top bottom | The front and back flaps each half the width deep, meeting in the middle over the side flaps | Built in a probe |
| Label frame, when the spec gives none | 0.4 of its wall's length wide, half as tall | Only written |
| Sag grid | Each big face split 6 by 6, each edge 6 by 1 | Built in a probe |

No probe has built these yet: every style but regular slotted, the mailer and the gable top, the cut edges' one strip for every edge length, and crushed end-on.

## Open

- **The glued strip's place.** On a back corner, as the box spec has it, it hardly shows from the hero angle. *(open)*
