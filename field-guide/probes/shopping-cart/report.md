# Probe: Shopping cart, second round

- **Spec:** `library/docs/specs/shopping-cart.md`, status "draft 0.3, 2026-12-05", format 7
- **Spec commit:** `f19dff8`, repo at `44fd547`. The spec, shared lists, map and template had no unsaved changes. The probe tools had this round's own changes, not yet committed: `skip` for steps up that would pass the top, `rangeOf` taking a variant's own share and range, and the named parts check taking a size's whole name.
- **Why:** a re-probe on the current draft. The first round was built from draft 0.2 (format 5); the spec has since grown shares, angles for the gate and seat, the side tubes' path and a nesting line, and the probes and library agreed named parts, outline points and triangle steps.
- **Built:** 4 variants × seat folded and seat open (8 models), 12 pick builds, and "bent" and "snapped" on all 4. Each whole model at every step of its ladder. A row of nested carts and a two-cart clash test in `extra.mjs`. Probed 2026-12-06.
- **Evidence:** `results.json`, `extra.json` (nesting), `shots/`. To redo: `node field-guide/probes/tools/run.mjs shopping-cart`, then `node field-guide/probes/shopping-cart/extra.mjs`.
- **Pages read** beyond the spec, shared lists and map (parts 3 and 6): the [tube frame](../../../library/docs/recipes/tube-frame.md) recipe page (the spec's recipe line) and the [template](../../../library/docs/specs/template.md). The recipe settles the bends, the grip, the caster's shape, the panels, the wire spacing and the texture layout.
- **Earlier round:** [report-1.md](report-1.md). Its screenshots are in git history.

## Result

One cart builds clean. Carts still can't nest: a level rim, the gate's hinge and the shared caster's plate get in the way.

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500) | pass | 1,382; 1,394 with the coin lock. Bent 1,408 to 1,420, snapped 1,250 to 1,262. |
| Texture (medium: 1024, one set) | pass | One 1024 texture; a solid and a see-through material, as the shared lists allow for wire |
| Sizes within 1 mm | pass | Every size on every model and pick build. The wire is read from the texture. |
| Pivot at base center, front +Z | pass | Base at y = 0, centered; the basket's front faces +Z |
| Readable at 2 m | pass | 696 px tall at the spec's hero angle (turn 160, tilt 30). Handle, gate frame, seat, ad panel and the narrowing basket read. |
| At 10 m | pass | 137 px: the frame, the red handle and seat, the wire as a haze |
| Damage keeps the texture layout | pass | All 8 damaged models use no new texel |
| Picks | pass, 12 of 12 | Both caster wheels, both finishes, both ad panel places |
| Named parts | pass, 28 of 28 | `side tube 1` and `2`, `base front`, `handle`, `handle grip`, `basket edges`, `basket`, `back gate`, `child seat`, `ad panel`, `corner bumper 1` and `2`, `caster 1` to `4`, the printed `leg holes 1` and `2`, and the European's `coin lock` |
| Outline points | pass, 8 of 8 | 26 points on each model, every one draggable |
| Triangle steps | pass, 8 of 8 | No step goes the wrong way, loses a part or size, or uses a new texel. Both up steps pass the top and are skipped. |
| Range ends | fail, 3 of 16 | The ad panel under the handle, plus 4 nesting problems at every end (finding 1) |
| Range corners | fail, 256 of 256 | Every corner has the three nesting clashes of finding 1. The one-cart checks pass at every corner. |

Shots: `hero-*` and `top-*` for every variant and state at the spec's hero angle; `hero-*-<pick>` for the picks; `hero-standard-cart-bent.png`, `hero-standard-cart-snapped.png`; `side.png`, `near-whole.png`, `rack-on.png`; `nested-side.png` and `nested-back.png` (three carts, rack on, gates swung); `sheet.png`, `sheet-spaced.png`, `sheet-damaged.png`, `ends.png`, `near.png`, `far-10m.png`, `texture.png`.

## What the numbers mean

**The frame stands now.** Each side tube runs along the bottom over the casters and turns up above the back casters into an upright, as the layout says (`side.png`). The basket hangs from the uprights with nothing under its front.

**Where the triangles go.** Casters 576 (wheels 384, forks 192), rim wire 216, back gate 192, side tubes 136, corner wires 80, brackets 48, bumpers 40, the rest 94. The wire panels are flat faces with the grid in the texture.

**The ladder** on the US carts:

| Step | What | Triangles |
|---|---|---|
| −3 | the caster wheels' bevel goes hard (rule 5) | 926 |
| −2 | each bend to one piece (rule 2) | 1,118 |
| −1 | the coin lock into the texture (rule 1): nothing here | 1,382 |
| **0** | as built: casters 12 sides, a 4 mm bevel, bends by the recipe | **1,382** |
| +1 | casters to 16 sides (rule 6) | 1,510, *over*, skipped |
| +2 | a ring each side of each bend's middle (rule 2) | 1,622, *over*, skipped |

The European trolley: 926, 1,118, 1,382 (lock printed over the handle), **1,394**, then 1,522 and 1,634, both *over* and skipped. So no cart can go up a step.

**Nesting room per nest step**, from `extra.json`. The tube is 25 on every variant:

| Variant | Nest step | Runs close in (middle to middle) | Sides close in | Floor and rack rise |
|---|---|---|---|---|
| standard | 252 | 46 | 20 | 19 |
| compact | 212 | 37 | 17 | 18 |
| large | 265 | 47 | 21 | 21 |
| European | 265 | 48 | 21 | 20 |

## Range ends

Each ranged size at both ends, one at a time, the rest as the standard cart. At every end the cart also has the three standing nesting clashes of finding 1, and the ad panel's 4 mm.

| Size | Low | High |
|---|---|---|
| length | 800: fine | 1,100: fine |
| width | 450: fine | 620: ad panel hits the next rim by 10 mm |
| height | 950: ad panel 11 mm | 1,110: fine |
| handle width | 550: fine | 637: fine |
| tube | 19: fine | 32: ad panel 13 mm |
| wire | 4: fine | 7: fine |
| rim wire | 7: fine | 10: fine |
| gate swing | 95: fine | 105: fine (an angle; shown only in the nested row) |

Every end is 1,382 triangles.

## Guesses

Numbers carry over from the first round where the subject is the same; settled ones are gone. The code marks each (`// guess 9`); step guesses are marked `// step guess:`.

| # | What the spec didn't say | The guess |
|---|---|---|
| 4 | Where along the uprights the basket's back sits | Its outside 10 mm in front of the uprights, hanging straight down |
| 4a | The basket's brackets | Flat bars at the rim and floor, from each upright to the back corner |
| 7 | How far "just" is | 10 mm |
| 9 | Where the handle's ends and grip go | Ends flush with the uprights' outsides; the grip between the uprights |
| 11 | What the wheelbase measures | Axle to axle; the back casters fixed under the bends |
| 13 | The caster's plate and fork | 5 mm plates, a round bearing under a swivel's plate, a 4 mm bevel on the wheel |
| 14 | Bumpers "just past the front caster wheels": the top plate reaches further forward than the trailing wheel | 5 mm past the plate |
| 15 | Caster sides as built | The class's lowest, 12 (the recipe's too) |
| 22 | The rack's ends | From two tubes plus 10 mm in front of the back bend to 10 mm behind the front wheels |
| 23 | The seat flap's thickness and width | 12 mm; 90% of the gate's inside width, on its inside face |
| 23a | The leg holes' size and place | Each a quarter of the gate wide, 100 mm tall, from 10 mm over the hinge |
| 25 | The ad panel's thickness | 8 mm |
| 25a | Where the ad panel sits | On the handle, hanging just under the bar's middle; on the basket front, 30 mm under the rim |
| 26 | Where the coin lock sits on the handle | On the bar's front, toward the basket, centered on the bar's height |
| 27 | How bent and snapped go, and the hero side | The hero side is +X. Bent kinks the upright outward 30° halfway up the basket; snapped takes the +X back caster. |
| 29 | How the finish looks on one material | Only the shine changes |
| 30 | Tint shades and ad art | Placeholders; "PROBE" on the ad panel |
| 31 | Where "at the back" the width is measured: the corner is a bend | At the runs' height; the corner point moves out until the curved tube reaches the width |

Step guesses: the 80 mm coin lock is a small part for rule 1. A bend piece turns 30° at most. With more sides, the caster wheel's face print shrinks to fit inside the one as built.

## What failed

1. **Carts can't nest yet.** The two-cart test (`extra.json`) finds 9 pairs of parts crossing, for three reasons:
   - **The rims are level.** The next basket's front rim meets this basket's back rim wire, where the gate hangs, at the same height.
   - **The gate turns about the rim wire.** However far it swings, near its hinge it stays below the next basket's rim, so it can't "rest above its rim" there (`nested-side.png`).
   - **The shared caster's top plate is 89 mm wide** (0.7 of 127). The runs close in only 46 mm per nest step, so the next cart's front plates and forks meet this cart's bottom runs. This cart's back forks also meet the next cart's runs.
2. **The spec's own nesting rule isn't met by its shares.** "More than a tube's thickness over one nest step": the sides close in about 20 mm and the floor and rack rise about 19 mm, against a 25 mm tube. They still clear here, because wire is thin.
3. **The ad panel under the handle reaches 4 mm below the rim** (guess 25a), so the next basket hits it.

Smaller points:
- The folded seat flap (0.3 of the basket length, 239 mm) is longer than the hinge drop (211 mm), so it stands 28 mm above the rim. That is 35 on the European, 22 on the large cart, and level on the compact.
- The shared caster plates reach 33 mm past the width each side: 646 mm overall against a width of 579.
- The European's coin lock, half as tall as wide, stands 5 mm above the grip. The height is to the grip, so it passes.
- The bottom rack is a switch and starts off, so the shared page never builds it. `rack-on.png` and the nested row show it. Its own nesting fits: it rises 19 mm a step against an 8 mm rim wire, and clears the next base and this floor.

Not tested: crushed from the side, flattened, melted; a cart with no casters or no seat; looks; normal maps.

## Since the first probe

### Old guesses

| Old # | About | Now |
|---|---|---|
| 1, 2 | What holds the back; the side tubes' path | **Settled:** bottom runs turning up into uprights over the back casters |
| 3 | "Front taper" | **Settled:** now "front width" |
| 4 | Basket sizes, floor slope | **Mostly:** outside the rim wire, depth at the back, the floor rising. Its place on the uprights is open (4, 4a). |
| 5, 6, 8 | What width, length and height reach to | **Settled** in the sizes line. Width at a bend is open (31). |
| 7 | "Just" | **Open** (7) |
| 9 | Grip | **Mostly:** a fifth thicker (recipe). Its ends are open (9). |
| 10 | How the base narrows | **Settled:** base front width |
| 11 | Wheelbase | **Mostly:** a share. Axle to axle is open (11). |
| 12 | Base height | **Settled:** on the casters' top plates (recipe) |
| 13 | The caster | **Mostly** by the recipe: width, height, plate, trail. Thickness open (13). |
| 14 | Bumpers | **Mostly:** no wider than the tube, just past the front wheels (14) |
| 15 | Caster sides | **Partly:** a main round part (agreed); built at the lowest (15) |
| 16 | Bends | **Settled** by the recipe |
| 17 | Which variant has the coin lock | **Settled:** the European's block |
| 18, 19, 21 | Panels, wire spacing, texture | **Settled** by the recipe |
| 20 | The gate's frame | **Settled:** its own rim wire frame |
| 22 | The rack | **Mostly:** a layout line, now a switch (22) |
| 23, 24 | Seat and leg holes | **Mostly:** sizes, swing and states (23, 23a) |
| 25, 26 | Ad panel, coin lock | **Mostly:** a pick and sizes (25, 25a, 26) |
| 27, 28 | Bent, snapped | **Mostly** in Goes together; the hero side is open (27) |
| 29, 30 | Finish, tints | **Partly:** tints have defaults (29, 30) |

### Old failures

| Old # | Failure | Now |
|---|---|---|
| 1 | Nesting can't be built | **Partly:** the spec describes it. Base, rack and basket sides now nest, but the rims, the gate and the casters still clash (finding 1). |
| 2 | The back gate doesn't read | **Fixed:** its own frame, seen from the hero angle |
| 3 | The narrow front barely reads | **Fixed** by the stored hero angle from behind |
| 4 | The back of the frame hangs in the air | **Fixed:** the uprights stand on the back casters |
| 5 | Variants need names | **Fixed:** the coin lock is in the European's block; the names lost their capacities |
| 6 | Range corners | **Changed:** every one-cart check passes; every corner fails only on nesting |
| 7 | The rack doesn't read | **Partly:** a switch now; it reads from the side (`nested-side.png`) |
| 8 | Tires look like metal | **Still** one shine (29) |

### New with the revision

| Change | How it landed |
|---|---|
| Sizes as shares | Built from `resolve()`; each measured within 1 mm |
| Gate and seat swings in degrees | The seat measured at 90° open; the gate swung only in the nested row (`nested` option) |
| Nesting line and nest step | `fits()` reports each clash; `extra.mjs` builds a row and tests real triangles |
| Bottom rack a switch, ad panel a pick | Rack off unless switched on; ad panel by the pick |
| Named parts (agreed) | Every mesh named; the leg holes printed with markers on the back gate |
| Outline points (agreed) | Bends and ends of the side tubes, base front, handle, rim wire, corner wires, gate frame and rack |
| Casters under rule 6 (agreed) | Main round parts, going up with no rule 3 step |
| Bends at step 0 follow the recipe (agreed) | Curved; one piece is the floor going down |
| Rule 5 steps (agreed) | The caster wheel's one bevel goes hard |
| Markers print over a part (agreed) | `coin lock` on the handle at rule 1; `leg holes` on the back gate |

## What the spec could add

Suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Let the rim fall toward the front, or make the back's top wire the gate's own, so the next basket's rim passes under the hinge | The spec |
| 2 | Put the gate's hinge where the swung gate can rest above the next rim, or say what it rests on | The spec |
| 3 | Make the casters fit the nest: runs that close in more than the shared caster's plate, or a narrower plate for carts | The spec, or shared lists' caster |
| 4 | Match "more than a tube's thickness" to the shares (front width, floor rise, nest step), or say "more than a rim wire" | The spec |
| 5 | Tie the seat flap's depth to the hinge drop, so it folds below the rim | The spec |
| 6 | Say where the ad panel hangs on the handle, clear of the next basket | The spec |
| 7 | Say where "at the back" the width is measured, since it is a bend, and that the caster plates reach past it | The spec |
| 8 | Say "just past the front caster plates", not the wheels | The spec |
| 9 | Say whether the coin lock may stand above the grip | The spec |
| 10 | Say whether carts nest without the rack (they do here) | The spec |
| 11 | A medium cart as built at 1,382 has no up step under 1,500 | Shared lists, triangle steps |

## Tool suggestions

1. The page never builds a switch on, so the bottom rack is only checked in `extra.mjs`.
2. `fits()` gets sizes only, not picks. The ad panel's place is a pick, so the build spots the European by its coin lock's size.
3. No shared tool places a nested row or checks two models against each other; `extra.mjs` does both.
4. `resolve()` lists a variant's switches without saying they start off.
5. The summary line's "N in range" counts the first variant only.
