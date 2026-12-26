# Pocket knife: notes

| Part | Lowest | One up |
|---|---|---|
| Handle | 44 | 78, 14 of them the real slot |
| Blade | 11 | 17 |
| Lanyard loop | missing | 18 |
| **All** | **55** | **113** |

Texture: one, 512 by 128, for both steps. 3 looks used.

**Checks.** Named as a folding pocket knife at both steps and from the black shadow. Blind viewers named the lowest step and its shadow too.

**How it lies: half open.** Shut it is a red lozenge, open it is a small fixed knife. Only the bend says it folds. The cause is wear: the pivot rusted solid.

**What a folding knife needs that a fixed one doesn't:** a pivot point, an angle between blade and handle, a slot along the handle's edge side, and a blade short enough to fit in it.

**Where the family's rules were wrong or missing**

- "Handle toward -X, edge toward +Z" points a half-folded blade at the viewer. I turned the whole knife 62 degrees.
- "About 2 mm is a pixel" is wrong: from 0.6 m it is 0.4 mm. A 0.7 mm brass line shows.
- Rule 3 should name the cross-section: flat top and underside, sides leaning out to a widest line halfway up.
- The joint list lacks a pivot.

**Still weak:** the loop is drawn as a hard rectangle, and the underside repeats the top's wear.

## Blind viewers, lowest step

The viewers below this section turned out not to be blind: their session's context listed the repo's changed folders by name, this knife's among them. So the lowest step was shown again to two fresh viewers whose context held no such list (they were asked, and each said so; that last line of their answers is left out here). One up was not shown again.

**Lowest, textured**

> A folding pocketknife, partly open: a traditional single-blade slip-joint (jackknife type), old and rusty. Visible parts: pointed steel blade with rust spots; rusted pivot/tang; silver bolsters at both ends; red jigged-bone-style handle scales; oval silver shield; small brass pins; brass liners; dark blade slot along the handle; yellow-brass patch near the rear bolster, possibly a chipped scale exposing liner.

**Lowest, black shadow from above**

> Most likely a folding pocketknife, partly open (bent at the pivot rather than straight). I am fairly confident, but not certain, from the outline alone.
> Parts: long, slightly curved handle (left) with a chamfered butt end; pivot/bolster at the top corner; small notch where the blade's heel meets the handle; shorter blade (right) with spine, cutting edge and sharp tip.

## The first viewers' answers, not blind

**Lowest, textured**

> A folding pocket knife: a traditional slipjoint, most like a small jack or pen knife (single visible blade), partly open and worn.
>
> Parts visible:
> - Blade: slim, pointed, grey steel with rust spots, heaviest near the pivot
> - Handle scales: red, jigged-bone style with dark flecks
> - Small pale oval shield inlaid in the scale
> - Silver-coloured bolsters at both ends, rusty at the blade end
> - Brass-coloured liners along the edge, plus a yellow patch near the butt (chipped scale or exposed brass, unsure)
> - Dark blade slot along the handle
>
> No nail nick, pins or second blade clearly visible.

**One up, textured**

> A folding pocket knife, partly open: a traditional slipjoint type, probably a single-blade jack or trapper-style knife, old and rusty.
>
> Parts visible:
> - Blade: steel, pointed, slightly curved, with rust patches heaviest near the pivot
> - Pivot end, rusty
> - Two pale metal bolsters, one at each end of the handle
> - Red jigged-bone-style handle scale, with a chipped or worn yellowish patch near the rear
> - Small oval metal shield inlaid in the scale
> - Dark blade slot along the handle, edged by thin brass-coloured liners
> - Wire bail (hanging loop) at the rear end

**Lowest, black shadow from above**

> A folding pocket knife, partly open. It looks like a plain single-blade folder, though the exact pattern isn't clear from the shape alone.
>
> Parts I can see:
> - **Handle:** the long, thick, slightly curved left arm, with an angled butt at the far left.
> - **Pivot:** the bend at the top, where the blade meets the handle. No pin is visible.
> - **Blade:** the thinner right arm, tapering to a sharp point.
> - **Spine:** the blade's upper side, angling down to the tip.
> - **Cutting edge:** the lower side, facing the handle.
> - **Heel:** the small step beside the pivot.
>
> No clip, nail nick or lock is visible.

## A description for the generator

Millimetres. x runs from butt to tip, z from spine to edge, the pivot is at 0, 0 and the knife is described fully open.

1. Handle corners at lowest, all the way round: (8.5, 2) (4, -7.8) (-40, -10.4) (-80, -6.5) (-85, 1) (-80, 8) (-40, 6.6) (2, 8.2). One up adds (7, -5), (-14, -9.2) and (-66, -8.7) on the back.
2. Handle 11 thick, its flat faces pulled in 2.6 from the widest line.
3. Blade spine: (1, -6.4) (40, -6.6), tip (70, 1.6). One up adds (57, -4.6). Edge from tip to heel: (52, 5) (28, 4.5) (10, 6.3), slightly hollow. One up adds (62, 4.4).
4. Blade 2.4 thick at the root, 2.2 halfway, nothing at the tip and the edge. It sits halfway up the handle.
5. Joint: a pivot at 0, 0. Blade folded 68 degrees round it, toward its own edge.
6. Pose: the handle lies flat, the blade hangs 4 mm off the ground. The whole knife is turned 62 degrees so the bend faces the viewer.
7. Slot along the handle's edge side, front to butt, 3 high: a dark line at lowest, a real fold 5 deep at one up.
8. One up: a wire loop at the butt, 15 long, 8 high, wire 3 thick.
9. Handle marks: metal caps from the front to x -15 and from x -69 to the butt, each with a groove. Oval shield 12 by 6 at x -42. Brass pins at x -24 and -60. Pivot pin 5 across. Brass liner lines beside the slot and the back spring.
10. Blade marks: a nail nick 13 long near the spine at x 27, and a bright ground edge 1.7 wide.
11. Colours: scales strong red with short dark scoops, caps nickel, liners and pins brass, blade steel.
12. Wear: rust from the pivot over the front cap, the slot's front end and the first 20 of the blade, with pits to x 48.
13. Wear: the back corner of the scales rubbed pale. A piece of scale 18 by 14 gone at the butt cap on the slot side, showing brass with a dark rim. Dirt against the front cap.
