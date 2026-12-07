# Probe: Hand truck, second round

- **Spec:** `library/docs/specs/hand-truck.md`, status "draft 0.3, 2026-12-05", format 7
- **Spec commit:** `f19dff8`, repo at `44fd547`. The spec, shared lists, map and template had no unsaved changes. The probe tools had this round's own changes, not yet committed: `skip` for steps up that would pass the top, `rangeOf` taking a variant's own share and range, and the named parts check taking a size's whole name.
- **Why:** a re-probe on the current draft. The first round was built from draft 0.2 (format 5); since then the sizes became shares, the layout was rewritten from that round's findings, and the probes and library agreed named parts, outline points and triangle steps.
- **Built:** 4 variants (5 models: the convertible stands upright or lies back as a cart), 9 pick builds, and "bent" and "deflated" on all 4. Each whole model at every step of its ladder. Probed 2026-12-06.
- **Evidence:** `results.json`, `shots/`. To redo: `node field-guide/probes/tools/run.mjs hand-truck`, then `node field-guide/probes/hand-truck/extra-shots.mjs`.
- **Pages read** beyond the spec, shared lists and map (parts 3 and 6): the [tube frame](../../../library/docs/recipes/tube-frame.md) recipe page (the spec's recipe line) and the [template](../../../library/docs/specs/template.md). The recipe settles the grip, the hub, the caster's shape, the flat bars, the plate's thickness, the bends and the printed valve.
- **Earlier round:** [report-1.md](report-1.md). Its screenshots are in git history.

## Result

Every check passes but one: a convertible with small wheels can't lie level on the shared casters.

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500; the appliance truck is large: 500 to 3,000) | pass | 824 standard and tall, 1,212 convertible, 1,168 appliance. Bent 836 to 1,224; deflated the same as whole. |
| Texture (medium 1024, large 2048, one set) | pass | 1024, and 2048 for the appliance truck |
| Sizes within 1 mm | pass | Every size on every model and pick build. Wheels at the polygon's corners. |
| Pivot at base center, front +Z | pass | Base at y = 0, centered; the nose plate leads |
| One material | pass | 1 on every model |
| Readable at 2 m (appliance: 3 m) | pass | 657 px tall. Nose plate, wheels and rails read, and so do the bowed straps and the label (`hero-*`, `near-whole.png`). |
| At 10 m | pass | 131 px: a green frame on two black wheels |
| Damage keeps the texture layout | pass | All 8 damaged models use no new texel |
| Picks | pass, 9 of 9 | Every handle, tire, frame and strap count |
| Named parts | pass, 22 of 22 | `nose plate`, `rail 1` and `2` (`rails` on the loop), `handle grip 1` and `2`, `cross strap 1` to `3` (or `4`), `axle`, `wheel 1` and `2`, the printed `maker's label`; the convertible's `caster bar`, `caster 1` and `2`; the appliance's `strap` and `stair glide 1` and `2` |
| Outline points | pass, 5 of 5 | 23 points on each truck (29 with the caster bar), every one draggable |
| Triangle steps | pass, 5 of 5 | No step goes the wrong way, loses a part or size, or uses a new texel. Two up steps on the convertible pass the top and are skipped. |
| Range ends | fail, 1 of 14 | Wheel diameter 150 (finding 1) |
| Range corners | fail, 64 of 128 | All from finding 1 |

Shots: `hero-*` and `top-*` for every variant and state; `hero-*-<pick>` for each pick; `line-up.png`, `back.png`, `side.png`; `near-whole.png` (2 m), `near-appliance.png` (3 m), `far-10m.png`; `deflated.png` and `bent-front.png`, each beside a whole truck; `picks.png` (p-handle; aluminum channel with solid tires; loop with four straps and guards on); `guards-lying.png` (the convertible both ways with guards on); `sheet.png`, `sheet-damaged.png`, `ends.png`, `texture.png`.

## What the numbers mean

**The layout fits now.** The rails stand at the nose plate's edges, or just inside the wheels where the plate is wider, and the plate may stick out past them. So nothing the first round broke is left:

| Variant | Nose plate | Width across wheels | Rails, outside to outside | Depth, worked out |
|---|---|---|---|---|
| standard | 356 | 508 | 356, at the plate's edges | 464 |
| tall | 351 | 502 | 351, at the plate's edges | 489 |
| convertible | 457 | 508 | 360, just inside the wheels | 477 |
| appliance | 610 | 610 | 462, just inside the wheels | 337 |

The depth is the nose plate, one rail, 10 mm (guess 4) and one wheel. The handle ends 25 mm in front of the wheels' backs, so the convertible lying back has its handle 25 mm off the ground.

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

The convertible: 852, 1,044, 1,140, 1,212, **1,212**, 1,436, then 1,692 and 1,532, both *over* and skipped. The appliance (large, 16 to 24 sides): 768, 896, 1,024, 1,144 (its ratchet printed), **1,168**, 1,488, 1,872, 2,016. Every step is in range except the convertible's two skipped ones.

The valves are printed at every step, as the recipe says, so rule 1 only has the appliance's ratchet to move. The casters are main round parts (rule 6, agreed), so they go up with the wheels.

## Range ends

Each ranged size at both ends, one at a time, the rest as the standard truck.

| Size | Low | High |
|---|---|---|
| height | 1,100: fine | 1,530: fine |
| width | 450: fine | 620: fine |
| nose plate width | 305: fine | 508: fine |
| nose plate depth | 100: fine | 230: fine |
| wheel diameter | 150: the convertible's casters stand 89 mm too tall to lie level | 305: fine |
| tire width | 41: fine | 89: fine |
| tube | 19: fine | 32: fine |

## Guesses

Numbers carry over from the first round; settled ones are gone. The code marks each (`// guess 8`); step guesses are marked `// step guess:`.

| # | What the spec didn't say | The guess |
|---|---|---|
| 3 | The nose plate's bevel | The last 25 mm of its top slope to a 1 mm front edge |
| 4 | How far "just behind" and "just inside" are | 10 mm |
| 5 | The handle's path after the bend | One bend, then straight to the end; height to the top of the handle or its grips; "a tube short of the wheels' backs" to the handle's outside |
| 6 | How the handle's end is placed | Moved until its top is at the height and its back a tube short of the wheels' backs |
| 8 | The aluminum channel | A square U as wide as the tube, 5 mm walls, open to the back |
| 9 | How far "just above the plate" and "just below the bend" are | One tube width to the bottom and top straps' middles |
| 10 | Axle and brackets | A 16 mm rod; each bracket a flat bar from the rail's foot round the axle |
| 11 | Wheel sides as built | The class's lowest: 12, appliance 16 |
| 12 | The tire's section | Pneumatic round at the shoulders; solid squarer, a 6 mm bevel |
| 12a | How round a pneumatic shoulder is | A round of 0.35 of the tire width |
| 13 | "Halfway down its back" for the guards | 10° ahead of the top to 45° back; a flat strip from the rail to the wheel's face, 13 mm clear of the tire |
| 14 | A grip's length | 120 mm |
| 15 | Where the p-handle's bar goes | Halfway up the slope after the bend |
| 16 | The continuous loop's grips | Over each side, just below the top bend |
| 17 | Whether the convertible's casters swivel | Fixed, with no trail |
| 17a | The caster's plate and fork | 5 mm thick, a 4 mm bevel on the wheel |
| 18 | Where "just below the bend" puts the caster bar's pivot | 60 mm under the bend, far enough behind the rails that the folded casters clear the straps by 3 mm |
| 20 | The strap and ratchet sizes | A 50 × 3 mm belt; a 90 × 60 × 28 mm ratchet |
| 21 | The stair glides' sizes | A 40 × 3 mm belt, 18 mm off the rail on 40 mm blocks |
| 22 | Which tire deflates | The hero side's (+X) |
| 23 | Which way bent kinks | Outward, seen face-on from the front; parts welded to that rail follow it |
| 24 | Tint shades and label art | Placeholders; "PROBE" on a light patch on the top strap's front |
| 25 | How steel, aluminum and rubber look on one material | One shine for all |

Step guesses: a bend piece turns 30° at most, so going up adds a ring each side of its middle. With more sides, the hub's print shrinks to fit inside the one as built, and the caster wheels' faces use the same print, so no step uses a new texel. The ratchet, 90 mm on a 1.5 m truck, is a small part for rule 1.

## What failed

1. **A convertible with small wheels can't lie level.** The shared caster stands 1.3 × 127 = 165 mm to its top plate. The caster bar pivots behind the rails, so lying back its casters need the wheels' radius plus the rail to reach the ground. That works only with wheels of about 240 mm or more. At the range's low end (150) the casters stand 89 mm too tall, and 64 of 128 corners fail for this alone.
2. **The caster bar's arms are only 15 mm long** at the default 254 mm wheel. The casters' own height does nearly all the work, so "arms standing straight off the rails" barely shows.

Smaller points:
- "Just below the bend" places both the caster bar's pivot and the top cross strap. The build puts the pivot 60 mm under the bend and behind the strap (guess 18).
- Deflated is still easy to miss: one tire drops 20 mm and spreads, and nothing else changes (`deflated.png`).
- The stair glides sit behind the rails and barely show from the hero angle.
- The wheel guards are a switch, and switches start off, so the shared page never builds them. `guards-lying.png` shows them clear of the ground lying back.

Not tested: snapped, flattened, melted; looks; labels as an axis; normal maps.

## Since the first probe

### Old guesses

| Old # | About | Now |
|---|---|---|
| 1 | Default pick | **Settled** by the template: the first option |
| 2 | Whether the guards switch starts on | **Settled** by the template: off |
| 3 | Nose plate depth, thickness, bevel | **Mostly:** depth to the rails' front (spec), a fifth of the tube (recipe). The bevel is open (3). |
| 4 | Where the axle sits | **Settled:** the wheels' fronts just behind the rails. How near is open (4). |
| 5, 6 | The handle's bend, what the height counts | **Mostly:** bend height and "a tube short" are in the spec. The path after the bend is open (5, 6). |
| 7 | Rail spacing | **Settled** by the layout |
| 8 | Tube and channel | **Partly:** tubes 6 sides (shared lists). The channel's shape is open (8). |
| 9 | Cross straps | **Mostly:** count by pick, the bow a size, flat bars (recipe). "Just" is open (9). |
| 10, 11 | Axle; wheel sides | **Open** (10, 11). A bracket is a flat bar (recipe). |
| 12 | The wheel's shape | **Mostly:** hub 0.4 (recipe), shoulders and a printed valve (recipe). The section is open (12, 12a). |
| 13 | The guards | **Mostly:** where they start and end (switch phrase). The angle is open (13). |
| 14 | Grips | **Partly:** a fifth thicker (recipe), where on a loop (spec). Length open (14). |
| 15, 16 | P-handle, loop | **Mostly** described now (15, 16) |
| 17 | The caster | **Mostly:** the shared caster, 127 mm, the recipe's shape. Fixed or swivel is open (17, 17a). |
| 18 | The caster bar | **Partly:** lugs just below the bend, arms long enough to lie level (18) |
| 19 | How it lies back | **Settled:** rails level, handle pointing down, short of the ground |
| 20, 21 | Strap, stair glides | **Partly:** their heights are in the spec; sizes open (20, 21) |
| 22 | Deflated | **Mostly** by the shared lists; which tire is open (22) |
| 23 | Bent | **Mostly:** one sharp kink a third up, about 30°. Direction open (23). |
| 24 | Tints, label | **Partly:** tints and the label's place are in the spec (24) |
| 25 | Looks | **Open** (25) |

### Old failures

| Old # | Failure | Now |
|---|---|---|
| 1 | Convertible and appliance sizes contradict the layout | **Fixed:** the rails go just inside the wheels; the plate may stick out |
| 2 | 196 of 256 range corners | **Mostly fixed:** 64 of 128, all from the caster (finding 1) |
| 3 | The convertible can't lie level | **Fixed** at the default sizes; fails below about 240 mm wheels (finding 1) |
| 4 | Deflated easy to miss | **Still** subtle |
| 5 | Bent can pass for a design | **Fixed:** one sharp 30° kink in one rail |
| 6 | Stair glides and valve read weakly | Stair glides **still** weak; the valve is printed now |

### New with the revision

| Change | How it landed |
|---|---|
| Sizes as shares | Built from `resolve()`; each measured within 1 mm |
| Depth no longer a size | Worked out from the layout; shown as information |
| Picks default first, switches start off (template) | Dual handles, pneumatic, painted steel, three straps; guards off |
| The caster bar swing in degrees | 90 lying back, 0 upright; measured from the arm |
| Named parts (agreed) | Every mesh named; valves name their wheel, the ratchet its strap |
| Outline points (agreed) | Bends and ends of every rail, handle, strap and the caster bar's cross tube |
| Casters under rule 6 (agreed) | The old caster step under rule 3 is gone; casters go up with the wheels |
| Bends at step 0 follow the recipe (agreed) | Curved, a right angle in three pieces; one piece is the floor going down |
| Rule 5 steps four, two, one bevel, hard (agreed) | The tire shoulders: two pieces as built, down to one bevel and hard, up to four |
| Markers print over a part (agreed) | `maker's label` on the top cross strap, valves on their wheel, the ratchet on the strap |

## What the spec could add

Suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Make the convertible's casters fit its wheels: a caster size that follows the wheel, a wheel range starting near 240 mm, or a pivot set further back | The spec |
| 2 | Say where the caster bar pivots against the top cross strap: both are "just below the bend" | The spec |
| 3 | Give the guards' end as an angle instead of "halfway down its back" | The spec |
| 4 | Say which tire deflates | Shared lists, damage shapes |
| 5 | Give the strap, ratchet and stair glide sizes | The spec |
| 6 | Give a grip's length and how round a pneumatic shoulder is | The tube frame recipe |

## Tool suggestions

1. The page never builds a switch on, so the wheel guards are only seen in `extra-shots.mjs`.
2. `resolve()` lists a variant's switches without saying they start off, so a build has to check each one itself.
3. `sheet-damaged.png` shows only the first damage; deflated needs the extra shots.
4. The summary line's "N in range" counts the first variant only.
5. The steps check's texel mask noticed a spun strip landing on other texels at a new side count. The caster faces had to move to the hub's round print.
