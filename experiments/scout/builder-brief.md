# What each builder is given

The bare prompt ([prompt.md](prompt.md)) with its blanks filled from [objects.md](objects.md), then the mechanics below, which say nothing about the design. Then the scout sheet, which changes only the final answer.

```
You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
<the prompt, with {object}, {triangles} and {texture} filled in>
---

How to work. These are mechanics only:
- Write your module to experiments/scout/{slug}/model.js, from the repo root. Import three.js as `import * as THREE from "three"`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js".
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "{object}"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/{slug}-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model.
- When you're done, put your few lines, then the scout sheet, in experiments/scout/{slug}/notes.md, and give the same as your final answer.
- Read and write nothing else. Not library/, not field-guide/, not experiments/spec-weight/, not any other folder in experiments/ (the tools' code included), and no other project on this computer. Don't search the web. Don't commit.

The scout sheet, under your few lines, five short labelled lines:
- Silhouette: what makes it read as a {object} from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds of {object} you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Change: what you would change with more time.
```

The scout sheet asks for no new design choices. It only has the builder say, in one place, what it noticed.

## Revision takes (2026-12-07)

For the litter's second takes (see [objects.md](objects.md)). The same prompt and mechanics as above, with the folder `{slug}-take-2/` and the object name `{object} take 2` for shoot.mjs, and this added after the prompt:

```
This is a second take. The first take is in experiments/scout/{first-slug}/ (model.js and notes.md) and its
pictures are experiments/scout/models/{first-slug}-*.png. Look at them first. You may start from its code or
write new code. Leave the first take's files as they are.

The owner's note on the first take: "{note}"

Real facts: {facts}

Fix what the note and the facts point at, and anything else you see. The object should be recognisable at
arm's length and true to the real thing's size.
```

The builder may read the first take's folder and pictures; everything else in the rules above stays.

Third takes (2026-12-07) use the same block, naming every earlier take, and may add: `The owner's reference photo: experiments/scout/models/{slug}-ref.png. Look at it.`

## Real facts (2026-12-08)

From the fifth batch on, the brief adds one line after the prompt, before the mechanics, from [objects.md](objects.md): `Real facts, for reference: {facts}`. The prompt itself is unchanged.

The mechanics also add, for packaging: `Don't use real brand names or logos; invent any printing.` (This repo may become public.)

## A group sheet and standard answers (2026-12-08, from the tableware on)

From the sixth batch on, the line of real facts becomes a block, still after the prompt and before the mechanics. The prompt itself is unchanged.

```
Your object is the {object}. It is one of a set of {set}, all built at the same time by other builders,
and found together, so it should fit the others. The whole set, from experiments/scout/objects.md:

<the sheet's table and "How they fit", copied in>

Standard answers to what builders usually have to settle:
- Size: build to the "Build to" size, in metres. Before you finish, check the size shoot.mjs prints against it;
  within about a tenth is right.
- State: build it as found, in the state the sheet gives. The sheet's sizes are for that state.
- One piece: the object alone. Nothing on the ground beside or under it (no spills, crumbs, puddles or pads):
  it will be picked up and thrown around in the game.
- Round parts: 12 sides is enough at arm's length. Spend spare triangles on rings that change the outline
  (a rim, a lip, a step), not on more sides.
- Thin parts, under about 2 mm: one surface drawn from both sides (side: THREE.DoubleSide) is fine. Give an
  edge real thickness only where it shows in the outline. If the two sides must look different, use two
  surfaces a hair apart.
- Print on a round band: lay it out as a straight strip, and draw the art at the band's real proportions so it
  isn't stretched.
- Clear plastic: prefer opaque white, black or pale colours. If it must be clear, use one surface,
  transparent, with depthWrite off.
- Print and words are invented: no real brand names or logos.
- Which way it stands (added 2026-12-08, from the drinks on): a bottle, cup or box stands upright on its base,
  unless the sheet's "as found" lays it down. Something lying down lies along X.
- The printed size is the box around the model (added 2026-12-08, from the drinks on). For something bent,
  open, crumpled or lying down, the box is not its length: build the real thing to size, then check the box is
  what that shape would give.
```

The standard answers settle how to build, not what to build: the silhouette, details, damage and variants stay the builder's. Each answer comes from the food batch's notes (open lids over their real size, a pile of flour beside the sack, 14 sides eating the budget, stretched labels, glass) or the cup detail experiment's learnings (12 sides, rings over sides).

From the drinks on (2026-12-08), `{set}` is the batch's name (tableware, drinks), and two answers are added from the tableware's run: which way an object stands, and that the printed size is a box, not a length (the straw's second take lengthened itself to make its box read right).

## Shape notes (2026-12-09, from the small appliances on)

The tenth batch's sheet adds a **Shape note** column: one line per object on how its parts belong together as one designed form (see [objects.md](objects.md)). Three standard answers are added to the block: what a shape note means ("build what it describes as one form ... two separate shapes pushed into each other is not what it means"), a power cord cut short, and doors and lids opened from a closed object built to size. The clear plastic answer now covers glass and gives print on a see-through surface a plain back (the products' run). The mechanics add that the stage's three.js has no `geometries/` addons (prompt-variants found builders reaching for RoundedBoxGeometry and ConvexGeometry). The prompt itself is unchanged.

Each builder's exact brief is kept in `briefs/<slug>.md`, from this batch on.

## Rust (2026-12-09, the owner's note on the small appliances)

The owner found the rust on the first toaster and stand mixer "just like spots", not realistic. From the appliances' second takes on, the standard answers add:

```
- Rust is not spots scattered over a surface. It starts where water sits and where the finish is broken:
  along bottom edges and feet, in seams and corners, round screws, hinges and handles, at chips and scratches.
  From there it runs down in streaks and fades out into clean finish. Paint a few ragged patches that grow from
  those places, dark brown at the heart and orange at the edge, with pitting, and leave most of the surface
  clean. On paint, rust shows where the paint has chipped. On chrome, it is fine pitting and a brown haze
  gathered near edges and seams, not blotches.
```

How to paint it, from the stand mixer's second pass: build each patch from many small, low-opacity dabs or a noise mask, never a polygon outline; mostly dull browns and umber, with orange only as broken flecks; on paint, an irregular chip with a thin pale lifted edge, the rust inside it; thin streaks below, wider at the top and fading out.
