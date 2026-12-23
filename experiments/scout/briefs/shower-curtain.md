You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
Make a low-poly 3D model of a **shower curtain**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: **140 to 580** triangles, and one texture of at most **1024** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.
---

This one, one of a set of household linens and mats, each built by someone else and found together:

- Real size and what it is: a plastic shower curtain pulled down in a heap, 950 by 650 mm, 150 mm high
- Shape: a stiff thin sheet in sharper, larger folds than cloth, its top edge with eyelets lying out straight on one side, two with rings still on
- Colour: yellowed off-white vinyl with a faded blue-grey wave or leaf pattern; mostly solid, not see-through
- Wear, in these places only: black-pink mildew climbing from the hem and in the folds, orange-brown scum line
- Damage: four eyelets torn out into slots

The look, the same for the whole set. The owner chose it: crisp true shapes, one muted main colour, heavy age gathered in a few places, and about half of every surface left plain.

- Shape first. Well proportioned, as it left the factory or as it really grew, before any damage. Straight parts straight, round parts round.
- Plain does not mean smooth. Plain areas carry a very fine, low-contrast grain (1 to 3 px, a few percent lighter or darker than the base) and a slow, soft unevenness, so they read as old real material and not new plastic. No bigger specks, scratches or chips scattered there.
- Edges of rust, dirt and stains are irregular and soft, built from many small faint dabs or noise, never a polygon or a drawn outline. No wavy lines of one width, no evenly spaced repeats, nothing outlined in white or black, no bright orange. Rust is mostly dull brown, starts at seams, edges, feet and chips as one continuous ragged band, and runs down from there: never separate spots. Pits in it are tiny and only slightly darker, never black dots on orange.
- A crack is a hairline that starts at an edge or a corner and thins to nothing, not a squiggle on a plain wall. A smear or a dried run has soft ends and no outline.
- The age must still be plain to see from the judging distance. Too clean is as wrong as too busy.
- Keep marks in scale with the object. Colours are faded and slightly dirty, never sweet or toy-like, but the main colour stays readable at a glance.

Triangles: spend as few as the shape allows. The target is a ceiling, not a goal.
- A corner earns its place only if it makes the outline, holds a fold you can see at the judging distance, or keeps something from looking wrong. Grooves, ribs, seams, screws, label edges and small steps go in the texture, each with a soft light and dark edge painted in. A normal map no larger than the texture is allowed too.
- But never save on the outline: open rims, curled tips, ends, necks and soft bulges need their corners. A round body takes 12 to 16 sides, with rings only where the profile turns; a thin tube 3 to 5 sides.
- No buried or doubled faces. Flat faces take no centre points. Thin sheets are one surface drawn from both sides.
- Smooth shading across round shapes, hard edges at real folds. No gaps, floating parts, inside-out faces, z-fighting or stretched textures. The face it rests on is still there, since things get knocked over.

Settled questions:
- Build to the size above; within about a tenth is right. The size shoot.mjs prints is the box around the model.
- The object alone: no spill, crumbs, puddle or pad on the ground.
- Print is invented: no real brand names or logos. Lay print out at its true proportions, and read it the right way round.
- It rests the way it would really balance, touching the ground at its lowest points, at y = 0. Nothing hovers.
- A round cap or knob: 10 to 12 sides, and no hidden underside.
- It must survive export as a GLB file: no shader edits.
- A part that moves or comes off (a lid, a cap, a handle) is its own mesh with a plain name such as "lid".
- Cloth is one continuous soft sheet or a clear stack of folds. Put corners on the big folds only, along ridges and valleys that start somewhere and run out somewhere: fans from a pinched point, long drapes over an edge, a rolled hem. Fine wrinkles go in the texture and normal map. It must not look like crumpled paper, rock or a melted blob.
- Folds are smooth-shaded and rounded at their tops, with darker valleys painted in. A hem or a stitched border makes it read as cloth: always show one.
- Weave, pile or tufts are a very fine low-contrast texture at true scale, following the folds.
- Patterns are simple, faded and follow the cloth over its folds.
- What went wrong on the first cloth built for this library, a rag: a hem with a sharp corner every few centimetres (it must run in long soft curves between its real corners), folds like stiff leather tents (make three or four rounded, rope-like ones that begin at a pinch and die out, one falling over on itself, with quiet flat cloth between), and too strong a colour (washed out and greyish, paler on the fold tops).
- Stains and mildew are soft, with one darker dried rim in places only.

How to work. These are mechanics only:
- Write your module to experiments/scout/shower-curtain/model.js, from the repo root. Import three.js as `import * as THREE from "three"`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js". The stage's copy has only utils/ (BufferGeometryUtils, SkeletonUtils), loaders and exporters: no geometries/, so make rounded or convex shapes yourself.
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "shower curtain"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/shower-curtain-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model. Compare every rim, end and curve with the real thing, and look at the paint at full size.
- When you're done, put your few lines, then the scout sheet, in experiments/scout/shower-curtain/notes.md, and give the same as your final answer, in under 200 words.
- Other builders work beside you. Put any throwaway script or picture in a scratch folder with this object's name, and run only your own.
- Read and write nothing else. Not library/, not field-guide/, not any other folder in experiments/ (the tools' code included: don't open shoot.mjs), and no other project on this computer. Don't search the web. Don't commit.

The scout sheet, under your few lines, six short labelled lines:
- Silhouette: what makes it read as a shower curtain from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Triangles: how many, and where they went.
- Change: what you would change with more time.
