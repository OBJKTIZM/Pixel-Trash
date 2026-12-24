You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
Make a low-poly 3D model of a **kitchen knife**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: **50 to 160** triangles, and one texture of at most **512** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.
---

This one, one of a set of kitchen tools and tableware from the drawers and shelves of an empty house, each built by someone else and found together:

- Real size and what it is: a cook's knife lying on its side, 320 long, blade 48 deep, handle 18 thick
- Shape: a broad triangular blade with a slightly curved edge and a straight spine, a thick wooden handle with three rivets shaped to the hand
- Colour: dark grey carbon steel, bare grey-brown wood
- Wear, in these places only: brown rust over the blade's front third thinning toward the handle, black staining at the handle's joint
- Damage: the tip snapped off square, two nicks in the edge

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
- Each metal ages its own way. Aluminium goes dull grey with a chalky white bloom and never rusts. Stainless steel stays grey and dulls, with brown tea-coloured stains at seams. Tinplate and plain steel rust brown. Enamel stays glossy and chips at rims and corners to dark, rusty steel. Burnt-on grease is a dark brown-black film with a soft edge.
- Food residue is a dry stain or a thin crust, dull and brown, never wet, never a bright colour, never lumps.
- Hollow things are really hollow: model the inside, with the rim's thickness showing where it is over 2 mm. Handles meet the body properly, with their fixings painted in.
- Clear glass and clear plastic are see-through: one surface drawn from both sides, transparent, depthWrite off, with the see-through amount painted in the texture's alpha: low on the walls, higher at the lip, the base and the grime. Nearly colourless, a dull grey-green where thick. It clouds, gathers soft dust haze and holds one ragged stain line with a faint wash below it, never a stack of rings or round dots. The lip stays see-through. A chip or bite is cut in the mesh with a pale thick edge. Where two walls would sit together, draw one. Opaque parts are a separate mesh with a solid material.
- Flat cutlery and tools are thin but real: about 2 to 3 mm of thickness that shows at the edge. Their side outline curves smoothly, with enough rings that no bend looks like a corner.
- Round pottery and glass show their corners at once: 18 to 20 sides on the widest rings, smooth normals, soft curves in the outline. Glazed pottery is an even, glossy colour, never streaked like wood. Crackle in a glaze is hairlines 1 px wide, only just darker than the glaze, barely visible from the judging distance.

How to work. These are mechanics only:
- Write your module to experiments/scout/kitchen-knife/model.js, from the repo root. Import three.js as `import * as THREE from "three"`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js". The stage's copy has only utils/ (BufferGeometryUtils, SkeletonUtils), loaders and exporters: no geometries/, so make rounded or convex shapes yourself.
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "kitchen knife"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/kitchen-knife-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model. Compare every rim, end and curve with the real thing, and look at the paint at full size.
- When you're done, put your few lines, then the scout sheet, in experiments/scout/kitchen-knife/notes.md, and give the same as your final answer, in under 200 words.
- Other builders work beside you. Put any throwaway script or picture in a scratch folder with this object's name, and run only your own.
- Read and write nothing else. Not library/, not field-guide/, not any other folder in experiments/ (the tools' code included: don't open shoot.mjs), and no other project on this computer. Don't search the web. Don't commit.

The scout sheet, under your few lines, six short labelled lines:
- Silhouette: what makes it read as a kitchen knife from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Triangles: how many, and where they went.
- Change: what you would change with more time.
