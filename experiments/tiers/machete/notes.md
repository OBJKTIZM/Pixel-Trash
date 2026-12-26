# Machete: notes

| Part | Lowest | One up |
|---|---|---|
| Handle | 38 | 74 |
| Blade | 17 | 39, 12 of them two nicks |
| **All** | **55** | **113** |

Texture: one, 512 by 128, for both steps. 3 looks used.

**Checks.** Named as a machete at both steps. From the shadow alone, four of four said machete, one of them blind, but nobody was certain: a necktie was the second guess each time. A blind viewer named the lowest step.

**What carries it.** Proportion, which is free: a blade three times as long as its handle, 1.7 times as deep near the nose as at the heel. The longest of my four has the fewest triangles, level with the pocket knife.

**Where the family's rules were wrong or missing**

- "2 mm is a pixel" is closest here: from 2 m a pixel is 1.3 mm. The number should come from the size class.
- "Flat on the ground" isn't how it rests. It leans on its nose and its butt, about 1 degree.
- The wedge holds, but nobody can see it: 2.5 mm is 2 pixels.
- A blunt nose takes more corners than a point: four look cut off, seven look round.
- The nicks cost 12 triangles and no viewer mentioned them. Not worth it.

**Still weak:** the missing rivet and the split wood read as "a slot, perhaps a lanyard hole".

## Blind viewers, lowest step

The viewers below this section turned out not to be blind: their session's context listed the repo's changed folders by name, this knife's among them. So the lowest step was shown again to two fresh viewers whose context held no such list (they were asked, and each said so; that last line of their answers is left out here). One up was not shown again.

**Lowest, textured**

> A machete: an old, weathered, long-bladed bush/cane-cutting type (a long kitchen or butcher knife is less likely).
> Parts: orange-brown wooden handle (two-sided grip scales, slightly flared butt), metal rivets, long straight steel blade, bright sharpened lower edge, plain spine, angular tapered tip. Heavy rust covers the tip, with rust specks and a green plant or moss stain beside it. No guard visible.

**Lowest, black shadow from above**

> Most likely a machete, the broad-tipped Latin/bolo type, seen at an angle. This is a moderately confident reading, from outline only.
> Parts: flared butt (pommel) at upper left; slim handle; small step where handle meets blade; long blade widening towards the end; slightly bent lower edge (belly); blunt, angled tip at lower right.
> Less likely: a baseball bat or necktie.

## The first viewers' answers, not blind

**Lowest, textured**

> A machete: the long, straight, single-edged Latin/bush type, old and rusted.
>
> Parts visible:
> - Handle: orange-brown wood (or rust-stained) scales, slightly shaped, with a flared butt
> - Rivets: about two small pale metal pins on the handle's side
> - Blade: long, flat, grey steel, nearly even in width
> - Cutting edge: bright, thin ground bevel along the near side
> - Spine: the far, plain edge
> - Tip: angular, clipped to a blunt point, heavily rusted
> - Surface wear: rust patches and a green stain (moss or plant sap) near the outer blade
>
> No guard is visible.

**One up, textured**

> A machete: a long, straight-backed bush/cane-cutting knife (Latin/bolo-like style with a rounded tip), old and rusty.
>
> Parts visible:
> - Handle: orange-brown wooden scales (grips), slightly curved, with a flared butt
> - Full tang: thin grey metal line between the scales
> - Rivets: one clear near the blade, possibly another further back
> - An elongated slot or outline near the butt, unclear, perhaps a lanyard hole or wood grain
> - Blade: long, flat grey steel
> - Cutting edge: bright bevel along the near side
> - Spine: far side
> - Rounded tip: heavily rusted, with chipped-looking rust patches
> - Green stain (sap or moss) mid-blade

**Lowest, black shadow from above, first viewer**

> A machete, most likely a bolo or Latin type: a long blade that widens toward the tip. Fairly confident, not certain. At a glance it could also read as a necktie or a paddle.
>
> Parts visible:
> - Flared, hooked butt at the end of the handle (upper left)
> - Slim, straight handle, about a quarter of the length
> - Small step on both sides where the handle meets the blade
> - Long blade with a nearly straight back edge
> - Cutting edge that swells to a wide belly near the end
> - Blunt, angled tip (lower right)
>
> No guard, holes or rivets visible.

**Lowest, black shadow from above, second viewer**

> A machete, probably the broad-tipped Latin/bolo type. From the shape alone, a necktie is a weaker second guess.
>
> Parts:
> - short, narrow handle
> - flared, hooked butt at its end
> - small step where handle meets blade
> - long blade, widening away from the handle
> - blunt, angled tip
>
> Caveat: my session context listed knife folder names, including "machete", so this isn't a fully blind guess.

**Lowest, black shadow from above, third viewer**

> A machete, probably a Latin-style bush machete. Visible parts: short narrow handle with a flared, hooked butt; small step where the handle meets the blade (no real guard); long blade widening towards the end; blunt, angled tip. A necktie is a weaker second reading. Caveat: my context listed this folder's knife names, including "machete", so this wasn't a fully blind guess.

## A description for the generator

Millimetres. x runs from butt to tip, z from spine to edge, the heel is at 0.

1. Handle corners at lowest: (8, -17) (-66, -16.6) (-128, -14) (-137, 18) (-128, 27) (-103, 14.4) (8, 20). Straight along the back, with a hook at the butt on the edge side.
2. One up adds (-34, -15.6) (-112, -16.4) (-135, -4) (-116, 24) (-62, 18) (-24, 15.4): a waist, a palm swell and a rounder hook.
3. Handle 22 thick, flat faces pulled in 5.5.
4. Blade spine: (0, -20) (396, -27) (442, -9). One up adds (424, -21).
5. Blade edge from nose to heel: (455, 20) (432, 44) (370, 47.5) (200, 33) (0, 24). One up adds (454, 8) (448, 34) (408, 48).
6. Blade 2.6 thick along the spine and round the nose's first corner, nothing at the edge.
7. Joint: none. The blade goes straight into the handle.
8. Pose: resting on the nose and the butt, tilted 1 degree.
9. One up: two nicks in the edge, 12 wide and 6 to 7 deep, at x 331 and 281.
10. Handle marks: three rivets 10 across at x -14, -58 and -102. A hang hole 9 across at x -125. A steel line all round the widest line, where the blade's steel runs between the two sides.
11. Blade marks: a bright ground edge 4.4 wide with a dark line behind it, from x 30 on.
12. Colours: orange-brown wood with long grain, pale aluminium rivets, steel blade.
13. Wear: the nose rusted all over from about x 362, ending in a dark, ragged tide line that leans across the blade, with spots for 100 behind it.
14. Wear: green-black sap along the edge from x 180 to 345, up to 24 in from it, the edge itself left bright. A little rust at the heel.
15. Wear: the wood dark where it was held, at x -40. The rivet at x -102 gone, leaving a dark hole, with a split running both ways along the grain.
