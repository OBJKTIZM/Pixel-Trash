You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
Make a low-poly 3D model of a **tape measure**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: **180 to 380** triangles, and one texture of at most **512** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.
---

This one, one of a set of old tools from an abandoned garage and workshop, each built by someone else and found together:

- Real size and what it is: a pocket tape measure, 76 wide, 74 tall, 38 thick, standing on its flat base with 150 of tape pulled out along the ground
- Shape: a rounded D-shaped case with a flat base, a belt clip behind, a thumb lock at the front top, a mouth at the bottom front; a thin curved steel tape with a small bent end hook
- Colour: dull ochre plastic case with a dark grey rubber band round it and a round worn label, faded ochre-cream tape with even black ticks and numbers in centimetres
- Wear, in these places only: grime along the rubber's edge, brown rust near the tape's hook, print worn off in the middle
- Damage: the case's rear top corner broken open showing the dim coiled tape, the tape creased once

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
- Name of each dull tone, to paint a step darker than it looks here, since the stage light lifts every colour: bare tool steel #6d6b67, worn steel #85827b, black oxide #3d3c3a, cast iron #55524d, brown rust #5f4636 to #6f5240, grey handle wood #8b7d69, brick red #87473f, ochre #a08a58, grey-green #6c7a65, dusty blue #5f7183, old-paper plastic #b5ac96, black rubber #393836. Nothing candy-bright, orange or chrome.
- Steel is dull: roughness 0.6 or more, metalness 0.5 or less, so it never turns into a mirror or goes black. Its age is a soft brown rust film gathered in one or two places (the jaw's root, a joint, the end that lay in the wet), fading out softly over bare grey steel, with the working face or edge rubbed smoother and a little paler.
- Handle wood is grey-brown with fine straight grain along its length, darker with old hand grease where it was held, dry and paler at the ends. Its splits follow the grain.
- A worn patch is only about a tenth lighter than what is round it, with no bright middle. Paint worn off an edge shows a thin, soft-edged strip of dull steel or grey-brown wood under it. No white blotches and no camouflage.
- Dust is one thin, even, pale grey haze, a little thicker in hollows, fading softly. Oil and grease are one soft dark film round a joint or a spout, dull, with no hard edge and no drips drawn as stripes.
- A broken edge is thin and barely paler than its surface, never a white outline. A lost part leaves a hole or a stump in that part's own shape, dim inside, not black. Broken plastic shows its 2 to 3 mm wall. Put the loss where it does not hide what names the tool.
- These are precise, factory-made things: true straight bars, true flats, even thickness, crisp bevels, jaws that meet, teeth that are even. A flat bar is a real bar with thickness and a small bevel, never a sheet. Draw the outline from the real tool in plan first, check it from straight above, then give it depth.
- Round parts show their corners at once: 16 to 20 sides on the widest, 10 to 14 on knobs, shafts and handles over 20 mm, 6 to 8 on thin rods, smooth normals. Wheels and rollers 14 to 16. A grip is a swelling oval, not a pipe.
- A lying tool lies as it would really settle: its heaviest end down, touching the ground at two or three real points, so it often tips a few degrees. Its length runs along X, turned about 15 degrees so its working end comes a little towards +Z, with the side that names it up. A standing thing stands on all its feet, or on the ones that are left.
- Everything is an invented tool: no real brand, logo or famous product's layout. Marks are a few short plain words or numbers, stamped or printed, worn, the right way round, with real spacing on every scale.
- Cables, hoses and cords are cut to a short limp stub or lie in one smooth soft curve on the ground or against the thing, with enough short pieces that no corner shows. They never stand up like wire.

How to work. These are mechanics only:
- Write your module to experiments/scout/tape-measure/model.js, from the repo root. Import three.js as `import * as THREE from "three"`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js". The stage's copy has only utils/ (BufferGeometryUtils, SkeletonUtils), loaders and exporters: no geometries/, so make rounded or convex shapes yourself.
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "tape measure"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/tape-measure-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model. Compare every rim, end and curve with the real thing, and look at the paint at full size.
- When you're done, put your few lines, then the scout sheet, in experiments/scout/tape-measure/notes.md, and give the same as your final answer, in under 200 words.
- Other builders work beside you. Put any throwaway script or picture in a scratch folder with this object's name, and run only your own.
- Read and write nothing else. Not library/, not field-guide/, not any other folder in experiments/ (the tools' code included: don't open shoot.mjs), and no other project on this computer. Don't search the web. Don't commit.

The scout sheet, under your few lines, six short labelled lines:
- Silhouette: what makes it read as a tape measure from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Triangles: how many, and where they went.
- Change: what you would change with more time.
