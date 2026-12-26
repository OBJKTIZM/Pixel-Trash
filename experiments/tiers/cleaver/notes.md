# Cleaver: notes

3 looks. No old model. Texture 512 x 256, shared by both sides and both steps.

| Step | Blade | Handle | Total |
|---|---|---|---|
| Lowest | 12 | 32 | **44** |
| One up | 12, plus 16 for the hole's walls | 56 | **84** |

**Named** from the picture and from the black shadow: a meat cleaver, every time.

**The lowest loses** the hole's thickness and the rounded butt. Neither is missed at the judging distance.

**The family's rules**
- **Rule 5 needs a third answer: the cut-out.** The hole and the nicks are cut out of the texture. They show in the shadow and cost no triangles, because the edge has no thickness.
- **Rule 2 is right, and the bevel is paint.** A real fold, for 12 triangles, couldn't be told from the painted one, so it went.
- **"Flat on the ground" can't be true.** The handle is 20 mm thick, the blade 4. A heavy blade tips forward until it touches; a heavy handle holds the blade in the air. Say which end is heavy.
- **Missing: how the handle's section looks.** Six sides are enough: flat top and bottom, one corner down each side.
- **Missing: the wear on one side is on the other too,** because both skins share the picture. So the maker's mark has no letters.
- Steel painted at its real paleness came out white in this light, so it is painted darker.

## What the viewers said, word for word

**Lowest:** "A meat cleaver: a kitchen/butcher's cleaver, old and worn. Parts visible: Broad rectangular steel blade, squared-off tip. Thick spine, with dented or scraped bright patches. Pale ground bevel and slightly curved cutting edge, with chips. Hanging hole at the far top corner, rust streaking from it. Stamped maker's mark (diamond in an oval). Heel. Full tang, showing as a metal strip between two wooden scales. Three brass rivets. Handle cracked near the blade, butt end worn to pale wood."

**One up:** "A meat cleaver: a kitchen butcher's knife, old and worn. Parts: Broad rectangular steel blade, with spine and squared end. Pale ground bevel and slightly curved cutting edge, with chips. Hanging hole in the far top corner. Round maker's mark with a diamond, near the handle. Heel. Full tang, showing as a metal strip between two wooden handle scales. Three brass rivets. Angled butt. Wear: rust streak from the hole, rust at the handle joint, scuffed spine, cracked wood, worn butt."

**Lowest, black shadow from above:** "A meat cleaver (butcher's or kitchen cleaver), shown as a solid black silhouette, old and damaged. Parts visible: Handle: straight, flaring toward a blunt, angled butt end. Neck/bolster area: narrow, with a tiny step where handle meets blade. Blade: broad, deep, roughly rectangular. Spine: long and straight. Heel: square drop below the handle. Cutting edge: chipped, with several jagged nicks, and worn up toward the heel. Front end: blunt, squared off. Hanging hole: round, in the top front corner."

## Blind check

Asked again because the viewers above may have been shown the names of the knife folders. These saw a copy of the picture outside the repo under a name that says nothing, and each was asked what else had hinted at the answer.

Named both times.

**Lowest:** "A worn meat cleaver: a full-tang kitchen/butcher's cleaver, low-poly 3D render. Parts: broad rectangular blade; spine with dents; bright bevelled edge, chipped; squared tip; hanging hole; rust streaks; stamped oval maker's mark with diamond; heel; two-piece wooden handle scales, cracked near the blade, with pale chipped butt; steel tang between them; three brass rivets. Hints: nothing named it. The project name "Pixel Trash" and a skill description mentioning a trash-object library suggested only a discarded object; the filename "q4.png" said nothing."

**Lowest, black shadow from above:** "A meat cleaver (butcher's or kitchen chopping knife) with a damaged edge, shown as a solid black silhouette. Parts visible: handle, flaring to an angled butt end; narrow neck where the handle meets the blade; broad rectangular blade; straight spine; heel; chipped, notched cutting edge; squared-off front end; round hanging hole near the spine's front corner. Hints: nothing named or suggested a cleaver; my context showed only the project name "Pixel Trash" and a "filled trash bag" example, suggesting discarded objects generally."

## Description, for the generator

Millimetres. x runs from the joint (0) toward the tip, and below 0 into the handle. z runs across: minus is the spine side, plus the edge side.

1. Blade corners (x, z): spine at the handle -8, -15; far spine corner 176, -19; front corner 178, 54; belly 138, 64 and 62, 67.5; heel 3, 64.
2. Thickness: 4 at the whole spine, none at the front corner, belly and heel. The front end and the heel's back end are open sides that show their wedge.
3. Handle, joint to butt (x, spine side, edge side, thickness): 0, -15, 14, 18; -46, -13.5, 13.5, 19; -122, -15.5, 19, 20.
4. One up: five handle sections, with a waist at -30 and the butt drawn in at -123.
5. Joint: none. The blade runs into the handle, level with its spine side.
6. Hang hole: round, 15 across, at 160, -3. Cut out; at one up it gets eight walls.
7. Marks: bevel 12 wide along the whole edge with a dark grind line; three rivets 9 across at -22, -61, -99; the tang as a steel line along both long sides; a diamond in a ring at 33, 8.
8. Colours: steel #a0a5aa with its grain running from spine to edge, bevel #ccd0d2, red-brown wood #783e25, brass #d4a852.
9. Wear, nicks: four ragged V cuts in the edge, 3 to 7.5 deep, 52, 84, 95 and 128 along it from the front corner.
10. Wear, rust: a ring round the hole, and a run 110 long from it toward the handle, breaking into streaks. A little more at the joint.
11. Wear, spine: small bright and dark dents, 8 deep, from 50 to 135.
12. Wear, handle: dark grease from -98 to -12; the last 10 bruised to pale wood; a split from the joint through the front rivet to -46.
13. Lies: blade heavy, tips forward until the blade touches the ground.
