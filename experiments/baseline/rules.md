# Rules for a baseline build

Draft 11, 2026-12-24, after the picked leftovers. The owner accepted the pilot, the second batch and the drums as detailed enough, then the six test objects, the eight cleaners, the eleven wheels, the seven small appliances, the six shipping objects, the seven crates, the seven picked leftovers, the eleven bins and the seven Garden decor models, so those set the standard.

You are given a detailed low-poly model. Build its **baseline**: the fewest triangles that still look as detailed at the distance it is judged at. It must look like the same object, not a cheaper one.

There is no triangle budget to fill or to hit. Every triangle needs a reason.

## What a triangle is for

Keep a corner only if it does one of these:

1. **It makes the outline.** From some side, taking it away visibly changes the shape against the background.
2. **It holds a hard fold** where the light changes sharply, big enough to see at the judging distance.
3. **It keeps something from looking wrong:** a gap, parts that no longer touch, a stretched picture, a soft shape gone stiff.

Everything else moves into the texture: grooves, ribs, seams, rivets, buttons, small steps, dents, label edges.

## First, rethink the parts

Before you simplify anything, list the parts and ask what each one has to be. This saved more than careful trimming did. A part can be:

- **Gone.** Buried faces, a second skin under or over another, the hidden end of a post, the inside of see-through glass.
- **Painted** on its neighbour. A grip, a bumper or a rim is a band of colour. A wire along the edge of a see-through panel is a line on the panel. At a corner, print it on both panels.
- **A cut-out,** when it saves a lot and you still see through it where you should. A thick wall with holes needs both its skins. A flat round face, like a wheel's side, can be a square of 2 triangles with the circle cut out in the texture. A wire cage can be a simple shell with the wires cut out. Adding a see-through material for it is fine.
- **One two-sided face.** A thin plate, strap or bracket. A thin skin painted differently on each side needs two faces back to back, joined along their edges.
- **Joined** to the part it always touches, as one shape: a cushion and its shell, a sole and its welt.
- **Its own shape,** if it makes the outline or has to come off.

## Then cut, by kind of shape

**Flat faces.** A flat face with n corners takes n - 2 triangles, whatever is printed on it. No centre points. Drop corners that lie almost on the line between their neighbours.

**Round shapes.** The cost is sides times rings, so try trades: fewer rings can pay for more sides.
- Go through the rings one at a time. One that steps in or out by under about 2 pixels goes into the texture, and a deeper one is worth trying.
- Rings can have different side counts. Save most on rings that never make an outline, like the inside of a tire. Look first: an inner ring can still draw the edge of a hole.
- Fewer sides show first at an open rim, seen from above or face on, and at the edge it stands on. Give the rim and the foot more sides than the body between, joined by one band (20 over 14 on the basket, 12 over 10 on the litter bin). Make the radius a little bigger, so the average width stays the same.
- Side counts don't carry over from one object to the next. Barrels 0.6 m wide took 10 to 14, a tank 1.1 m wide took 16. Try them on each.
- A dent: turn the sides so that one column of corners runs down its deepest line, with a narrow face on each side of it. Without those the dent is a sharp fold that swallows the print. Extra corners go only there. A column close beside the dent needs its own corner at that height, or its straight edge hides the dent from the side. Try the diagonals beside it both ways, and judge the dent where it makes the outline, not only face on.
- A rolled rim that shows from the side and from above needs three faces: out, back in, and the top. Two colours painted on one face only work from one view.
- A thin band standing off the surface, like a hoop: one leaning face where it sits tight. Where it hangs clear it needs real thickness.
- A bite out of a rim needs upright sides: two corners at nearly the same angle.
- A pressed or painted ring on a lid: put the corners just outside it, not on it.
- Flat staves on a round shell can come back through a normal map.
- A small dome keeps a small flat top. A point shows.
- A tire's widest line is its outline when the wheel is turned. It needs as many corners as the crown. A flat tire rests on an edge, not a corner.
- On small posts an odd count, 5, 7 or 9, keeps the width steadier as you walk round.

**Tires and wheels.**
- An open tire keeps nearly all its sides, 18 to 24: most rings draw the outside or the edge of the hole. Save on rings, not sides.
- A tire closed by its rim has no inside. Leave it out, and make the bead and the rim's flange one band.
- Holes in a disc: one flat or cone-shaped face with the holes cut out in the texture. The disc's thickness doesn't show at 2 m.
- A lug that makes the outline takes about 10 triangles: a top with one bend at the shoulder, two sides and a blunt end, with their feet sunk into the tire.

**Tubes.**
- Under about 20 pixels wide, 3 sides are enough. Make the triangle as wide as the tube, and turn it until it looks equally wide from the side and from above. Where bands are printed, turn a flat face to the viewer. On a bent wire, turn a flat face outward: a point there looks sharp from the front.
- A thin 3-sided tube can leave one side out, if the other two are drawn from both faces: 4 triangles instead of 6, with the same outline.
- A wire under about 3 pixels wide can be one slightly twisted ribbon of 2 triangles. If it breaks up or vanishes from some side, make it a tube again.
- Put joints along a curve where it turns most, about one for every 25 degrees. Ends that show are blunt, and cover what they join.
- A right-angle bend takes 2 pieces, turned evenly (30, 30, 30 degrees). A small bend takes one slanted joint.
- Where two tubes meet, let them share a slanted cut: no caps. An open end takes a plain cap with a dark mouth painted on. A broken pipe end keeps its jagged rim, and the way its triangles are turned decides whether it looks snapped or pointed.
- Flat bars and strips stay 4-sided, however thin. With 3 they lose their lit edge, or show a dotted line.

**Wire cages,** like a fan's guard. The wires that make the outline are solid mesh. The ones inside it can be cut-outs on a shell, with a few flat sheets standing inside, the same wires printed along their edges, so the cage holds up from the side. Give the wires a dull material, or the whole shell flashes in the sun.

**Chains.** Strips with the links cut out, two crossed at right angles: a single twisting strip closes the links to a line. One joint for every 30 degrees or so, with whole links between.

**Rounded slabs,** like cushions and appliances. One bevel on each visible edge, starting about 0.7 of the radius from the corner. Seen from the front, a corner takes two pieces, or one if its radius is under about 7 pixels. A big soft corner, about 35 pixels, takes three, and a big rounded shoulder four. Take the shading from the round slab, not the bevel.

**Soft and organic shapes,** like bags and boots.
- Corners don't have to follow rings. Put them where the shape turns. A ball or a limb takes far fewer free corners than sides times rings: a bear's head went from 168 triangles to 72.
- Fit the corners to the outline from the front, the side, behind and above, not evenly all round. Let them stand outside the old surface by 3% at most, or they show as peaks. An 8-sided section needs up to 7% to keep its width, but not at its small ends.
- Free things first: move a corner off a straight line, turn a diagonal the way that bulges, fix the shading.
- Then add corners in ones and twos where a dome or bulge peaks, never a whole ring. On a bend, add them only on the side that makes the outline: 4 triangles instead of 16.
- On a face, mirror the snout and nose left to right, and don't move the eyes, nose or mouth.
- Keep the ends: a curled tip or a turned-up toe is what makes a thing look limp.
- Straight edges and hard creases mean you went too far, even when the numbers look fine.

**Big soft skins,** like a water bladder.
- Bake a normal map from the detailed surface. It carries the folds, so the triangles only have to make the outline.
- Weigh the two ends more than the middle: that is where it goes blunt.
- A flap needs a real overlap only at its free edge, with a dark gap under it. Don't paint a line where the step is real.
- A flat rim on the ground and the underside can be one sheet.
- A picture painted from above turns to stripes on steep sides.
- Long folds are real creases: turn the diagonals along them, and light one side and shade the other. Keep gathers uneven, or they look like a cake case.

**Large boxes,** like a dumpster or a skip.
- Bake the dents into a normal map. Keep a corner only where a dent bends the rim, the foot or an upright edge by more than about 20 mm, and one in the middle of a wall if it is deeper than about 70 mm.
- The inner and outer walls need the same bends, or one comes through the other.
- Lay ribs over the wall as open boxes, about 10 triangles each, with their feet sunk in. They can share the wall's paint, but not its normal map.
- A rail along a wall's edge needs only the faces you can see, usually 4.
- Small fittings end up as most of the count. Go through them last, one by one.

**Thin sheets.**
- A flat one vanishes seen edge-on. Lift a corner or two out of flat before adding any.
- Corners go on the edges and the folds, next to none in the middle. The two long edges needn't match. A soft fold takes 3 or 4 pieces.
- Board thick enough to show, 3 pixels or so, needs a top, an underside and a strip between. They share the rim, and the underside can have half the inner corners.
- Layers that lie on each other mustn't pass through each other.

**Straps and ribbons.** One two-sided strip. A smooth springy loop takes a joint for every 7 or 8 degrees; at 13 the corners show. A loop that stands against the background needs a narrow edge face too, or its legs shrink to a hairline seen edge-on.

**Crates and open boxes.**
- Slats with gaps: one panel a side, outer and inner skin, with the gaps cut out, and a real top edge on every slat. That took half the triangles of separate slats and still looks thick.
- Solid boards: one flat face, with the gaps, nails and stencils painted. A split board is a cut-out with a real broken edge behind it.
- Thin dividers: one two-sided face each, plus a narrow top face, or the grid vanishes seen from above.
- Parts of a frame that stand out 15 mm or more stay as mesh. A rib that stands out 3 mm is paint.
- Whatever lifts off, a lid or a drawer, leaves a finished box: rim, inside and floor.

**A wire rack.** One flat sheet with the wires cut out, real wire on the free edges, and thin upright strips along some inner wires, or it fades when seen nearly edge-on.

**Glass and labels.** Keep the glass's outer skin only, drawn from both faces. A label can wrap round it as its own band, half a millimetre proud, so the glass runs behind it in one piece. Its back needs real faces, but fewer.

**Bottles and jars,** seen from 0.6 m.
- Keep 12 to 16 sides wherever a rim, a lid or the foot makes the outline, and save on rings. The neck can have 10. Expect to cut a third to a half, not two thirds.
- A flat-sided bottle: three columns of corners to a rounded corner, none down the flat sides. Spend the rings on the shoulder.
- An open mouth needs a wide dark hole with its walls lit from inside. A shallow funnel facing up reads as a cap.
- The rim round a sunk lid is a real ring. Cut out of a square it looks jagged this close. A flat disc that sits inside, like a dried film or the bottom, can be a cut-out.
- A cap that comes off can be drawn from both faces, so it is hollow with no extra triangles.
- Look through every half-clear part: what lies behind an open neck shows. Plug the neck.

**Many of the same thing,** like a pack of bottles. Work out one first, since each triangle counts that many times. Then check the ones that lean against their neighbours, the walls and the floor.

## Keep it looking detailed

- **Same size, place and pose as the detailed model,** with the same origin: overall size within about 2 pixels at the judging distance.
- **Same materials, colours, print and wear.** Start from the detailed model's own painting code. When a corner moves, look up its place in the texture again. When most of them move, bake the old painting onto the new faces.
- **No more texture than it had.** Less is fine if it stays as sharp. The one thing you may add is a normal map, no larger than the main texture, for detail you took out of the mesh. Paint a soft light and dark edge in the main texture too.
- **Smooth shading** across round shapes, with a hard edge only at real folds. Take normals from the detailed shape, not from your flat faces. On 3 or 4 sides, lean each corner's normal back to its flat face, by a quarter on shiny tubes and up to a half on dull ones: fully round ones make a dotted glint, and too flat ones turn shiny tubes into bands. A wall's top corners take the wall's normals, not the lip's, or the wall goes dark at the top. Where a normal map runs across a fold, keep the shading smooth over it, or a thin line shows.
- **Shading stored in the corners** (vertex colours) smears when corners go. Move it into the texture where it matters.
- **The picture mustn't stretch or swim.** Texture coordinates follow the true distance round and along the shape. If the detailed model's picture runs by ring number, redraw it to run by height before you remove rings. Print on a tall face that narrows shears along the diagonal once its rings are gone: lay the picture evenly across the face, with extra corners in the texture only. When you lay a round painting flat, take several samples a pixel near the middle, or thin cracks turn into dots.
- **It must survive export as a GLB file.** No shader edits.

## Settled questions

- **The face it rests on** isn't hidden. Things get knocked over.
- **Parts that come off** are named in your brief. They win over "remove hidden faces": close the joint on both sides.
- **Neighbouring triangles share corners** where the shading and the texture run on. The tool joins exact doubles on export, but a crease or a texture seam nobody needs still costs corners.
- **Names.** Keep the detailed model's part names. A joined part takes the name of its biggest piece. Don't merge parts only to save draws: that is done on export.
- **A plain fault** in the detailed model, like a part floating free, a hole or a tube built inside out, gets fixed, not copied. Keep the colours as they look now, not as the code meant them. Say so in your notes.
- **Turning an inside-out part the right way** swaps its light and dark sides. Repaint it to the middle of the two.
- **Moving an edge** a few millimetres to meet its neighbour is fine when it closes a gap or lets a hidden sliver go.

## When to stop

After each cut, look at the near picture at its full size, side by side. When a cut shows, undo it. Enlarge the picture to find faults, like gaps and glints, not to defend a triangle.

Builders miss in both directions. Early ones cut too far, nearly always on the outline: an open rim, a curled tip, the end of a handle, a turned wheel, a soft cheek. So compare every end, rim and curve with the detailed model, one by one, in the near and the around pictures. Later ones, warned about that, stopped too soon. So before you finish, list the triangles by part, and try once more on any small part that takes a big share: a valve, a tap, a broken pipe.

Then check:

- Look from low down and from behind, and face on if it can stand or roll.
- After merging or dropping parts, look inside anything open.
- After changing a round shape, check what was fitted to it. A panel, label or handle may now poke through or stand clear.
- An edge lying exactly on another face makes a dotted line. Move it 2 mm, or join the two.
- After pushing a dent in, look inside: the inner wall may come through.
- Look at the shadow. Two sheets that don't quite meet at a corner leave a dotted line of light in it.
- Look from below. On a two-sided material, a face turned the wrong way is lit from the wrong side.
- Check that paint kept its true size. A scuffed rim or a stripe grows when the band under it does.
- Trace every triangle the tool calls never seen. If taking it away opens a slit, or lets light into the shadow, keep it.

The outline numbers help you find where to look; they don't pass or fail a build. Thin parts seen edge-on, see-through wires and faults fixed on purpose all push them up.

## Two versions

`export default function make(step)` in one module:

- `make()` returns the baseline.
- `make("under")` returns the next step down: of the cuts you judged too far, the one that shows least. It proves where the floor is, so it has to show at full size without being pointed out. If it doesn't, that step is your new baseline, so cut again. Where a normal map hides small cuts, take a bigger step.
