# Waste oil tank: baseline notes

1,460 triangles down to **772**. "Under" is 740. The same 1024 px painting and three materials. Size 671 x 1289 x 468 mm
against 672 x 1290 x 470. The detailed model's 32 unnamed pieces are 17 named parts here, in one tilted group.

## What was kept

| Part or group | Triangles | What looks wrong without it |
|---|---|---|
| Tank: 12 corners round, two pieces to each rounded edge, a slanted ring at each end | 72 | The rounded box is its outline from every side |
| Three corners in the dent | 6 more | The front goes flat; the dent is 16 px deep |
| Two flat ends | 20 | Closed box |
| Two rails, no hidden upper side | 20 | The dark line and step under the tank |
| Three castors: plate 10, two cheeks 12, wheel with 9 sides 32 | 54 each | With 8 sides the front wheel sits on a flat. The cheeks keep their thin edges, or they vanish from the end |
| Broken castor: tilted plate 10, stub 7, loose cheek 6 | 23 | It tells why the tank leans |
| Pipe, 8 sides, and the flare above it | 32 | The pipe is 47 px wide; its shading comes from the round one |
| Funnel outside: 8 sides opening to 16 | 24 | Joins the pipe to the wide bowl |
| Bowl and rolled rim: three rings of 16 sides | 96 | With two rings the ends of the rim turn into sharp points, seen from the side |
| Funnel inside, lip to screen | 32 | You look down into it |
| Two inside corners at the dented rim | 4 | The outer wall comes through the inner one as a brown patch |
| Screen, 16 sides, sagging | 16 | With 8 sides it reads as an octagon from above, against the lit side of the wall |
| Collar, 8 sides | 28 | It stands 8 px clear of the pipe |
| Flange 28 and four bolts 32 | 60 | The bolts are 9 px high, clear of the flange |
| Filler cap, 9 sides | 25 | On the outline from the front and back |
| Drain tap 19 and lever 10 | 29 | It stands off the front, seen from the end |
| Hose, 5 sides, four pieces, cut end | 43 | Its curve hangs clear of the tank |
| Handle: 3 sides, four pieces on the straight leg, six on the bent one | 60 | With four pieces the bent leg had one sharp kink instead of its slow bend |
| Grip, 6 sides | 20 | Its ends show |

## Moved into the texture, or dropped

- The tank's three in-between rings (they bulged 4 px), and the middle corner on each flat side.
- Everything inside the funnel under the screen, and the pipe's steps under the collar.
- The handle's bar inside the grip. The upper sides of rails and castor plates, the inner sides of cheeks and bolts.
- The tank's painting is turned round so its join runs underneath. The detailed model had it along the top.

Gaps closed: the rails now meet the tank's round corner, and the castor cheeks meet their plates (5 mm of air before).
Smooth shading is read from the detailed tank's and funnel's normals.

## The "under" version

The rim has two rings instead of three (32 triangles). From the front and the back both ends of the rim become sharp
points, and the worn light edge thins out from above.

Also tried and put back: 8 sides on the screen, printed round or tucked behind the wall (16 fewer: its edge went
eight-sided or wavy), and the bent leg in four pieces (12 fewer).

## Rules that were unclear or missing

- "Inner rings can have fewer sides" fails where two materials meet: the join between dark wall and bright screen is as
  plain as an outline.
- A dented rim with a thin wall needs its inside checked, as on the trash can. Two corners fixed it.
- When a bent tube loses joints, compare the whole curve, not only the biggest kink. The slow part of a bend reads too.
