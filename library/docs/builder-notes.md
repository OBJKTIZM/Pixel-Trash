# Builder notes

For the model builder. Spec writers don't need this page. Agreed unless marked *(proposed)* or *(open)*.

These are the mechanics every model shares. Each [recipe page](recipes/spun-profile.md) links here and lists only its own steps; where a recipe page says something different, the recipe page wins. Words are defined in [words.md](../../docs/words.md).

How to build a new model with few triangles, and how many each shape takes, is in [low-from-the-start.md](low-from-the-start.md).

## Triangle steps

How a model gets fewer or more triangles and still reads as the same object. The spec writer's side is in the shared lists' [Triangle steps](shared-lists.md#triangle-steps); this is how the builder does it.

- The recipe builds the model again at the new count, one step at a time. It never thins a finished mesh automatically: a model made for a low count beats a reduced one at the same count. *(proposed)*
- The model as built from the spec's defaults is step 0. A spec's triangle exception moves both ends of the range.
- Each step is a whole change, so the model never shows a half-made state. *(proposed)*
- A recipe page lists its own order only where it differs from this one. *(proposed)*

**Going down, in this order:**

1. Small parts and fixed details that aren't must-haves move into the texture and normal map: rivets, screws, valves, small knobs. A moved piece is printed over the part it sits on, like a valve on its tire, so the texture layout never changes for it.
2. Rings that only smooth a curve drop. Rings that make the outline, are named in the spec, or hold a seam, a label edge or a fold stay. *(proposed)*
3. Small round parts, like tubes, wheels and handles, drop to the fewest sides that still look round: 6. A wheel that is a must-have, like a cart's caster, counts as a main round part instead, under step 6.
4. Insides that show through glass or an opening drop to their fewest rings. A label's plain back, seen through the glass, counts as part of the inside: it loses rings with it, but never goes.
5. Rounded edges lose pieces a step at a time: four, then three, then two, then one flat bevel, then a hard edge with the round in the normal map. A small rounded corner is built at three. On a hollow corner, like a notch's, the fewer pieces sit just outside the round, touching it, so the corner doesn't fill in. *(proposed)*
6. The main round parts drop sides, never below the class's lowest count (6 for tiny objects). *(proposed)*

**Never goes:** the outline, the must-haves, each named part (one that moves into the texture keeps its name and an empty marker, so a click still finds it), the texture layout, and what a label, seam or fold needs to sit on. *(proposed)* A cut that shapes the outline, like a pizza box's thumb notch, stays modeled at every step, or the texture layout keeps its area. *(proposed)*

**Going up** runs the same steps backwards: more sides on the main round parts up to the class's top count, rounded edges, smoother curves, and small parts modeled. It stops at the top of the class's range, or at twice the top for damaged models. A step up that would pass the top is skipped, and the smaller steps after it are still tried. The top is a ceiling, not a target: an object with nothing left to add, like a large fridge with no round parts, stops below it.

How far each step up goes:
- The main round parts go to the class's top side count in one step.
- Small round parts go back to 12 sides. Thin tubes and rods stay at 6 (a tube frame's own going-up step is on its [recipe page](recipes/tube-frame.md)).
- A smoother curve gets one ring on each side of its middle.

**Two limits:**
- A closure, like a cap or cork, takes no steps of its own. It is built within its own budget, and follows its object's side count, so their edges meet. A small closure set into a face, like a drum's bung, is a small round part at 12 sides instead.
- Where a spec's exception puts something in the texture, like the paint can's lid groove, it stays there at every step: a step up never models it.

## Naming and markers

- **Piece names.** Every piece of a model carries the name its spec uses, so a click on the model finds that piece's controls. A loose part or fixed detail takes its phrase's words before the first comma (`body label`, `stay tab`, `toe grille`).
- The main shape is `body`, but a piece of it that a size names and that is a must-have keeps its own name, like a bag's `neck`.
- A piece a pick makes takes the chosen option's words (`crown cap`, `cork`), but a pick that only chooses an existing part's design leaves the part its own name (`arm caps`, `shelves`). A piece a switch makes takes the switch's words before the first comma (`neck label`). A piece a state makes is named for what it is, like `knot`. *(proposed)*
- A recipe's own pieces take names from the spec's layout lines, as the [panel box](recipes/panel-box.md) and [tube frame](recipes/tube-frame.md) pages say. *(proposed)*
- Repeated pieces share one name with a number, counting from the front left: `caster 1` to `caster 4`. A row from a layout line takes the row's name with a number, like `stringer 1` from `stringers`. *(proposed)*
- A joint where several parts meet takes the name of the first of them in the spec's layout.
- A hole a part leaves keeps the name its sizes give it, like the opening a can's torn-out tear strip leaves. *(proposed)*
- **Markers.** A piece moved into the texture by a triangle step keeps an empty marker with its name where it sits, so a click still finds it, and the marker names the part it is printed on. A fixed detail the spec prints, like a can's opening or a range's clock, gets a marker the same way. So does a cut, like a notch or a chamfer, named by the cut in the singular and numbered (`notch 1`), so a click finds its size. *(proposed)*
- An exported model keeps these names. *(proposed)*

## Texture layout and faces

- **Hidden faces.** Every outside face is finished, bottoms included. Insides are not modeled unless seen. *(proposed)*
- Faces wholly hidden by a closure, or by anything opaque that wraps all the way round, are left out: under a crown cap, the lip's side, the top and the bore. *(proposed)*
- **Gaps.** Parts on a texture layout keep a small gap between them, so colors don't bleed across. *(proposed)*
- **One layout for every version.** Every state and every damage keeps the whole object's texture layout, so any look works on any version. The layout keeps a small spot for broken edges, so damage that opens the shape has something to show, and keeps the inside's spot even where only a damage shows the inside, like a torn carton. *(proposed)*
- **Thin film** is one face, drawn from both sides, and stays opaque. *(proposed)* Where its two sides differ and the inside shows, like a chip bag's silver inside, it takes two faces back to back, each with its own place on the texture, about 0.4 mm apart on one material drawn from both sides. *(proposed)* *(open)* On dark film the normal map may need to be weaker, so crinkles don't look heavy.
- **Shared spots.** Two mirrored faces may share a spot if one runs the other way; print off center then lands on the opposite side underneath. A rounded corner's points take their square corner's spot. *(proposed)*
- **Labels as print.** A paper label on a steel can shows its edges as a thin tone line in the texture. A wrap runs all the way round with its seam at the back. A front label runs part of the way round, centered on the front. *(proposed)* Labels on glass are on the [spun profile](recipes/spun-profile.md) page.
- **Wear** sits on a clean base, where its cause acts: knocks on edges, stains where water stands, fading on the sun side. *(proposed)*

## Damage

- Damage comes only after the whole model is built. Move its points, adding rings or cuts where a bend needs them, and keep every piece on its spot of the sheet. *(proposed)*
- A damage that breaks a piece off, or tears a hole, shows its broken or ragged faces on the spot kept for broken edges, a snapped stub's or torn tab's end included. *(proposed)*
- How far each damage goes is in the shared lists' [Damage shapes](shared-lists.md#damage-shapes). A spec gives its own numbers only when its object differs. A recipe page says how its kind of object takes each damage.

## Measuring and camera

- **Sizes first.** Take the variant's sizes, work out the shares, and check that the parts fit. The outline's longest side gives the [size class](shared-lists.md#size-classes), and the class gives the sides on round parts, the triangle budget and the texture size. *(proposed)*
- **States turn pieces.** A state only turns pieces on their hinges, pivots or folds. Nothing stretches, so every piece keeps its size in every state. This holds for every recipe but the soft lump, whose states rebuild the whole shape. *(proposed)*
- A round part's diameter is measured at the corners of its polygon, so the model's widest point matches the real size. A hole is measured at its flats, so it's never built smaller than its size. *(proposed)*
- Camera for the judging distances: 60° vertical field of view, on a 1920 by 1080 frame. *(proposed)*

## Checks

- Once models exist, a script checks: triangles within budget, one material unless glass or see-through panels, size within 1 mm, texture layout matches. *(proposed)*
