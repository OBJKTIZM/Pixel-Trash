# Hunting knife: notes

| Part | Lowest | One up |
|---|---|---|
| Handle and butt | 40 | 88 |
| Guard | 20 | 28 |
| Blade | 15 | 27 |
| **All** | **75** | **143** |

Texture: one, 512 by 256, for both steps. Twice the others, for the narrow leather rings. I didn't test a smaller one. 3 looks used.

**Checks.** Named as a hunting knife at both steps. The shadow alone gave a "combat/hunting knife", clipped point and guard included. Blind viewers named the lowest step and its shadow too.

**What carries it.** Two things in the outline: the guard's arms and the bend in the spine. The arms' sweep toward the blade is two moved corners, free.

**Where the family's rules were wrong or missing**

- A guard is not a profile seen from above given thickness. It is a plate standing across the knife, with its outline seen from the blade's end. It needs its own rule and patch of texture.
- A handle that ends against a guard leaves that end open. The flat faces mustn't be pulled in there, or a slit of light shows.
- "Flat on the ground" isn't how it rests. It leans on its butt and its tip, about 2.5 degrees.
- "2 mm is a pixel" is wrong: from 0.6 m it is 0.4 mm.

**Still weak:** at lowest the butt's sides come to a ridge, seen from behind.

## Blind viewers, lowest step

The viewers below this section turned out not to be blind: their session's context listed the repo's changed folders by name, this knife's among them. So the lowest step was shown again to two fresh viewers whose context held no such list (they were asked, and each said so; that last line of their answers is left out here). One up was not shown again.

**Lowest, textured**

> A rusty fixed-blade knife: a leather-handled hunting/combat knife (Ka-Bar or Finnish-souvenir-like, low-poly 3D model).
> Parts: pointed steel blade, apparently clip-point, with rust patches; brass crossguard with green verdigris; stacked-leather-washer grip, darkened by wear, with a pale worn or wrapped patch; red/white/black spacers at both ends; faceted grey metal pommel with small pits or pin marks.

**Lowest, black shadow from above**

> A knife: a fixed-blade combat/hunting knife, Bowie style (clip point).
>
> Parts, upper left to lower right:
> - flat, squared butt (pommel end)
> - handle, swelling in the middle
> - crossguard, with two short, uneven arms
> - broad, straight blade
> - spine, cut away in a slightly concave clip
> - cutting edge, with an angled belly
> - sharp point

## The first viewers' answers, not blind

**Lowest, textured**

> A fixed-blade hunting knife with a stacked-leather handle (classic Ka-Bar / Scandinavian-American sheath knife style), old and rusty.
>
> Parts visible:
> - Blade: grey steel, clipped point, ground cutting edge, rust patches
> - Guard: brass crossguard with green tarnish
> - Handle: stacked brown leather rings, darkened by grip, with a pale tan worn or wrapped patch near the back
> - Spacers: thin red, white and black bands at both ends of the handle
> - Pommel: faceted light-grey metal (aluminium) cap with small pin or rivet marks

**One up, textured**

> A knife: a fixed-blade hunting knife with a stacked-leather handle (Ka-Bar / Finnish-American sheath knife type), old and rusty.
>
> Visible parts:
> - Blade: grey steel, tapering to a point, looks clip-point, with rust patches and pitting; a lighter bevel along the cutting edge.
> - Guard: short brass crossguard with green tarnish.
> - Handle: stacked brown leather rings, darkened by grip, with one pale worn or scuffed patch.
> - Spacers: thin red, white and black bands at both ends of the handle.
> - Pommel: faceted light-grey metal cap with a ring mark (probably the tang rivet) and small pits.

**Lowest, black shadow from above**

> A fixed-blade knife. Specifically a hunting/survival or combat knife with a clip-point blade (Bowie / Ka-Bar style).
>
> Parts visible:
> - Blade: broad, straight-sided, pointing lower right
> - Clip point: the spine (upper edge) angles down to a sharp tip
> - Belly: the cutting edge (lower edge) angles up toward the tip
> - Crossguard: two short prongs, one on each side, between blade and handle
> - Handle: swells in the middle, narrows toward the end
> - Butt/pommel: flat, squared, slightly flared end
>
> No serrations, fuller or lanyard hole visible.

## A description for the generator

Millimetres. x runs from butt to tip, z from spine to edge, the guard is at 0.

1. Handle corners at lowest: (0, -10.5) (-46, -13.6) (-86, -10.6) (-106, -12) (-106, 12) (-86, 11.2) (-46, 14.6) (0, 10.5). A swell in the middle, a neck, then a wider butt.
2. One up: a corner between each of those, a sharp step out at x -88 where the metal butt starts, and a rounded end at x -108. 16 corners.
3. Handle 20 thick, flat faces pulled in 5. The end against the guard is left open.
4. Blade spine: (4, -12) (70, -12.6), then the clip (98, -5.6), tip (129, -2.2). One up adds (84, -9.6), which hollows the clip.
5. Blade edge from tip to heel: (112, 9.8) (86, 14.4) (4, 13.4). One up adds two corners in the belly and a small step at x 11 to 14.
6. Blade 4 thick along the spine, 2.6 at the clip, nothing at the tip and the edge.
7. Joint: a guard, a plate 6 thick standing across the knife. Its outline from the blade's end, across and up: (-22, 10) (-11.5, 20.6) (12.5, 20.6) (27, 10) (12.5, -0.6) (-11.5, -0.6). The arm on the edge side is longer.
8. The guard's arms sweep toward the blade, 7 on the edge side and 3 on the spine side. One up blunts the arms' points.
9. Pose: resting on the butt and the tip, tilted 2.5 degrees.
10. Handle marks: 17 leather rings from x -80 to -8, uneven browns with dark joints. At both ends bands of black, red and white. A ring mark on the butt.
11. Blade marks: grind line 3 to the spine side of the middle, bright edge 1.5 wide, bright false edge 3 wide along the clip.
12. Colours: red-brown leather, yellow brass guard, pale aluminium butt, steel blade.
13. Wear: two big rust blooms on the spine half, at x 30 and 80, a small one at x 58, and pits. The sharpened edge stays bright.
14. Wear: green on the guard, mostly in its middle where the leather touched it. Black sweat on the rings at x -30, edge side.
15. Wear: a pale patch gnawed by mice, 22 by 18, at x -66 on the edge side, with slanting tooth marks and a dark rim. Small knocks on the butt.
