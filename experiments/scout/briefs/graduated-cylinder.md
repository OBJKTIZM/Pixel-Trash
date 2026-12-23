You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
Make a low-poly 3D model of a **graduated cylinder**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: `export default function make()` returns a `THREE.Group`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: **100 to 400** triangles, and one texture of at most **512** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use `MeshStandardMaterial`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.
---

Your object is the graduated cylinder. It is one of a set of lab equipment, all built at the same time by other builders,
and found together, so it should fit the others. The whole set, from experiments/scout/objects.md:

| Object | Class | Triangles | Texture | Build to | As found | Shape note |
|---|---|---|---|---|---|---|
| beaker | small | 100 to 400 | 512 | A 600 ml beaker, 90 across, 125 tall | Standing, a jagged bite broken out of the rim and a crack running down from it, a crust of dried blue crystals in the bottom and a blue tide line above, white volume marks half worn off | One straight-sided thin wall with a small round turn into a flat base; the rim flares out in a bead and pulls into one pouring spout |
| flask | small | 100 to 400 | 512 | A 500 ml Erlenmeyer flask, 105 across the base, 180 tall, the neck 35 across | Standing, amber-brown residue dried in rings up the cone, a star crack low on one side, the lip chipped, white marks worn | One line from base to lip: a small round heel, a straight cone, a soft curve into a short straight neck, a rolled lip |
| test tube | small | 60 to 200 | 512 | 18 across, 150 long, lying down along X | A perished black rubber stopper jammed in the mouth, rust-red residue dried along the low side and thick at the round end, a crack | A thin tube, its closed end half a ball, its mouth a small flared lip; the stopper a tapered plug, half in |
| test tube rack | small | 200 to 600 | 512 | 246 long, 104 deep, 64 tall without its tubes; 5 by 12 square holes | Faded blue plastic, one corner snapped off, grimy; three tubes left in it, 18 across and 150 long: one whole and leaning, one with dried green crust, one snapped off jagged | Three open grids, one above another, held by solid end walls; the grids are cutouts, the end walls and the grids' edges are solid |
| microscope | medium | 400 to 1,000 | 1024 | A 1960s school microscope, 150 wide, 210 deep, 340 tall | Black enamel chipped to rust at the foot, the brass tube gone brown and green, the eyepiece lens cracked, the stage clip bent, thick dust | A horseshoe foot rises into a curved arm, one casting shaped like a C; the tilted tube runs down its front to a turret of three lenses over a square stage, a round mirror under it, a big focus knob each side |
| lab burner | small | 150 to 400 | 512 | A Bunsen-type gas burner, the foot 85 across, 150 tall, the tube 13 across | Brass tube scorched blue-brown at the top and green lower down, the iron foot rusted, a cracked stub of orange rubber hose, 80 long, still on its inlet | A heavy round foot swells up to a collar with an air hole, and the thin tube stands in it; the hose inlet comes out of the foot's side |
| specimen jar | small | 250 to 600 | 512 | 95 across, 190 tall with its lid | A pale pickled frog in cloudy yellow fluid, a third of it dried away so its back stands out; a scum line on the glass, a stained handwritten label, a black screw lid with a white crust round it | A straight jar with a round shoulder and a short neck under a ridged lid; the frog one soft form, legs hanging, its toes just off the floor |
| petri dish | small | 100 to 400 | 512 | Three dishes in a stack, each 95 across and 16 tall with its lid | The stack slumped sideways, the top lid slid half off; dried, shrunken amber jelly in each with rings of green, white and black mould, one lid cracked | Each a shallow flat dish under a slightly wider flat lid, straight thin sides; three of them a little off centre |
| centrifuge | medium | 400 to 1,000 | 1024 | A benchtop one, 340 wide, 420 deep, 250 tall closed | Pale green hammered enamel, chipped and rusting at the base, the lid stuck open about 60 degrees with its window crazed yellow, a rusty rotor with one of six buckets gone | A squat rounded box with a sloped control face at the front and a round bowl sunk in the top; the rotor sits down in the bowl; the lid a shallow dome hinged at the back |
| lab scale | medium | 400 to 1,000 | 1024 | A triple beam balance, 440 long, 160 deep, 170 tall, the pan 150 across | Grey-blue enamel chipped, the steel pan tarnished and dented, the beams rusting, one of the three sliding weights gone, the beam dropped to its stop | A low cast base, wide under the pan at the left (-X) and narrowing to a post at the right; three notched beams side by side run from the pan's pivot to a pointer at the post |
| fume hood | large | 500 to 1,500 | 2048 | 1,500 wide, 850 deep, 2,300 tall on its cabinet | White enamel yellowed and rusting at every seam, the sash jammed crooked and half up with one pane smashed to a jagged hole, acid stains and soot inside, one cabinet door hanging | A tall steel box: a cabinet below, a worktop, an open chamber behind a sliding glass sash, a sloped hood above it with a duct collar on top; the chamber is really hollow |
| oscilloscope | medium | 400 to 1,000 | 1024 | A 1970s bench one, 330 wide, 170 tall, 430 deep | Blue-grey case with a dented corner, the green screen cracked, two knobs gone leaving bare shafts, rust along the vents | A long box with a frame standing proud round the front face; a screen with a grid at the left, knobs in columns at the right, a carrying handle across the top |
| lab stool | medium | 300 to 800 | 1024 | The seat 330 across, 680 tall, the feet 400 apart | A round wooden seat, split, carved and black with damp at the edge; tan paint flaking off rusty steel legs, the foot ring bent, one rubber foot gone so it leans | A thick round seat on four tube legs that splay out from under it, tied by a foot ring that passes round all four |
| glass tubing | small | 80 to 250 | 512 | A delivery tube, 8 across, 260 long and 130 wide lying flat, in a rubber stopper 30 across | Lying flat, a cracked red-brown rubber stopper on one end, the other end snapped off jagged, brown residue dried inside the bends | One tube with two smooth right-angle bends, like a wide U with one long leg; the stopper a tapered plug the tube runs through |
| graduated cylinder | small | 100 to 400 | 512 | 100 ml, the tube 30 across, the foot 65 across, 250 tall | Standing on a blue plastic foot gone chalky, fine blue marks up the side partly worn, a green algae film in the bottom third, the lip chipped at its spout | A tall narrow tube, a small flared lip with a spout, set in a wide six-sided foot that rises to a collar round it |
| ring stand | medium | 300 to 800 | 1024 | The plate 150 wide and 230 deep, the rod 12 across and 600 tall, the ring 100 across | Grey paint gone to rust on the plate, the rod bent near the top and pitted, a rusty wire gauze with a scorched white centre stuck on the ring, a loose clamp slumped lower down | A heavy flat plate with the rod standing near its back edge; the ring reaches forward from a screw block on the rod; the clamp a second arm ending in two curved jaws |

How they fit:

The drink can is 66 mm across and 122 mm tall, for scale. They are found together on and under the benches of a dead school's science room, its roof leaking for years. They share a look: clear glass gone cloudy with dried residue, brass gone brown and green, enamel chipped to rust, everything under damp dust. No surface is clean, and no two are the same colour.

- What fits what. The burner stands on the ring stand's plate, under the ring. The beaker or the flask stands on the ring's gauze. The test tube is the size of the rack's tubes. The tubing's stopper fits the flask's neck.
- Huge. The fume hood, by far the largest.
- Tall. The lab stool and the ring stand, 0.6 to 0.7 m.
- On the bench. The microscope, the centrifuge, the lab scale and the oscilloscope, 0.3 to 0.45 m.
- Glassware. The beaker, the flask, the specimen jar and the graduated cylinder, 0.12 to 0.25 m tall.
- Small. The burner, the test tube, the tubing and the petri dishes.

Standard answers to what builders usually have to settle:
- Size: build to the "Build to" size, in metres. Before you finish, check the size shoot.mjs prints against it;
  within about a tenth is right.
- State: build it as found, in the state the sheet gives. The sheet's sizes are for that state.
- One piece: the object alone. Nothing on the ground beside or under it (no spills, crumbs, puddles or pads):
  it will be picked up and thrown around in the game.
- Thin parts, under about 2 mm: one surface drawn from both sides (side: THREE.DoubleSide) is fine. Give an
  edge real thickness only where it shows in the outline. If the two sides must look different, use two
  surfaces a hair apart.
- Print on a round band: lay it out as a straight strip, and draw the art at the band's real proportions so it
  isn't stretched.
- Print and words are invented: no real brand names or logos.
- The printed size is the box around the model. For something open, slumped or squashed, the box is not its first size: build the
  real thing to size, then check the box is what that shape would give.
- Shape notes. Each object has one. Build what it describes as one form: a shared or lofted shape, a surface that bends from one part into the next. Two separate shapes pushed into each other is not what it means.
- Open, torn or crushed parts: build the whole object to size first, then open, tear or crush it. Never shrink or shorten the object to make an open part fit; the box grows instead.
- Rust is not spots scattered over a surface. It starts where water sits and where the finish is broken:
  along bottom edges and feet, in seams and corners, round screws, hinges and handles, at chips and scratches.
  From there it runs down in streaks and fades out into worn, grimy finish. Paint ragged patches that grow from
  those places, dark brown at the heart and orange at the edge, with pitting. On paint, rust shows where the paint has chipped. On chrome, it is fine pitting and a brown haze
  gathered near edges and seams, not blotches.
- How to paint rust: build each patch from many small, low-opacity dabs or a noise mask, never a polygon or
  circle outline; mostly dull browns and umber, with orange only as broken flecks; on paint, an irregular chip
  with a thin pale lifted edge and the rust inside it; thin streaks below, wider at the top and fading out.
- Many small repeated shapes (ribs, a grid of holes you can't see through, moulded print): paint them with
  light and shadow; model only the ones that change the outline.
- See-through grids (a crate's sides, a tray's floor): one surface whose texture has the holes as transparent
  pixels. A MeshStandardMaterial with alphaTest: 0.5 and side: THREE.DoubleSide, not transparent. Model the solid
  parts round it (posts, bands, rims) as geometry; the grid's bars are painted. Where you can't see through (a
  closed floor), paint the holes.
- Open containers: the inside shows. Give it its own surface, darker and grimier than the outside, and show the
  wall's thickness at the rim.
- Check it against the bar: in the near picture, any palm-sized area that is one flat colour is not done.
- Which way it stands: upright on its base with its front toward +Z, unless the sheet's "as found" lays it down. Something lying down lies along X.
- Round parts: clear glass vessels and other big round shapes get 16 to 20 sides, since the round outline is all they have. Thin tubes, rods and knobs 8 to 12. Spend the rest on rings that change the outline (a lip, a heel, a shoulder), not on more sides.
- Age and wear, the bar for this batch, for everything but clear glass (which has its own answers below). Everything here has sat for years in a science room with a leaking roof. The bar is the library's rusty oil drum: no palm-sized area of it is one flat colour. Paint every surface in layers, in this order:
  1. The base colour, faded: paler on top, darker low down, with broad soft blotches of fade and dirt.
  2. Fine grain all over: thousands of specks, 1 to 4 px, a little lighter and darker than the base, so no area reads as flat colour.
  3. Grime where water and dirt collect: the lower third, under rims and hoops, in seams, ribs and grooves, round every fitting.
  4. Worn edges: every rim, hoop, chime, corner and handle is worn through to what is under the finish (bare steel, rust, pale plastic, raw wood) in a broken band, not a line of dots.
  5. Rust on steel, by the rust answer, but far along: the foot and the top rim mostly rust; runs streaking down from every rim, hoop, seam and fitting, dozens of them, thin, some long.
  6. Scratches and scuffs: a hundred or more short thin strokes, pale on paint, dark on bare metal, most of them low down and at the corners.
  7. Print and labels chipped all through, not only at one corner; labels torn, bleached and peeling at their edges.
- Each material ages its own way. Painted or enamelled steel and iron: chips, rust in the chips and at the edges, runs. Bare steel: dull grey, fine scratches, dark grime in the creases, rust freckles where damp sat. Brass: brown first, then green in the joints and low down, bright only where hands rubbed it, blue-brown where a flame scorched it. Plastic: chalky and faded, grubby low down, crazed or cracked. Rubber: perished, dull and grey, with short crazing cracks. Wood: dark with damp, split along the grain. Paper: brown, foxed, curling.
- Keep its own colour: wear is marks on the object's own colour, not a grey or brown wash over it. Its colour still reads at a glance.
- Damage in the mesh too: at least one dent, bend, break, slump or snapped part that changes the outline, as the as-found line asks.
- Clear glass is see-through here; don't make it opaque. Use one surface for the wall: MeshStandardMaterial, transparent: true, side: THREE.DoubleSide, depthWrite: false, metalness 0, roughness about 0.1. three.js then draws the back wall before the front one. Paint how see-through it is into the canvas's own alpha (clear the canvas first, then draw with low-alpha fills): about 0.15 to 0.25 on a clean wall, 0.35 to 0.55 where glass is thick (the lip, the heel, the base), so it is darker but still glass, and 0.6 to 0.9 only where there is heavy residue or a label. Glass is nearly colourless; thick glass is a dull grey-green, never bright aqua. Things inside or behind the glass that are solid (crystals, jelly, a stopper, a lid) are their own opaque mesh.
- What makes it read as glass: a darker, more solid lip and base; a thick bottom you can see; soft vertical glints that fade out at both ends. Not white lines along the corners, not a grid of straight dashes, not a flat tint. Keep the lip nearly clean: a speckled, solid lip reads as stone or enamel.
- Glass ages its own way. It doesn't rust, fade or dent. It clouds in soft uneven patches; dust lies on what faces up; what was in it dries as tide rings, runs and a crust, thickest at the bottom, ragged at the edge; fingerprints and wiped streaks show in the dust. Build residue from many small low-opacity dabs, so its edge is uneven. Dust and cloud are soft haze and smears, never round dots or specks scattered on the wall. Dried residue is a low, lumpy crust that hugs the bottom, thins out to nothing at its edge and climbs the wall in places; no standing spikes. Leave some of the wall clear enough to see through.
- Broken glass is mesh, not paint: a bite out of a rim, a snapped end or a smashed hole changes the outline, in a few big angular points, with a thin pale green-white edge along the break. A crack is one or two fine branching lines, pale on one side and dark on the other, starting from the break.
- Marks and labels on glass are on the front only, and don't show backwards from behind: give them a plain back, a hair inside the wall, or keep them faint and few.
- Holes and hollow things: a hole you can see through is real, or a cutout as the see-through grids answer says. An open chamber or bowl is really hollow, its inside darker and grimier.
- Moving parts: where the sheet's set has a lid or a sash, it is its own mesh with that name ("lid", "sash"), its origin on the hinge line or its slide, posed as found.

How to work. These are mechanics only:
- Write your module to experiments/scout/graduated-cylinder/model.js, from the repo root. Import three.js as `import * as THREE from "three"`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js". The stage's copy has only utils/ (BufferGeometryUtils, SkeletonUtils), loaders and exporters: no geometries/, so make rounded or convex shapes yourself.
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "graduated cylinder"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/graduated-cylinder-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model.
- When you're done, put your few lines, then the scout sheet, in experiments/scout/graduated-cylinder/notes.md, and give the same as your final answer.
- Read and write nothing else. Not library/, not field-guide/, not experiments/spec-weight/, not any other folder in experiments/ (the tools' code included), and no other project on this computer. Don't search the web. Don't commit.
- Don't use real brand names or logos; invent any printing.

The scout sheet, under your few lines, six short labelled lines:
- Silhouette: what makes it read as a graduated cylinder from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds of graduated cylinder you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Triangles: where the triangles went, and why there.
- Change: what you would change with more time.
