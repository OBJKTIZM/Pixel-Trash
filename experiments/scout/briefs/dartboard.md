You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
Make a low-poly 3D model of a **dartboard**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: as few triangles as still look detailed from 2 m. Similar low models took **160 to 300**, and one texture of at most **1024** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.
---

This one, one of a set of old sports gear from the same abandoned school gym, each built by someone else and found together:

- Real size and what it is: a bristle dartboard, 451 across, 38 thick, leaning back about 15 degrees on a short wood stub fixed behind it, with two darts stuck in it
- Shape: a true round flat disc with a thin steel band round its edge; the twenty wedges, the narrow double and treble rings, the bull and the thin wire web between them painted exactly even; the number ring is painted; two slim darts with a steel barrel, a stem and four small flat fins stick out near the middle
- Colour: black and old-paper wedges, dull brick-red and grey-green rings
- Wear, in these places only: the middle worn pale and hairy round the bull, brown rust film on the steel band, a dark damp stain rising from the bottom edge
- Damage: the bristle swollen and split open along one wedge near the bottom, one dart with a fin torn off

The look, the same for the whole set. The owner chose it: crisp true shapes, one muted main colour, heavy age gathered in a few places, and about half of every surface left plain.

- Shape first. Well proportioned, as it left the factory or as it really grew, before any damage. Straight parts straight, round parts round.
- Plain does not mean smooth. Plain areas carry a very fine, low-contrast grain (1 to 3 px, a few percent lighter or darker than the base) and a slow, soft unevenness, so they read as old real material and not new plastic. No bigger specks, scratches or chips scattered there.
- Edges of rust, dirt and stains are irregular and soft, built from many small faint dabs or noise, never a polygon or a drawn outline. No wavy lines of one width, no evenly spaced repeats, nothing outlined in white or black, no bright orange. Rust is mostly dull brown, starts at seams, edges, feet and chips as one continuous ragged band, and runs down from there: never separate spots. Pits in it are tiny and only slightly darker, never black dots on orange.
- A crack is a hairline that starts at an edge or a corner and thins to nothing, not a squiggle on a plain wall. A smear or a dried run has soft ends and no outline.
- The age must still be plain to see from the judging distance. Too clean is as wrong as too busy.
- Keep marks in scale with the object. Colours are faded and slightly dirty, never sweet or toy-like, but the main colour stays readable at a glance.

Triangles: read library/docs/low-from-the-start.md first. It is your guide on what deserves a triangle, what is paint, and the mistakes to look for. Then, before you write any code, list the parts, each with its triangles and its reason.
- The count above is a guide, neither a budget to fill nor a limit to force. If your list comes out well over it, look at the biggest part first, then the small fittings.
- Grooves, ribs, seams, screws, stitches, label edges and small steps go in the texture, each with a soft light and dark edge painted in. A normal map no larger than the texture is allowed too.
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
- Name of each dull tone, as it should look in the picture: bare tool steel #6d6b67, worn steel #85827b, galvanised steel #83857f, brown rust #5f4636 to #6b5140, grey weathered wood #857a6b, brick red #87473f, ochre #978257, grey-green #66725f, dusty blue #5f7183, terracotta #8e6350, old-paper plastic #b5ac96, black rubber #393836, dry soil #5c4f42, straw #8f8265, weathered concrete #8d897f, old bone white #aaa394. The stage light lifts every colour, so paint a step darker: brick red about #6a3731, dusty blue about #4b5866, grey-green about #4f5749, ochre about #75664a, terracotta about #74503f, concrete about #757168, bone white about #8d8779. Nothing candy-bright, orange, salmon, butter yellow or chrome.
- Steel is dull: roughness 0.6 or more, metalness 0.5 or less, so it never turns into a mirror or goes black. Its age is one soft brown rust film that starts at a joint, a seam or a foot and fades out softly over bare grey steel. Never orange, never patches with hard edges, never flower, leaf or splash shapes.
- A worn patch is only about a tenth lighter than what is round it, with no bright middle. Paint worn off an edge shows a thin, soft-edged strip of dull steel under it. No white blotches, scribbles or scratches.
- A broken edge is thin and barely paler than its surface, never a white outline. A lost part leaves a hole or a stump in that part's own shape, dim inside, not black, with something believable in it. Broken plastic shows its 2 to 3 mm wall. No patch the same colour as the ground, since it reads as a hole. Put the loss where it does not hide what names the tool.
- Weathered wood is grey-brown with fine straight grain along its length, splits that follow the grain, darker and smoother where hands held it, paler at the ends. Any split is a crack 3 to 4 mm wide, not two separate sticks.
- Cloth and film have soft, true folds with enough rows across each fold that no corner shows, an even weave or a plain face, a hem with a little thickness, and frayed or torn ends that are soft and uneven, never saw teeth.
- Everything is an invented design: no real brand, logo, or famous maker's colours and layout. Marks are plain words or numbers only, never an invented company name, since those often turn out to be real. Printed, worn, the right way round, with real spacing on every scale. Leave clear space in the texture between one part's area and the next, so no part shows another's paint, and check that no texture wraps round as stripes.
- Round parts are truly round and centred, with every ring starting at the same corner, so nothing twists. The widest part of a round body takes 14 to 16 sides, or 20 on a flat disc or hoop seen face on, 8 to 10 on wheels and knobs, with smooth normals.
- Leather and vinyl are matt, a little darker and smoother where hands held them, cracked finely in the creases, dry and pale only along worn edges. Never shiny, never orange.
- Laces, straps, cords and nets lie on the ground or hang straight down in soft curves. They never stand up like wire. Every joint touches.
- Pose it so it can be named at once from the front (+Z, seen a little from above): the side with its best outline faces the viewer, turned about 15 to 30 degrees. It rests the way it would really settle on the ground, on a real side, foot or edge.

How to work. These are mechanics only:
- Write your module to experiments/scout/dartboard/model.js, from the repo root. Import three.js as `import * as THREE from "three"`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js". The stage's copy has only utils/ (BufferGeometryUtils, SkeletonUtils), loaders and exporters: no geometries/, so make rounded or convex shapes yourself.
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "dartboard"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/dartboard-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model. Compare every rim, end and curve with the real thing, and look at the paint at full size.
- Work in few steps, since everything in your session is read again at every step. Write the whole module in one go, look, list everything that is wrong, and fix it all in one edit. At most 6 looks (runs of shoot.mjs) in all. Print little.
- When you're done, put your few lines, then the scout sheet, in experiments/scout/dartboard/notes.md, and give the same as your final answer, in under 200 words.
- Other builders work beside you. Put any throwaway script or picture in a scratch folder with this object's name, and run only your own.
- Read and write nothing else. Not library/ (the one guide apart), not field-guide/, not any other folder in experiments/ (the tools' code included: don't open shoot.mjs), and no other project on this computer. Don't search the web. Don't commit.

The scout sheet, under your few lines, six short labelled lines:
- Silhouette: what makes it read as a dartboard from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Triangles: how many, and where they went.
- Change: what you would change with more time.
