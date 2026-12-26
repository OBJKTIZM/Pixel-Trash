# Snap-off cutter: notes

| Part | Lowest | One up |
|---|---|---|
| Body | 44 | 68 |
| Slider | 10 | 18 |
| Blade | 7 | 7 |
| Steel nose | paint | 16 |
| **All** | **61** | **109** |

Texture: one, 512 by 128, for both steps. 3 looks used.

**Checks.** Named as a snap-off cutter at both steps. From the shadow alone, four of four said snap-off cutter, one of them blind, with a chisel or a craft knife as second guess. A blind viewer named the lowest step.

**What carries it.** In the outline, the slanted end of a strip narrower than its body. On the surface, two painted score lines. From above, the slider makes no outline at all.

**Where the family's rules were wrong or missing**

- **It only half fits the family.** The handle and blade rules built it, but its character is in the body.
- Something can stand on the top face. The slider needs a side outline of its own, given a width.
- The blade is a strip, not a wedge. Built as a wedge 0.7 mm thick it still worked, for 7 triangles.
- The two faces differ: the back has no slot. The rules don't say what the underside shows. I gave it a patch at half height.
- "2 mm is a pixel" is wrong: from 0.6 m it is 0.4 mm.

**Still weak:** two viewers took the white paint drips for torn tape.

## Blind viewers, lowest step

The viewers below this section turned out not to be blind: their session's context listed the repo's changed folders by name, this knife's among them. So the lowest step was shown again to two fresh viewers whose context held no such list (they were asked, and each said so; that last line of their answers is left out here). One up was not shown again.

**Lowest, textured**

> A retractable utility knife: specifically a snap-off-blade box cutter, old and dirty.
>
> Parts: yellow plastic handle with chipped, scuffed paint; black end cap with a zigzag mark; grey slide channel along the top; black ribbed thumb slider; moulded grip ridges; grey metal nose; extended, rusty, stained blade with dark cross lines (probably snap-off score lines) and a paler, translucent-looking tip or edge.

**Lowest, black shadow from above**

> Most likely a snap-off utility knife (box cutter), slim type, with its blade extended. This is inferred from the outline only.
> Parts:
> - long straight handle
> - chamfered butt end, upper left
> - tapered nose with small steps where the blade exits
> - narrower flat blade, lower right
> - slanted blade tip, cut at about 60 degrees to the blade
> No slider or score lines are visible.

## The first viewers' answers, not blind

**Lowest, textured**

> A snap-off cutter: a retractable utility knife (box cutter) with a segmented blade, the slim 9 mm-type size rather than the heavy-duty one. It looks old and worn.
>
> Visible parts:
> - Yellow plastic handle, with chipped paint, grime and a white scrap (tape or label residue)
> - Black end cap with a pale zigzag mark
> - Long slide channel in the top, showing grey metal
> - Black ribbed thumb slider
> - Moulded grip ridges near the front
> - Grey metal nose (blade guide)
> - Extended blade, rusty, with dark snap lines and an angled tip

**One up, textured**

> A snap-off utility knife (retractable box cutter with a segmented blade), with a yellow plastic body, worn and rusty.
>
> Visible parts:
> - Yellow handle/body, with chipped paint, grime and a whitish mark (torn tape or label, or bare plastic)
> - Black end cap at the rear, with a pale zigzag mark
> - Long slot/channel along the top, grey metal showing inside
> - Black ridged thumb slider
> - Moulded grip ribs near the front
> - Grey metal nose/blade guide
> - Extended blade with dark score lines between segments, rust patches, a pale cutting edge and an angled tip

**Lowest, black shadow from above, first viewer**

> A cutting tool: most likely a snap-off cutter (slim box cutter with a segmented, sliding blade), blade partly extended.
>
> Parts visible:
> - Long, straight, slim handle with near-parallel sides
> - Blunt back end with clipped corners (end cap)
> - Nose tapering at the front, with a tiny step where the blade emerges
> - Short, flat blade, narrower than the handle, with parallel edges and a slanted, straight-cut end making a sharp point
>
> Not visible: slider, snap lines. Fairly confident, not certain; second guess is a skew chisel or craft knife.

**Lowest, black shadow from above, second viewer**

> A snap-off cutter (slim box cutter with a segmented blade), fairly confident; a skew chisel is the second guess.
>
> Parts:
> - long, straight handle
> - chamfered butt end
> - tapered nose with a small step (blade guide)
> - short, flat, parallel-sided blade
> - slanted blade tip
>
> No slider or snap lines visible.
>
> Not fully blind: my context listed this folder's knife names, including "snap-off-cutter".

**Lowest, black shadow from above, third viewer**

> A knife: most likely a slim snap-off cutter (box cutter) with its blade extended. A craft knife is less likely.
>
> Parts: long straight handle, chamfered butt end, tapered nose with a small step (blade collar), short parallel-sided blade, slanted cut tip with a sharp point. No slider or snap lines visible.
>
> Not fully blind: my context listed knife folder names, including "snap-off-cutter".

## A description for the generator

Millimetres. x runs from butt to tip, z from spine to edge, the butt is at 0.

1. Body corners at lowest: (0, -6) (6, -10.8) (136, -12) (150, -10.4) (150, 10.4) (136, 12) (6, 10.8) (0, 6). Nearly parallel sides, blunt nose.
2. One up: the body stops at x 138, the butt gets one more corner a side, and the front gets a finger scoop 1.6 deep a side at x 124. 12 corners.
3. Body 13 thick, flat faces pulled in 2.6.
4. Blade: a strip 18 wide from z -9 to 9, coming out of the nose at x 150. Its edge reaches x 188, its spine x 177.6, so the end is slanted.
5. Blade 0.7 thick at the spine, nothing at the edge, 6 off the ground.
6. Joint: none. The blade slides out of the nose. One up: a steel sleeve from x 133 to 150, 20 wide, from 2 to 10.6 high.
7. A slider on the top face, 24 long, 10.4 wide, at x 92 to 116. From the side: up to 17.4 at x 96, flat to x 113, down at 116. One up: hollowed, with a step up to 18.6 at the front.
8. Pose: lying on its back, slider up, body flat on the ground.
9. Body marks: a slot down the middle of the top only, 7.4 wide, x 24 to 126, dark on one side with steel in it. A black end cap to x 17. Grip ribs every 4, x 110 to 134, along both edges. The steel nose from x 138, painted at lowest.
10. Blade marks: score lines parallel to the slanted end, 12.5 apart, two showing. A bright ground edge 2.4 wide.
11. Colours: strong yellow body, black slider with pale ridges, black cap, steel nose and blade.
12. Wear: rust along the score lines and where the blade leaves the nose. A brown spot of tape gum on the front piece.
13. Wear: black hand dirt round the slider and in the slot. The slider's front ridges worn pale.
14. Wear: one white paint drip across the body at x 52, smeared by a thumb toward x 80, and five spots. A crack across the end cap, pale along its edge.
15. The back is plain yellow with faint scuffs and none of the paint.
