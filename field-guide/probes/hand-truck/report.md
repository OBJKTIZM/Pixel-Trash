# Probe: Hand truck, third round

- **Spec:** `library/docs/specs/hand-truck.md`, status "draft 0.5, 2026-12-06", format 7. See the quick check at the end; the rest of this report is on draft 0.4.
- **Spec commit:** `f3ce093`, repo at `0e3e90c`. The spec, shared lists and map had no unsaved changes. The template had one (a variant's share given without a range is fixed on that variant); nothing in this spec uses it. The probe tools had this round's own change, not yet committed: a model under its triangle range's bottom passes, marked under.
- **Why:** a re-probe on the revision made from the second round's findings: the convertible's wheels now start at 250 mm and its caster bar was laid out again, and the strap, ratchet, stair glide and wheel guard sizes are given. The tube frame recipe now gives the grip's length and the tire's section.
- **Built:** 4 variants (5 models: the convertible stands upright or lies back as a cart), 9 pick builds, and "bent" and "deflated" on all 4. Each whole model at every step of its ladder. Probed 2026-12-06.
- **Evidence:** `results.json`, `shots/`. To redo: `node field-guide/probes/tools/run.mjs hand-truck`, then `node field-guide/probes/hand-truck/extra-shots.mjs`.
- **Pages read** beyond the spec, shared lists and map (parts 3 and 6): the [tube frame](../../../library/docs/recipes/tube-frame.md) recipe page (the spec's recipe line) and the [template](../../../library/docs/specs/template.md). The recipe settles the grip and its length, the hub, the caster's shape and trail, the tire's section, the flat bars, the plate's thickness, the bends and the printed valve.
- **Earlier rounds:** [report-1.md](report-1.md) (draft 0.2) and [report-2.md](report-2.md) (draft 0.3). Their screenshots are in git history.

## Result

Every check passes but one: folded upright, the convertible's casters run into the rails. Lying back now works at every size.

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500; the appliance truck is large: 500 to 3,000) | pass | 824 standard and tall, 1,172 convertible, 1,156 appliance. Bent 836 to 1,184; deflated the same as whole. |
| Texture (medium 1024, large 2048, one set) | pass | 1024, and 2048 for the appliance truck |
| Sizes within 1 mm | pass | Every size on every model and pick build. Wheels at the polygon's corners. The caster bar swing measures 90° lying back. |
| Pivot at base center, front +Z | pass | Base at y = 0, centered; the nose plate leads |
| One material | pass | 1 on every model |
| Readable at 2 m (appliance: 3 m) | pass | 657 px tall. Nose plate, wheels and rails read, and so do the bowed straps and the label (`hero-*`, `near-whole.png`). The appliance's strap and ratchet read at 3 m (`near-appliance.png`). |
| At 10 m | pass | 131 px: a green frame on two black wheels |
| Damage keeps the texture layout | pass | All 8 damaged models use no new texel |
| Picks | pass, 9 of 9 | Every handle, tire, frame and strap count |
| Named parts | pass, 22 of 22 | `nose plate`, `rail 1` and `2` (`rails` on the loop), `handle grip 1` and `2`, `cross strap 1` to `3` (or `4`), `axle`, `wheel 1` and `2`, the printed `maker's label`; the convertible's `caster bar` (cross tube, arms and lugs), `caster 1` and `2`; the appliance's `strap` and `stair glide 1` and `2` |
| Outline points | pass, 5 of 5 | 23 points on each truck (29 with the caster bar), every one draggable |
| Triangle steps | pass, 5 of 5 | No step goes the wrong way, loses a part or size, or uses a new texel. One up step on the convertible passes the top and is skipped. |
| Range ends | pass, 14 of 14 | Lying level holds at every end. One problem stands with no size moved: the folded casters (finding 1). |
| Range corners | fail, 128 of 128 | All from finding 1, which every corner has. None from lying level (64 last round). |

Shots: `hero-*` and `top-*` for every variant and state; `hero-*-<pick>` for each pick; `line-up.png`, `back.png`, `side.png`; `near-whole.png` (2 m), `near-appliance.png` (3 m), `far-10m.png`; `deflated.png` and `bent-front.png`, each beside a whole truck; `picks.png` (p-handle; aluminum channel with solid tires; loop with four straps and guards on); `guards-lying.png` (the convertible both ways with guards on); `sheet.png`, `sheet-damaged.png`, `ends.png`, `texture.png`.

## What the numbers mean

**The convertible lies level now.** The spec gives the arm's length as the wheel diameter and the gap, less half a tube and the caster's height. The build takes the same sum and gets 88 mm at the default (the spec says about 87; the 6-sided cross tube's flat sits a little nearer the rails than half a tube). Built lying back at 250, 254 and 305 mm wheels, each with the thinnest, default and thickest tube, the casters and the main tires all touch the ground, so the rails lie level:

| Wheel diameter | Arm, from the cross tube's middle to the caster's top plate |
|---|---|
| 250 | 81 to 87 mm |
| 254 | 85 to 91 mm (88 at the default tube) |
| 305 | 136 to 142 mm |

The handle stops a tube short of the ground, 19 to 32 mm.

**The layout** is as last round:

| Variant | Nose plate | Width across wheels | Rails, outside to outside | Depth, worked out |
|---|---|---|---|---|
| standard | 356 | 508 | 356, at the plate's edges | 464 |
| tall | 351 | 502 | 351, at the plate's edges | 489 |
| convertible | 457 | 508 | 360, just inside the wheels | 477 |
| appliance | 610 | 610 | 462, just inside the wheels | 337 |

The appliance's ratchet measures 90 × 60 × 30 mm, and its stair glides' belts sit 20 mm off the rails, both as the spec now says.

**The ladder** on the standard and tall trucks:

| Step | What | Triangles |
|---|---|---|
| −4 | the tires' shoulders hard (rule 5) | 560 |
| −3 | the pneumatic shoulders to one bevel (rule 5) | 656 |
| −2 | strap bows and guard arcs drop their middle rings, bends one piece (rule 2) | 752 |
| −1 | the ratchet into the texture (rule 1): nothing here | 824 |
| **0** | as built: wheels 12 sides, shoulders two pieces, bends by the recipe | **824** |
| +1 | wheels to 16 sides (rule 6) | 984 |
| +2 | pneumatic shoulders four pieces (rule 5) | 1,240 |
| +3 | a ring each side of each bend's and bow's middle (rule 2) | 1,336 |

The convertible: 812, 1,004, 1,100, 1,172, **1,172**, 1,396, then 1,652 *over* and skipped, then 1,492. Last round it lost both of its last two up steps; now only one. The appliance (large, 16 to 24 sides): 768, 896, 1,024, 1,144 (its ratchet printed), **1,156**, 1,476, 1,860, 2,004. Every step is in range except the convertible's skipped one. None is under.

Tubes, grips, the axle and the caster bar stay at 6 sides at every step, as agreed: going up, the frame gains bend pieces, not sides. The tire shoulders step under rule 5 a stage at a time: hard, one bevel, two pieces as built, four. The valves are printed at every step, as the recipe says, so rule 1 only has the appliance's ratchet to move. The casters go up with the wheels (rule 6).

## Range ends

Each ranged size at both ends, one at a time, the rest as the standard truck. The convertible is checked with the same sizes, held inside its own wheel range of 250 to 305.

| Size | Low | High |
|---|---|---|
| height | 1,100: fine | 1,530: fine |
| width | 450: fine | 620: fine |
| nose plate width | 305: fine | 508: fine |
| nose plate depth | 100: fine | 230: fine |
| wheel diameter | 150: fine (the convertible's own range starts at 250) | 305: fine |
| tire width | 41: fine | 89: fine |
| tube | 19: fine | 32: fine |

With no size moved, the folded casters already run into the rails (finding 1). That is listed once, not at each end.

## Guesses

Numbers carry over from the earlier rounds; settled ones are gone. The code marks each (`// guess 9a`); step guesses are marked `// step guess:`.

| # | What the spec didn't say | The guess |
|---|---|---|
| 3 | The nose plate's bevel | The last 25 mm of its top slope to a 1 mm front edge |
| 4 | How far "just behind", "just inside" and "just outside" are | 10 mm. The caster bar's arms sit 10 mm outside the rails. |
| 5 | The handle's path after the bend | One bend, then straight to the end; height to the top of the handle or its grips; "a tube short of the wheels' backs" to the handle's outside |
| 6 | How the handle's end is placed | Moved until its top is at the height and its back a tube short of the wheels' backs |
| 8 | The aluminum channel | A square U as wide as the tube, 5 mm walls, open to the back |
| 9 | How far "just above the plate" and "just below the bend" are | One tube width to the bottom and top straps' middles |
| 9a | What "a tube's thickness below the caster bar's cross tube" measures | A tube's gap, from the cross tube's underside to the top strap's top edge |
| 10 | Axle and brackets | A 16 mm rod; each bracket a flat bar from the rail's foot round the axle |
| 11 | Wheel sides as built | The class's lowest: 12, appliance 16 |
| 12 | The tire's side walls (the recipe now gives the shoulders and tread) | A pneumatic tire narrows to 0.64 of its width at the hub; a solid one's walls are straight |
| 13 | The wheel guards' strip (the spec now gives the angles) | A flat bar from the rail to the wheel's outer face, 13 mm clear of the tire, on a short stay |
| 15 | Where the p-handle's bar goes | Halfway up the slope after the bend |
| 16 | The continuous loop's grips | Over each side, just below the top bend |
| 17 | Which way a swiveling caster trails | Lying back, toward the handle, so it faces the nose plate's way; folded, it keeps that turn on its arm |
| 17a | The caster's plate and fork | 5 mm thick, a 4 mm bevel on the wheel |
| 18 | Where "just below the bend" puts the cross tube | Its middle one tube under the bend height, as guess 9 reads "just" |
| 18a | The lugs | A flat bar on each rail's back, two tubes tall, from the rail to 3 mm past the cross tube |
| 20 | The ratchet's place and turn | "Right" as seen from the front (+X), its middle a third of the way out to the rail; 90 along the belt, 60 up, 30 out |
| 21 | The stair glides' blocks | 40 mm along the rail, as wide as the belt, 20 deep; the belt's ends at the blocks' middles |
| 23 | Which way bent kinks | Outward, seen face-on from the front; parts welded to that rail follow it |
| 24 | Tint shades and label art | Placeholder shades for each color word (an unknown word is mid gray); "PROBE" on a light patch on the top strap's front |
| 25 | How steel, aluminum and rubber look on one material | One shine for all |

Step guesses: a bend piece turns 30° at most, so going up adds a ring each side of its middle. With more sides, the hub's print shrinks to fit inside the one as built, and the caster wheels' faces use the same print, so no step uses a new texel. The ratchet, 90 mm on a 1.5 m truck, is a small part for rule 1.

**Tints** are read as the template says: the spec's `tints`, a variant's own `tints` (none here), and any color the browser sends in the picks by zone name (`frame`, `wheel hubs`, `handle grips`). A red frame sent in the picks paints the frame red.

## What failed

1. **Folded, the convertible's casters run 22 mm into the rails.** The arms now hang just outside the rails, and each caster sits on its arm's end, in line with it. The shared caster's top plate is 0.7 of its diameter across: 89 mm. Centred on an arm 10 mm outside the rail, it reaches 22 mm into the rail (18 to 25 mm across the tube range), so the plate passes through the tube (`hero-convertible-52-in-upright.png`, `back.png`). Moving the arms out doesn't help: between the rail and the wheels' outer face there are 74 mm at the default sizes, less than the plate, so the casters would stick out past the wheels and make the truck wider. Lying back the plates are clear. Every range corner has this, so all 128 fail for it alone.

Smaller points:
- Deflated is still easy to miss: one tire drops 20 mm and spreads, and nothing else changes (`deflated.png`).
- The stair glides now stand 20 mm off the rails and show at the sides from the hero angle, though only just.
- The wheel guards are a switch, and switches start off, so the shared page never builds them. `guards-lying.png` shows them clear of the ground lying back.

Not tested: snapped, flattened, melted; looks; labels as an axis; normal maps.

## Since the last probe

### Old guesses

| Old # | About | Now |
|---|---|---|
| 3 to 11 | Nose plate bevel, "just", handle path, channel, straps, axle, wheel sides | **Open,** as before. "Just outside" joins guess 4; guess 9a is new. |
| 12 | The tire's section | **Mostly settled** by the recipe: shoulders round over 0.35 of the width, a 0.3 tread band, a solid tire's bevel a tenth of its width (was 6 mm, now 6.4). The side walls are open (12). |
| 12a | How round a pneumatic shoulder is | **Settled** by the recipe: 0.35 of the width, as guessed |
| 13 | The guards | **Mostly settled:** the spec gives 10° ahead of the top to 45° behind, as guessed. The strip's shape is open (13). |
| 14 | A grip's length | **Settled** by the recipe: 120 mm from the tube's end, as guessed |
| 15, 16 | P-handle, loop | **Open** (15, 16) |
| 17 | Whether the casters swivel | **Settled:** swiveling, in line with the arm, trailing a quarter of their diameter (recipe). Which way they trail is open (17). |
| 17a | The caster's plate and fork | **Open** (17a) |
| 18 | Where the caster bar pivots | **Partly:** the spec puts the cross tube against the rails' back, the arms outside, the straps a tube below. How far below the bend is open (18); the lugs are new (18a). |
| 20 | Strap and ratchet sizes | **Mostly settled** by the spec, as guessed but for the ratchet's depth (30, not 28). Its place and turn are open (20). |
| 21 | Stair glide sizes | **Mostly settled:** belt 40 × 3, 20 mm off the rail (guessed 18), on 40 mm blocks. The block's shape is open (21). |
| 22 | Which tire deflates | **Settled** by the spec: the hero side's, as guessed |
| 23 to 25 | Bent's direction, tints, looks | **Open** (23 to 25) |

### Old failures

| Old # | Failure | Now |
|---|---|---|
| 1 | A convertible with small wheels can't lie level | **Fixed:** its wheels start at 250 mm; lying level at every range end and corner |
| 2 | The caster bar's arms only 15 mm long | **Fixed:** 88 mm at the default, 81 to 142 across the range |
| — | The caster bar's pivot and the top strap both "just below the bend" | **Fixed:** the straps stop a tube below the cross tube |
| — | Deflated easy to miss | **Still** subtle |
| — | Stair glides barely show | **Better:** 20 mm off the rails, they show at the sides |
| — | Guards never built by the page | **Still** (a tool limit) |

### New with the revision

| Change | How it landed |
|---|---|
| The convertible's wheels 250 to 305 mm | Its own range; the casters hold the rails level across it, measured |
| Arm length from the wheel, gap, half a tube and the caster | 88 mm built, the spec's "about 87" |
| Cross tube against the rails' back, arms just outside, hanging down beside them | Built so; lying back the arms swing 90° (measured) and stand straight off the rails. Folded, the casters' plates run into the rails (finding 1). |
| Swiveling casters in line with the arm | The stem on the arm's line, the wheel trailing 32 mm |
| Straps a tube below the cross tube | Built; the folded arms never meet the bowed straps |
| Guards from 10° ahead to 45° behind | Built so; clear of the ground lying back |
| Strap 50 × 3, ratchet 90 × 60 × 30 | Measured; the ratchet is one box now |
| Stair glides 40 × 3, 20 mm off on 40 mm blocks | Measured 20 mm off |
| Deflated takes the hero side's tire | As built |
| The recipe's grip length and tire section | Grips 120 mm; solid tire bevel 6.4 mm |
| Thin tubes stay at 6 sides going up (agreed) | Already so: the ladder adds bend pieces, not sides |
| A range's bottom is a guide (agreed) | No step is under |
| A variant may set its own colors (agreed) | Read, with colors sent by zone name; this spec sets none |

## What the spec could add

Suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Make the folded casters fit beside the rails: a caster on an arm's end takes a stem with no top plate, or a plate no wider than its fork; or say how far out the arms stand, and that the casters may stand past the wheels | The spec, or the tube frame recipe (a caster on an arm) |
| 2 | Say what "a tube's thickness below" measures: edge to edge or middle to middle | The spec |
| 3 | Say how far "just" is, once for every spec: guesses 4, 9 and 18 all read it | The tube frame recipe |
| 4 | Say which way a swiveling caster faces on an object that rolls both ways, like the convertible lying back | The tube frame recipe |
| 5 | Say which side "right" means (as seen from the front?), and how the ratchet box lies on the belt | The spec |

## Tool suggestions

1. The page never builds a switch on, so the wheel guards are only seen in `extra-shots.mjs`.
2. Range ends and corners use the object's ranges on the first variant. A variant's own range, like the convertible's 250 to 305 mm wheels, is never built at its ends. The build's `fits` holds a size inside the variant's range itself; the tool could do that, and build each variant's own ends.
3. The range ends tell problems apart by their words, so a problem that names a measured number is listed again at every end where the number changes. The build took the number out of its words. A key apart from the words would keep the number.
4. No check looks for parts that pass through each other. The probe found the casters in the rails by working it out. A test of each named part's box against the others, leaving out the joins the recipe allows, would catch it.
5. `sheet-damaged.png` shows only the first damage; deflated needs the extra shots.
6. The summary line's "N in range" counts the first variant only.

## Quick check on draft 0.5 (2026-12-06)

Rebuilt on spec commit `47c87ed`: the casters' plates, arms and trail, the ratchet's place, and the newly agreed "just" (5 mm), rule 5's stages and the triangle ceiling. Every view, then the extra shots.

| Change | Landed? |
|---|---|
| Caster plate no wider than its fork; arms out so the plates just clear the rails | Yes. Plate 43.8 mm (was 89). Folded, plate to rail 5.0 mm at the defaults and at all 128 corners (all 128 failed last round). |
| Narrow tires: a folded caster may stand past the wheels | Measured: 20.3 mm inside the wheels' outer face at the defaults. With 41 mm tires it stands out 2.7 mm at the default tube (0.3 to 5.5 from the thinnest tube to the thickest); it stops standing out at about 44 mm (46 at the thickest tube). 32 of 128 corners, all with 41 mm tires. |
| Casters trail as if pushed nose plate first, and keep that turn folded | Yes. Lying back, the wheel trails 31.75 mm behind its stem toward the handle. Folded, it keeps that turn on the arm. |
| "A tube's thickness below" is edge to edge | Yes. The top strap is 25 mm under the cross tube. |
| Ratchet on the belt's front, just right of middle from the front, 90 × 60 × 30 | Yes. 90 × 60 × 30, its left edge 5 mm right of the middle (+X). |
| "Just" is about 5 mm edge to edge (agreed) | Yes. Wheels 5.0 mm behind the rails, rails 5 mm inside the wheels (convertible rails 370 apart), straps and cross tube 5.0 mm off the plate and bend. Lying level still holds at every corner: arms 76 to 137 mm (83 at the default), the rest of the truck 19 to 32 mm off the ground. |
| Rule 5: four, three, two, one piece (agreed) | The tire shoulders: two pieces as built, down to one bevel and hard, up to three, then four |
| A range's top is a ceiling (agreed) | Nothing to change. The appliance stops at 2,004 of 3,000. |
| Shared caster: plate no wider than its fork; a still swiveling caster trails (proposed) | Built so |

`hand-truck: 5 models, range ends broken 0 of 14, triangles pass 5, 8 damaged, 9 pick builds (triangles pass 9), ranges broken 0 of 128, named parts pass 22 of 22, outline points pass 5 of 5, 23 points, 23 dragged, triangle steps pass 5 of 5, 560 to 1336 in 9 steps (8 in range), errors 0`

**The ladder:** standard and tall 560, 656, 752, 824, **824**, 984, 1,112, 1,240, 1,336. Convertible 812, 1,004, 1,100, 1,172, **1,172**, 1,396, 1,524 *over, skipped*, 1,652 *over, skipped*, 1,492: it now loses both shoulder steps up. Appliance 768, 896, 1,024, 1,144, **1,156**, 1,476, 1,668, 1,860, 2,004. None under.

**New:**
1. With tires under about 45 mm, the folded casters make the truck up to 11 mm wider than its width across the wheels (`fits` measures it and doesn't fail it). No check sees this, because the range test only builds the first variant. The spec could say whether the folded casters count in the width.
2. The spec's arms, "about 80 to 140, about 87 at the default", now come out 76 to 137 and 83, since "just" went from 10 to 5 mm.
3. The tube frame recipe's table still gives the caster's top plate as 0.7 of its diameter across, against the proposed shared-lists line.

**Guesses:** dropped 4 and 9 (the recipe's "just"), 9a (edge to edge), 17 (which way the casters trail), 18 (the cross tube, by "just"), 20 (the ratchet). Changed 17a: the plate is as wide as the fork and runs from the stem over the fork's bars; how far it runs along the wheel isn't given. No new guesses.
