You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
Make a low-poly 3D model of a **circular saw**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: **420 to 760** triangles, and one texture of at most **1024** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.
---

This one, one of a set of old power tools and workshop machines from an abandoned garage, each built by someone else and found together:

- Real size and what it is: a hand-held circular saw, 340 long, 240 tall, 230 wide, standing on its flat base plate
- Shape: a round toothed blade 184 across under a half-round upper guard, a swinging lower guard pushed back so the lower blade shows below the base plate at the front, a motor barrel sticking out sideways at the middle, a closed loop rear handle with a trigger, a small front knob, a flat steel base plate with a notch; tipped a little so the blade rests on the ground
- Colour: dull brick-red guards, dark grey motor and handle, dull steel blade and plate
- Wear, in these places only: brown rust film on the blade fading from its rim, sawdust-grey haze behind the guard
- Damage: three teeth gone and one small bend in the blade, the front knob snapped to a stump, the cord cut to a short limp stub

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
- Name of each dull tone, as it should look in the picture: bare tool steel #6d6b67, worn steel #85827b, black oxide #3d3c3a, cast iron #55524d, dull aluminium #8d8b85, brown rust #5f4636 to #6b5140, brick red #87473f, ochre #978257, grey-green #66725f, dusty blue #5f7183, machine grey #7b7c77, old-paper plastic #b5ac96, black rubber #393836. The stage light lifts every colour, so paint a step darker: brick red about #6f3a33, dusty blue about #4b5866, grey-green about #525a4c, ochre about #7d6b48. Nothing candy-bright, orange, salmon, butter yellow or chrome.
- Steel is dull: roughness 0.6 or more, metalness 0.5 or less, so it never turns into a mirror or goes black. Its age is one soft brown rust film that starts at a joint, a seam or a foot and fades out softly over bare grey steel. Never orange, never patches with hard edges, never flower, leaf or splash shapes.
- Oil and grease are one soft, even, dark film round a joint, fading out, dull. Never clouds, mottling or camouflage, no drips drawn as stripes. Dust is one thin, even, pale grey haze, a little thicker in hollows.
- A worn patch is only about a tenth lighter than what is round it, with no bright middle. Paint worn off an edge shows a thin, soft-edged strip of dull steel under it. No white blotches, scribbles or scratches.
- A broken edge is thin and barely paler than its surface, never a white outline. A lost part leaves a hole or a stump in that part's own shape, dim inside, not black, with something believable in it. Broken plastic shows its 2 to 3 mm wall. No patch the same colour as the ground, since it reads as a hole. Put the loss where it does not hide what names the tool.
- These are precise, factory-made machines: true straight bars, true flats, even thickness, crisp bevels, round parts truly round and centred on their shafts. A flat bar or a plate is a real one with thickness, never a sheet. Draw the outline from the real tool in side view first, check it from that side, then give it depth.
- Moulded and cast bodies are not boxes: build them from cross-sections along the length, with rounded corners and averaged normals, so a motor housing swells and a grip is a curved, swelling oval with a clear trigger in front of it.
- Round parts show their corners at once: 18 to 24 sides on the widest wheel, disc, drum or tank, 14 to 16 on motor barrels and wheels, 10 to 12 on knobs and handles, 6 to 8 on thin rods, smooth normals. Every ring of a tapering or round part starts at the same corner, so nothing twists.
- Pose it so it can be named at once from the front (+Z, seen a little from above): the side that shows its outline, its print and its working end face the viewer. A hand tool lies on its side or stands on its base as it would really settle, touching at two or three real points, its length along X, turned about 15 degrees with the working end a little towards +Z. A machine stands on all its feet, or on the ones that are left, its working side to +Z, turned about 15 degrees.
- Everything is an invented tool: no real brand, logo, or famous maker's colours and layout. Marks are plain words or numbers only (a rating, a warning, a number), never an invented company name, since those often turn out to be real. Printed, worn, the right way round, with real spacing on every scale. Leave clear space in the texture between one part's area and the next, so no part shows another's paint, and check that no texture wraps round as stripes.
- Cables, hoses and chains rest on the ground or hang straight down against the thing: a short limp stub, or one smooth soft curve with enough short pieces that no corner shows. They never stand up or float like wire. Every joint touches: arms meet pins, wheels meet axles.

How to work. These are mechanics only:
- Write your module to experiments/scout/circular-saw/model.js, from the repo root. Import three.js as `import * as THREE from "three"`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js". The stage's copy has only utils/ (BufferGeometryUtils, SkeletonUtils), loaders and exporters: no geometries/, so make rounded or convex shapes yourself.
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "circular saw"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/circular-saw-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model. Compare every rim, end and curve with the real thing, and look at the paint at full size.
- When you're done, put your few lines, then the scout sheet, in experiments/scout/circular-saw/notes.md, and give the same as your final answer, in under 200 words.
- Other builders work beside you. Put any throwaway script or picture in a scratch folder with this object's name, and run only your own.
- Read and write nothing else. Not library/, not field-guide/, not any other folder in experiments/ (the tools' code included: don't open shoot.mjs), and no other project on this computer. Don't search the web. Don't commit.

The scout sheet, under your few lines, six short labelled lines:
- Silhouette: what makes it read as a circular saw from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Triangles: how many, and where they went.
- Change: what you would change with more time.
