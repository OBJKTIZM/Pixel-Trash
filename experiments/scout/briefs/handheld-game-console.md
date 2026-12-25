You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
Make a low-poly 3D model of a **handheld game console**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: **100 to 300** triangles, and one texture of at most **512** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.
---

This one, one of a set of old toys from an abandoned family house, each built by someone else and found together:

- Real size and what it is: an invented pocket game console, 90 wide, 148 tall, 32 thick, lying on its back propped 15 degrees by its thick battery bulge
- Shape: an upright rounded slab with a square screen in a dark frame, a cross pad, two round buttons, two slanted small buttons, a slotted speaker in one corner
- Colour: dull greyish old-paper plastic, dark grey frame, faded plum-red buttons
- Wear, in these places only: yellowed unevenly on top, grime round the buttons, dust in the screen's corners
- Damage: the screen cracked from one corner, one round button gone leaving its round well, green-white crust at the battery seam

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
- Old toy plastic fades and dulls: a slow soft change of tone, palest on top and on the side that faced the sun, still full in the creases. Reds go to a chalky greyish brick, yellows to a dull greyish ochre (about #b3a070), blues and greens greyer. White and beige go to a dull greyish old-paper tone (about #c4bda8), never orange, butter or tan. Nothing candy-bright, pastel or peach.
- Dust is one thin, even, pale grey haze, a little thicker in hollows and at the back, fading softly: never tan, never cloudy patches, never the whole top. Dirt is a soft grey-brown gathered in seams, corners and round the foot.
- A worn patch is only about a tenth lighter than what is round it, with no bright middle. Paint worn off an edge shows a thin, soft-edged strip of what is under it, in a dull tone you choose by name: grey-brown wood, dull grey steel, slightly paler plastic. No white blotches and no camouflage.
- A broken edge is thin and barely paler than its surface, never a white outline. A lost part leaves a hole or a stump in that part's own shape, dim and dusty inside, not black. Broken plastic shows its 2 to 3 mm wall.
- Round parts show their corners at once: 16 to 20 sides on the widest, 12 to 14 on wheels and knobs under 40 mm, smooth normals. Balls are smooth to the outline: at least 16 round and 10 from pole to pole. Soft parts have real thickness and slump.
- Turn it so the side that names it faces +Z and shows from slightly above: the face, the screen and buttons, the picture on the lid.
- A face, figure or animal is well made and calm, as a real toy factory would mould it: right proportions, clean simple features, both eyes level. Sad because it is old, not a horror prop: no blood, no scary grin.
- Everything is an invented toy: no real character, brand, logo, console or product design. Print is a few short plain words, worn, the right way round.
- Wires, strings and cords are cut to a short limp stub or lie in one smooth soft curve against the thing itself, with enough short pieces that no corner shows. They touch the ground or the thing; they never stand up like wire.

How to work. These are mechanics only:
- Write your module to experiments/scout/handheld-game-console/model.js, from the repo root. Import three.js as `import * as THREE from "three"`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js". The stage's copy has only utils/ (BufferGeometryUtils, SkeletonUtils), loaders and exporters: no geometries/, so make rounded or convex shapes yourself.
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "handheld game console"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/handheld-game-console-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model. Compare every rim, end and curve with the real thing, and look at the paint at full size.
- When you're done, put your few lines, then the scout sheet, in experiments/scout/handheld-game-console/notes.md, and give the same as your final answer, in under 200 words.
- Other builders work beside you. Put any throwaway script or picture in a scratch folder with this object's name, and run only your own.
- Read and write nothing else. Not library/, not field-guide/, not any other folder in experiments/ (the tools' code included: don't open shoot.mjs), and no other project on this computer. Don't search the web. Don't commit.

The scout sheet, under your few lines, six short labelled lines:
- Silhouette: what makes it read as a handheld game console from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Triangles: how many, and where they went.
- Change: what you would change with more time.
