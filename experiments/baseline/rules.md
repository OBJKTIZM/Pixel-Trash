# Rules for a baseline build

Draft 5, 2026-12-23, after the drums, a whole category of thirteen. The owner accepted the twenty objects before them as detailed enough, so those set the standard.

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
- **A cut-out,** when it saves a lot. A flat round face, like a wheel's side, can be a square of 2 triangles with the circle cut out in the texture. A wire cage can be a simple shell with the wires cut out. Adding a see-through material for it is fine.
- **One two-sided face.** A thin plate, strap or bracket. A thin skin painted differently on each side needs two faces back to back, joined along their edges.
- **Joined** to the part it always touches, as one shape: a cushion and its shell, a sole and its welt.
- **Its own shape,** if it makes the outline or has to come off.

## Then cut, by kind of shape

**Flat faces.** A flat face with n corners takes n - 2 triangles, whatever is printed on it. No centre points. Drop corners that lie almost on the line between their neighbours.

**Round shapes.** The cost is sides times rings, so try trades: fewer rings can pay for more sides.
- Go through the rings one at a time. One that steps in or out by under about 2 pixels goes into the texture, and a deeper one is worth trying.
- Rings can have different side counts. Save most on rings that never make an outline, like the inside of a tire. Look first: an inner ring can still draw the edge of a hole.
- Fewer sides show first at an open rim, seen from above or face on, and at the edge it stands on. Give the rim more sides than the body below, joined by one band (20 over 14 on the basket). Make the radius a little bigger, so the average width stays the same.
- Side counts don't carry over from one object to the next. Barrels 0.6 m wide took 10 to 14, a tank 1.1 m wide took 16. Try them on each.
- A dent: turn the sides so that one column of corners runs down its deepest line. Extra corners go only there and just outside it.
- A thin band standing off the surface, like a hoop: one leaning face where it sits tight. Where it hangs clear it needs real thickness.
- A bite out of a rim needs upright sides: two corners at nearly the same angle.
- Flat staves on a round shell can come back through a normal map.
- A small dome keeps a small flat top. A point shows.
- A tire's widest line is its outline when the wheel is turned. It needs as many corners as the crown. A flat tire rests on an edge, not a corner.
- On small posts an odd count, 5, 7 or 9, keeps the width steadier as you walk round.

**Tubes.**
- Under about 20 pixels wide, 3 sides are enough. Make the triangle as wide as the tube, and turn it until it looks equally wide from the side and from above. Where bands are printed, turn a flat face to the viewer.
- A thin 3-sided tube can leave one side out, if the other two are drawn from both faces: 4 triangles instead of 6, with the same outline.
- A wire under about 3 pixels wide can be one slightly twisted ribbon of 2 triangles. If it breaks up or vanishes from some side, make it a tube again.
- Put joints along a curve where it turns most, about one for every 25 degrees. Ends that show are blunt, and cover what they join.
- A right-angle bend takes 2 pieces, turned evenly (30, 30, 30 degrees). A small bend takes one slanted joint.
- Where two tubes meet, let them share a slanted cut: no caps. An open end takes a plain cap with a dark mouth painted on. A broken pipe end keeps its jagged rim, and the way its triangles are turned decides whether it looks snapped or pointed.
- Flat bars and strips stay 4-sided, however thin. With 3 they lose their lit edge, or show a dotted line.

**Wire cages,** like a fan's guard. The wires that make the outline are solid mesh. The ones inside it can be cut-outs on a shell, with a few flat sheets standing inside, the same wires printed along their edges, so the cage holds up from the side. Give the wires a dull material, or the whole shell flashes in the sun.

**Rounded slabs,** like cushions and appliances. One bevel on each visible edge, starting about 0.7 of the radius from the corner. Seen from the front, a corner takes two pieces, or one if its radius is under about 7 pixels. Take the shading from the round slab, not the bevel.

**Soft and organic shapes,** like bags and boots.
- Corners don't have to follow rings. Put them where the shape turns. A ball or a limb takes far fewer free corners than sides times rings: a bear's head went from 168 triangles to 72.
- Fit the corners to the outline from the front, the side, behind and above, not evenly all round. Let them stand outside the old surface by 3% at most, or they show as peaks.
- Free things first: move a corner off a straight line, turn a diagonal the way that bulges, fix the shading.
- Then add corners in ones and twos where a dome or bulge peaks, never a whole ring.
- On a face, mirror the snout and nose left to right, and don't move the eyes, nose or mouth.
- Keep the ends: a curled tip or a turned-up toe is what makes a thing look limp.
- Straight edges and hard creases mean you went too far, even when the numbers look fine.

**Big soft skins,** like a water bladder.
- Bake a normal map from the detailed surface. It carries the folds, so the triangles only have to make the outline.
- Weigh the two ends more than the middle: that is where it goes blunt.
- A flap needs a real overlap only at its free edge, with a dark gap under it. Don't paint a line where the step is real.
- A flat rim on the ground and the underside can be one sheet.
- A picture painted from above turns to stripes on steep sides.

**Thin sheets.** A flat one vanishes seen edge-on. Lift a corner or two out of flat before adding any.

**Labels on glass.** Keep the glass's outer skin only. A label can wrap round it as its own band, half a millimetre proud, so the glass runs behind it in one piece. Its back needs real faces, but fewer.

## Keep it looking detailed

- **Same size, place and pose as the detailed model,** with the same origin: overall size within about 2 pixels at the judging distance.
- **Same materials, colours, print and wear.** Start from the detailed model's own painting code. When a corner moves, look up its place in the texture again. When most of them move, bake the old painting onto the new faces.
- **No more texture than it had.** Less is fine if it stays as sharp. The one thing you may add is a normal map, no larger than the main texture, for detail you took out of the mesh. Paint a soft light and dark edge in the main texture too.
- **Smooth shading** across round shapes, with a hard edge only at real folds. Take normals from the detailed shape, not from your flat faces. On 3 or 4 sides, lean each corner's normal back to its flat face, by a quarter on shiny tubes and up to a half on dull ones: fully round ones make a dotted glint, and too flat ones turn shiny tubes into bands.
- **Shading stored in the corners** (vertex colours) smears when corners go. Move it into the texture where it matters.
- **The picture mustn't stretch or swim.** Texture coordinates follow the true distance round and along the shape. If the detailed model's picture runs by ring number, redraw it to run by height before you remove rings.
- **It must survive export as a GLB file.** No shader edits.

## Settled questions

- **The face it rests on** isn't hidden. Things get knocked over.
- **Parts that come off** are named in your brief. They win over "remove hidden faces": close the joint on both sides.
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
- After pushing a dent in, look inside: the inner wall may come through.
- Look from below. On a two-sided material, a face turned the wrong way is lit from the wrong side.
- Check that paint kept its true size. A scuffed rim or a stripe grows when the band under it does.
- Trace every triangle the tool calls never seen. If taking it away opens a slit, or lets light into the shadow, keep it.

The outline numbers help you find where to look; they don't pass or fail a build. Thin parts seen edge-on, see-through wires and faults fixed on purpose all push them up.

## Two versions

`export default function make(step)` in one module:

- `make()` returns the baseline.
- `make("under")` returns the next step down: of the cuts you judged too far, the one that shows least. It proves where the floor is, so it has to show at full size without being pointed out. If it doesn't, that step is your new baseline, so cut again. Where a normal map hides small cuts, take a bigger step.
