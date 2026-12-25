You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
Make a low-poly 3D model of a **garden gnome**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: **360 to 640** triangles, and one texture of at most **512** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.
---

This one, one of a set of old garden things from an overgrown yard and its shed, each built by someone else and found together:

- Real size and what it is: a garden gnome, 190 wide, 160 deep, 420 tall, standing on its round base
- Shape: a cast figure in one piece: a tall soft cone hat bent a little at the tip, a round face with a big round nose and calm painted eyes, a long full beard with a few broad carved locks, a stout rounded coat with a belt, short sleeves with simple hands folded on a short spade handle, two round boot toes on a thick base; every form a smooth swelling volume, no flat box parts
- Colour: faded brick-red hat, dusty-blue coat, old-paper beard, dull skin tone #a3877a, dark boots
- Wear, in these places only: paint worn to pale grey cast stone on the nose, the hat's side and the belly, faint grey-green tint low on one side
- Damage: the hat's tip broken off with a plain rough stone face, one piece chipped from the base, one hairline crack in the coat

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
- Name of each dull tone, as it should look in the picture: bare tool steel #6d6b67, worn steel #85827b, galvanised steel #83857f, brown rust #5f4636 to #6b5140, grey weathered wood #857a6b, brick red #87473f, ochre #978257, grey-green #66725f, dusty blue #5f7183, terracotta #8e6350, old-paper plastic #b5ac96, black rubber #393836, dry soil #5c4f42, straw #8f8265. The stage light lifts every colour, so paint a step darker: brick red about #6a3731, dusty blue about #4b5866, grey-green about #4f5749, ochre about #75664a, terracotta about #74503f. Nothing candy-bright, orange, salmon, butter yellow or chrome.
- Steel is dull: roughness 0.6 or more, metalness 0.5 or less, so it never turns into a mirror or goes black. Its age is one soft brown rust film that starts at a joint, a seam or a foot and fades out softly over bare grey steel. Never orange, never patches with hard edges, never flower, leaf or splash shapes.
- Grass, soil and mud are one soft, dry, grey-brown film or crust gathered where the tool meets the ground, thickest low down and fading out, with a fine crumbly grain. Green algae is a faint grey-green tint on the damp shaded side only. Never clouds, mottling or camouflage, no drips drawn as stripes.
- A worn patch is only about a tenth lighter than what is round it, with no bright middle. Paint worn off an edge shows a thin, soft-edged strip of dull steel under it. No white blotches, scribbles or scratches.
- A broken edge is thin and barely paler than its surface, never a white outline. A lost part leaves a hole or a stump in that part's own shape, dim inside, not black, with something believable in it. Broken plastic shows its 2 to 3 mm wall. No patch the same colour as the ground, since it reads as a hole. Put the loss where it does not hide what names the tool.
- Weathered wood is grey-brown with fine straight grain along its length, splits that follow the grain, darker and smoother where hands held it, paler at the ends.
- These are well-made things: true straight handles, even tines and slats, round parts truly round and centred on their axles, plates and blades with real thickness, never a paper sheet. Draw the outline from the real thing first, check it from that side, then give it depth.
- Moulded and cast bodies are not boxes: build them from cross-sections along the length, with rounded corners and averaged normals, so an engine cover swells and a grip is a curved, swelling oval.
- Round parts show their corners at once: 18 to 24 sides on the widest wheel, disc, drum or tank, 14 to 16 on motor barrels and wheels, 10 to 12 on knobs and handles, 6 to 8 on thin rods, smooth normals. Every ring of a tapering or round part starts at the same corner, so nothing twists.
- Pose it so it can be named at once from the front (+Z, seen a little from above): the side that shows its outline and its working end face the viewer. A long hand tool lies on the ground as it would really settle, touching at two or three real points, its length along X, turned about 15 degrees with the working end a little towards +Z and its face up. A machine or a pot stands on all its feet or wheels, or on the ones that are left, turned about 15 degrees.
- Everything is an invented tool: no real brand, logo, or famous maker's colours and layout. Marks are plain words or numbers only (a rating, a warning, a number), never an invented company name, since those often turn out to be real. Printed, worn, the right way round, with real spacing on every scale. Leave clear space in the texture between one part's area and the next, so no part shows another's paint, and check that no texture wraps round as stripes.
- Hoses, cords and strings lie on the ground or hang straight down against the thing, in smooth soft curves with enough short pieces that no corner shows. They never stand up or float like wire. Every joint touches: handles meet sockets, wheels meet axles, tines meet their bar.
- The object alone: no lawn, no heap of soil and no puddle under it. Dead plants are part of it only where the lines above name them: a few dry grey-brown stems, drawn as true thin stalks or cut-out leaves, never a green bush.

How to work. These are mechanics only:
- Write your module to experiments/scout/garden-gnome/model.js, from the repo root. Import three.js as `import * as THREE from "three"`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js". The stage's copy has only utils/ (BufferGeometryUtils, SkeletonUtils), loaders and exporters: no geometries/, so make rounded or convex shapes yourself.
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "garden gnome"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/garden-gnome-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model. Compare every rim, end and curve with the real thing, and look at the paint at full size.
- When you're done, put your few lines, then the scout sheet, in experiments/scout/garden-gnome/notes.md, and give the same as your final answer, in under 200 words.
- Other builders work beside you. Put any throwaway script or picture in a scratch folder with this object's name, and run only your own.
- Read and write nothing else. Not library/, not field-guide/, not any other folder in experiments/ (the tools' code included: don't open shoot.mjs), and no other project on this computer. Don't search the web. Don't commit.

The scout sheet, under your few lines, six short labelled lines:
- Silhouette: what makes it read as a garden gnome from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Triangles: how many, and where they went.
- Change: what you would change with more time.
