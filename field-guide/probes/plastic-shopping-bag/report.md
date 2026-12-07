# Probe: Plastic shopping bag, first round

- **Spec:** `library/docs/specs/plastic-shopping-bag.md`, status "draft 0.3, 2026-12-07", format 7 (the first round was on draft 0.2; see "Quick check on draft 0.3" at the end).
- **Spec commit:** none yet, the spec is new and not committed. Repo at `499a09b`. The shared lists, builder notes, map and template also have unsaved changes; the probe built from the working tree as it stands, with the soft lump recipe's new steps (handles, gusset, the fit rule, snagged, one closure) marked *(proposed)*. The probe tools were committed (cdddf5f), with changes in the working tree: fixed picks, holes at their flats, slides, a ground pivot, plural names like "notches", and switches a variant drops.
- **Why:** the first probe of the plastic shopping bag. It is the soft lump recipe's third object and its first bag with handles in place of a neck. The handles, gusset, fit rule, snagged state and one-closure rule are new, so this round also tests whether they are enough to build from, and the builder notes' new lines on soft lump states and thin film.
- **Built:** 2 variants × 4 states (filled, knotted, empty, snagged): 8 models. 20 pick builds (3 lumps and 2 handle options, each in all 4 states). Torn, snapped, shredded and melted on both variants. Each whole model at every step of its ladder. In `extra-shots.mjs`: full frames at 0.6 m (filled, empty, snagged), each state at 0.6 m, the mouth from above, the loops from the side (leaning in and standing), the snagged bag shredded and snapped, from above and from the side, the empty bag from low down, the lowest and highest steps, black film and blue film. Probed 2026-12-07.
- **Evidence:** `results.json`, `shots/`. To redo: `node field-guide/probes/tools/run.mjs plastic-shopping-bag`, then `node field-guide/probes/plastic-shopping-bag/extra-shots.mjs`.
- **Pages read** beyond the spec, shared lists, builder notes and map (parts 3, 5 and 6): the [soft lump](../../../library/docs/recipes/soft-lump.md) recipe page (the spec's recipe line) and the [template](../../../library/docs/specs/template.md). The recipe page links the filled trash bag and sandbag specs; the probe didn't need them.

## Result

Every size measures right on every whole model, and every step and damage keeps the texture layout. The filled and knotted bags read as shopping bags at arm's length. The snagged bag reads as a bag hanging by one handle, but not as caught on anything. The empty bag reads as a flat bag, not a crumpled wad.

| Check | Result | Measured |
|---|---|---|
| Triangles (small: 100 to 300) | pass | Filled 180, knotted 204 (+44 for the knot, counted apart), empty 152, snagged 120. Picks 152 to 208. Damaged: torn 181, snapped 182 to 184, shredded 126, melted 180 (top 600). |
| Texture (small: 512, one set) | pass | 512: a color picture and a normal map |
| Sizes within 1 mm | pass | Filled height, width and depth on the filled and knotted bags in every lump (slump at 0.6 and 1.15); handle length and width; on the empty bag, the flat length (handles included) and flat width; on the snagged bag, the bottom seal's length against the flat width |
| Pivot at base center, front +Z | pass, with a note | Standing and lying: the middle of the ground patch or footprint, base at y = 0. Snagged: the hold point, as map part 3 says, so the model hangs 534 mm below y = 0 and the front check fails (the bag trails toward +X, front at x = +149 mm). The tool doesn't know a hanging state. |
| One material | pass | One, plastic film, drawn from both sides |
| Readable at 0.6 m | pass, with notes | 705 px tall (filled). Boxy body, open mouth with its dark floor, crinkles, print and two handles read (`near-full-filled.png`). The handles read as flat flaps, not loops (finding 1). |
| At 10 m | pass | 42 px: a white box with a dark mouth |
| Damage keeps the texture layout | pass, 8 of 8 | No new texels. Torn uses the broken-edge spot (480 squares). |
| Picks | pass, 20 of 20 | Lumps and handles. On the empty and snagged bags they change nothing, as the spec says. |
| Named parts | pass, 36 of 36 | `body`, `handle 1`, `handle 2`, `handles` (the knot and ears), and markers `bottom seal` and `bag print`. The check lists `handle 1` as linked by its size first (tool suggestion 2). |
| Outline points | none (recipe) | A soft lump has none |
| Triangle steps | pass, 8 of 8 | See the ladder. No step goes the wrong way, loses a part or size, or uses a new texel. |
| Variants from sizes alone | pass | No variant known by name |
| Range ends | pass, 0 of 10 broken | |
| Range corners | pass, 0 of 32 broken | The fit rule's tightest corner has 1.0 to 1.5 mm to spare (finding 4) |

Shots: `hero-*` and `top-*` for every state of both variants, and `hero-standard-bag-<state>-<option>` for the picks; `hero-standard-bag-torn/snapped/shredded/melted.png`; `near.png`, `near-full-*.png`, `near-*.png`, `far-10m.png`; `mouth-from-above.png`, `loops-from-side.png`, `loops-standing-from-side.png`; `snagged-shredded.png`, `snagged-snapped.png`, `snagged-inside.png`, `snagged-side.png`, `empty-low.png`; `step-lowest.png`, `step-highest.png`; `tints-black-white.png`, `tints-blue-knotted.png`; `sheet.png`, `sheet-damaged.png`, `ends.png`, `texture.png`.

## What the numbers mean

**Sizes, standard bag:** flat width 292, flat length 533.2, gusset 165.0, handle length 139.7, handle width 73. Filled 255.9 tall, 277.4 wide, 189.7 deep. The small bag: 203 × 381, gusset 101.5, handles 120.8 × 50.8, filled 182.9 × 192.8 × 116.7.

**The film.** Up the front's middle, the full bag uses 333 mm of film from the bottom seal to the rim, against a 393.5 mm flat body. The 60 mm left over (15%) goes into crinkles: the texture is stretched evenly from seal to rim. Round the widest ring, the full bag uses 814 of the film's 914 mm.

**The handles.** Each layer of a loop is exactly the handle length. A loop rises about 104 mm above the rim and spans 172 mm front to back. Leaning in tips each loop until the two tops are 10 mm apart: 31° on the standard bag, 22° on the small one, 24° to 42° at the range ends.

**The ladder,** first variant:

| Step | What | Filled | Knotted | Snagged |
|---|---|---|---|---|
| −2 | body to 10 sides (rule 6) | 126 | 154 | 76 *under* |
| −1 | the smoothing ring goes; handle loops to 2 pieces (rule 2) | 148 | 180 | 88 *under* |
| **0** | as built: 12 sides, 6 rings (7 knotted, 5 snagged), loops of 3 pieces | **180** | **204** | **120** |
| +1 | body to 16 sides (rule 6) | 232 | 264 | 152 |
| +2 | a ring each side of the widest ring (rule 2) | 296 | 328 *over, skipped* | 216 |
| +3 | handle loops to 4 pieces (rule 2) | 304 *over, skipped* | 264, no change | 224 |

The empty bag is 152 at every step: no step changes a flat sheet. The knot (44) takes no steps.

**Damage:** torn splits the front right bottom corner over two bands of faces, with a flap hanging by one end. Snapped hangs the +X handle from its front root down the front. Shredded cuts the walls into strips hanging from the rim, keeps the ground band and the handles, and drops the contents' floor. Melted is 0.42 of the height with a spreading skirt and beaded holes, the −X handle standing.

## Range ends

Each ranged size at both ends, one at a time, the rest as the standard bag, filled. No problems at any end, and 176 to 180 triangles at each. The fit rule's margin is smallest at the low flat length with the high handle length and gusset.

## Guesses

The code marks each (`// guess 9`); step guesses are marked `// step guess:`.

| # | What the spec didn't say | The guess |
|---|---|---|
| 1 | Where the filled height ends | At the mouth's rim, the bottom of the mouth's cut; the handles rise above it |
| 2 | The boxy body's girth | A superellipse of power 4 (a box with round corners) |
| 3 | The first lump's rings | Ground patch 0.67, curl at 0.07, widest at 0.25, 0.6, the contents' ring at 0.88, the rim at 1 (width shares 0.67 to 1) |
| 4 | The knotted gather and neck | Rings at 0.82 (0.68), 0.93 (a third), 1 (a quarter); the neck 0.3 of the handle length to the pinch |
| 5 | The snagged bag's shape | Width from the flat width down to 0.88 at the mouth; depth up to half the filled depth at 0.45; the seal flat |
| 6 | Press out's bulges | Five pushes and flat spots, plus one sharp corner at the back left |
| 7 | The texture layout with gussets | Each half is half the film round (flat width + gusset), the bottom part of each half; spots for the mouth's floor, the knot and broken edges below |
| 8 | A loop's pieces | 3 a layer ("a few faces long") |
| 9 | Which way slump falls | The top half folds toward +X |
| 10 | The open mouth with handles | No folded-down rim; the contents' top is a dark dip 0.12 of the height below the rim, sinking 4% more at its middle |
| 11 | The knot and ears | A 6-sided knot 2.5 pinches tall; ears 0.35 of the handle length, 0.45 to 0.3 of its width, 25° out |
| 12 | Where a loop's roots sit | The outer edge rises from the side's middle (the gusset fold), the inner edge one handle width in, front and back |
| 13 | The tint words as colors | Placeholder shades |
| 14 | How white film shows its thinness; the shine | The single body film paler than the handles; roughness 0.5 |
| 15 | How far "leaning in" leans | Until the loops' tops are 10 mm apart, at most 60° |
| 16 | Which handle snaps and where it hangs | The +X handle, broken at its back root, hanging down the front, the rest lying on the ground |
| 17 | The empty bag's grid and ridges | 10 by 6, four ridges; the footprint stays the flat sizes |
| 18 | How the handles lie on the empty bag | Straight out at the corners, the front layer arched 16 mm over the back |
| 19 | How the snagged bag hangs | By the −X handle, turned 10° so the bottom trails toward +X; the held loop pinched to a quarter at the hold; the free loop leaning out 45°; the film runs straight up, the puff takes no length |
| 20 | Where torn splits | The front right bottom corner, from the curl past the widest ring |
| 21 | Shredded on a standing bag | Strips hanging from the rim, cut loose at the foot; ground band and handles kept; contents gone |
| 22 | The print's art | "THANK YOU" three times, one ink |
| 23 | Printed holes | Slits for shredded; beaded holes for melted |
| 24 | The crinkles | Many short, sharp creases at every angle, in the normal map |
| 25 | A fit test for the girth | Fails if the full bag's girth passes the film's by over 5% (never does) |

## What failed

Nothing failed for the spec's reasons. The front and pivot checks don't fit a hanging state (tool suggestion 1). What reads weakly:

1. **The handles read as flat flaps from the hero angle.** A loop's hole faces sideways (±X), so from the front each is a square ribbon. From the side it reads as a loop (`loops-from-side.png`). Leaning in and standing look much alike, since the loops meet after about 30°.
2. **The print sits low.** The band is placed on the flat face (shared lists, Labels), and a quarter of the flat body folds under the bottom, so the print runs from 11 to 173 mm up the 256 mm front. It still reads, but it nearly meets the ground.
3. **The empty bag reads as a flat bag, not a wad.** Ridges of 60 mm on a 533 mm sheet look nearly flat. The T-shirt outline reads well (`near-full-empty.png`).
4. **The fit rule only just holds.** At flat length 1.75, handle length 0.32 and gusset 0.6, the filled height and half the depth leave 1.0 mm (203 wide) to 1.5 mm (305 wide).
5. **The snagged bag doesn't read as caught.** Nothing shows the snag, and the half puff doesn't show from the front. It looks held up or floating (`near-full-snagged.png`).
6. **Press out barely shows** at 12 sides.
7. **On black film,** the dark floor and the inside wall hardly differ, and the crinkles look heavy (`tints-black-white.png`).

Not tested: torn and melted on the empty and snagged bags; snapped on the knotted bag (its handles are the knot); looks; real models.

## What the spec could add

| # | What the probe met | Suggestion | Goes to |
|---|---|---|---|
| 1 | "Leaning in" has no amount; tall loops meet at about 30° | Give an angle, or say "until they touch" | spec, Shape |
| 2 | The loop's shape and roots | Say the loop is an arc in the upright plane, its outer edge from the gusset fold, and about how tall it stands | soft lump recipe, Handles |
| 3 | Where the filled height ends | Say it runs to the mouth's rim | spec, sizes note |
| 4 | The print band lands low on a gusseted bag | Accept it, or place a soft bag's label on the filled body | shared lists, Labels |
| 5 | "The flat bag's proportions" can't hold with gussets | Say each half is half the film round | soft lump recipe, step 5 |
| 6 | "Wad" against "a low sheet from the flat sizes" | Say whether the footprint shrinks when crumpled, and how much | soft lump recipe, Empty, or spec |
| 7 | The snagged bag | Which handle, how far it trails, what "half puffed" is half of, whether the mouth is open, and a hint of the snag (a kinked or twisted handle top) | soft lump recipe, Snagged; spec |
| 8 | A piece a state makes, like the knot | Say it takes the state's name, or its parts' name (`handles`) | builder notes, Naming |
| 9 | No neck size for the knotted state | Give the gathered neck's length as a share of the handle length | soft lump recipe, Closure |
| 10 | The fit rule only just holds, and the slack has no home | Say where slack goes (crinkles spread evenly, or a slack band below the rim) | soft lump recipe, What the spec writes |
| 11 | The open mouth's rules for a neck don't fit handles | Say which apply (no folded rim; the floor's depth below the rim) | soft lump recipe, step 3 |
| 12 | Damage on each state | Say which damages go on the empty and snagged bags, and what shredded does on a filled bag (do the contents stay?) | spec, Goes together |
| 13 | "Single and stretched" white film | Say where it shows paler: the body, the bulges, above the contents | spec, Shape |

## Tool suggestions

1. **Hanging states:** the pivot and front checks expect the base at y = 0 and the front at x = 0. A snagged bag pivots at its hold (map part 3) and trails toward +X. The sheet view also puts it below the ground line.
2. **Named parts:** `handle 1` is found as a size's leading word ("handle length") before the part phrase "handles", so it is listed as linked only. Check part phrases (singular too) before sizes.
3. **Picks in every state:** the runner builds and shoots lump and handle picks on the empty and snagged bags, where the spec says they don't apply: 8 of 20 pick builds and shots repeat the bag as built.
4. **The judging-distance crop** (480 by 360) is smaller than a small object at 0.6 m (705 to 889 px tall). The extra shots took the full frame.
5. **Damage only on the first state:** the spec's "most of all on a snagged bag" needs extra shots.
6. **Shot names** take the whole state phrase, so files run to 150 characters.

The probe tools were committed (cdddf5f), with changes in the working tree: fixed picks, holes at their flats, slides, a ground pivot, plural names like "notches", and switches a variant drops.

## Quick check on draft 0.3 (2026-12-07)

Checked the spec manager's fixes on draft 0.3, 2026-12-07, spec not committed yet; spec read at `1c97930`, repo at `c66c9af`; the probe tools as committed (1c97930). Read again: the spec's prose, the soft lump recipe (handles, snagged, the empty wad, the gusset's texture halves), the builder notes (`knot` naming) and the shared lists' damage rows. No `-reference.md` file was read.

`plastic-shopping-bag: 8 models, range ends broken 0 of 12, triangles pass 8, 8 damaged, 16 pick builds (triangles pass 16), ranges broken 0 of 64, named parts pass 32 of 32, outline points none (recipe), triangle steps pass 8 of 8, 126 to 304 in 6 steps (5 in range), errors 0`

Every size measures within 1 mm on every whole model and pick. The filled height is 245.3 mm now (0.46). Draft 0.3 drops press out and leaning in: 16 pick builds, not 20. The named-parts check first failed `knot` 6 times (tool suggestion 1). The tools now take a word of a state's own phrase as a piece's name, as the builder notes say, and try part phrases before sizes, so the summary above, from the rerun, passes 32 of 32.

| Fix | Holds? | What was measured or seen |
|---|---|---|
| Splayed or standing handles: the hole shows from the hero angle | partly | Each loop is now an arch across its side. Its roots run from the panel's edge one handle width in. It narrows from 73 to 24.3 mm at its top and rises 100.3 mm (0.72 of the handle length; the spec says about 0.75). Splayed, the **−X** loop's hole shows clearly (`near-full-filled.png`), but the +X loop reads as a flat flap. A loop tipped out by 45° has its hole facing up and *in*, toward the mouth, not out. From the hero angle the +X hole is seen almost edge-on (about 82° off the camera's line). Tipped to 70°, the +X hole starts to show (`near-full-splayed-70.png`, not the spec's). Standing: both loops are flaps from the front, holes only from the side. |
| Snagged by the −X handle, half twist at the hold: reads as caught at 0.6 m | partly | Built as the spec says: −X handle, 20° lean, free loop splayed toward +X, upper half puffed to half the filled depth, lower half flat. It hangs 497 mm below the hold and reaches 400 mm toward +X. The crooked hang and the trailing loop read as hanging, more than in round 1 (`near-full-snagged-front.png`). The twist and the bend over the hold don't show: the cord is 9 mm across there. From the front the held handle is a wedge to a point (`snagged-hold.png`). From the side the free loop's hole shows (`near-full-snagged-side.png`). The open mouth doesn't read: the inside of empty white film is as bright as the outside. |
| Empty bag as a wad: crumpled, footprint shrinks | yes | 213.3 × 194.7 mm, highest ridge 97.3 mm: the recipe's 2/5 × 2/3 of the flat sizes and a third of the flat width, exactly. It reads as a crumpled heap, not a sheet. The loop lies open with its hole up, so the T-shirt cut shows (`near-full-empty.png`, `empty-low.png`). The "few layers" show only as one big folded flap. |
| Fit margin at the new 0.46 height | yes | The tightest corner is flat length 1.75, handle length 0.32, gusset 0.6. There, the filled height and half the filled depth leave 8.1 mm (flat width 203) to 12.2 mm (305) inside the flat body. Round 1 had 1.0 to 1.5 mm. The standard bag has 53.4 mm, the small bag 26.6. Ranges broken 0 of 64. |
| Knotted `neck`, and `knot` naming | yes | The neck measures 104.8 mm on the standard bag (0.75 of the handle length) and 90.6 on the small bag. At the range ends: 83.8 and 125.7, each within 1 mm, and the ears always have room. The pinch sits at a third of the neck; the ears reach its top. The pieces are named `neck` (passes, by its size) and `knot` (the builder notes' new line). The named-parts check doesn't know that line, so `knot` fails 6 of 32 (tool suggestion 1). |
| Damage by state, as Goes together lists | yes, built | Built on every state listed (the extras, `damage-by-state.json`). Triangles: knotted torn 205, shredded 204, melted 204 (each +44 knot); empty torn 122, snapped 114, shredded 122, melted 122; snagged torn 117, snapped 120, shredded 90. No new texels on any. Shredded keeps the lump and the floor on the filled and knotted bags; its slits show the dark contents and read well. Snapped on the snagged bag takes the free +X loop. Snapped on the wad takes the only loop that shows, so the T-shirt cut goes. Torn reads on the wad (dark gap below the loop's root) but only weakly on the white filled, knotted and snagged bags (a small sliver or flap). |
| The recipe's handles, snagged, empty wad, gusset halves: which guesses they settle | — | See below |

**Guesses settled:** 1 (the filled height ends at the rim), 7 (each gusseted half is half the film round), 9 (slump folds toward +X), 15 (leaning in: gone; splayed is about 45°), 6 (press out: the lump is dropped). **Narrowed:**
- 4: the neck's length and the pinch at a third are given; the gather's rings stay a guess.
- 5 and 19: the snagged bag's handle, lean, twist, puff and trailing loop are given. Left to guess: the ring shares, a 10 mm wire, the cord at 0.12 of the handle width, the half turn spread up the front leg, the front rim dropping a tenth of the body to open the mouth, and the free loop at 45°.
- 10: the floor is an eighth below the rim; the extra 4% at the middle stays a guess.
- 11: the ears reach the neck's top; the knot's size, the 25° lean and the ears' widths stay.
- 14: paler over the body's upper half; that half starts at 0.56 to 0.66 of the way from the seal to the rim, with a soft edge.
- 16: on the snagged bag the free +X handle snaps; on the filled bag the +X handle is still a guess.

**Replaced:**
- 12 (roots), by guess 26.
- 17 (empty grid), by 28.
- 18 (handles on the empty bag), by 29.
- 21 (shredded), by 30.

| # | What the spec didn't say | The guess |
|---|---|---|
| 26 | Where "the side's corner" is on a filled bag | The panel's edge, half the flat width along the rim from the front's middle. The root's inner edge is one handle width straight across from it. |
| 27 | How the loop narrows | Evenly along each leg, to a third at the top |
| 28 | The wad's shape | A heap of 5 rings and a peak a little toward −X, each point pushed in or out in turn for sharp creases, and one folded flap over the front left |
| 29 | Where the loop pokes out of the wad | At the +X end, toward the front, roots tucked into the side a third of the handle length apart, lying open with its hole up; the other handle is inside |
| 30 | Shredded that keeps the lump | Every third column of faces between the ground band and the rim's band splits into a slit, and two more faces open as holes, with the dark contents 0.94 of the way out behind them |
| 31 | Damage on the wad | Torn: the +X end's two lowest bands, under the loop's root. Shredded: slits and a hole in the middle bands. The dark gap is the heap at 0.85. Melted: 0.42 of the height with a skirt, the loop lying out. Snapped: the loop gone, a stub of a fifth of the handle length at each root. |
| 32 | Torn on the snagged bag | A flap of the front layer at the +X bottom corner, peeled out and down |

**What still fails or reads weakly:**
1. **The +X loop's hole doesn't show from the hero angle** when splayed 45°. The geometry rules it out: tipping a loop out turns its hole toward the mouth. Only the far (−X) loop shows its hole.
2. **The snag's sign doesn't show at 0.6 m.** The twist and bend sit on a 9 mm cord. What reads is a bag hanging crooked from a point.
3. **The snagged bag's open mouth doesn't read:** thin film is one face, drawn from both sides, so its inside is as bright as its outside.
4. **Torn reads weakly on white film** where nothing dark shows behind the split (filled, knotted and snagged bags).
5. **Snapped on the wad** removes the only loop that shows, so the T-shirt cut is lost.
6. The pivot and front checks don't fit the hanging bag (as in round 1). The wad's loose loop moves the tool's pivot 46 mm off the wad's middle (tool suggestion 2).

Not tested: looks, real models, tints beyond the first round's two shots (remade on this build).

**What the spec could add**

| # | What the probe met | Suggestion | Goes to |
|---|---|---|---|
| 1 | A loop tipped out 45° has its hole facing up and in; the +X hole is edge-on from the hero angle | Say the −X loop's hole is the one that shows, or tip the loops about 70° so both show | spec, Shape (Splayed) |
| 2 | The twist and bend at the hold are too small to see at 0.6 m | Give the twisted part a size that shows (the handle's full width twisting below the hold), or say a scene's twig or wire shows the snag | spec, Shape (Snagged); soft lump recipe, Snagged |
| 3 | An empty bag's open mouth looks closed, since its inside is as bright as its outside | Say whether the inside of an open, empty bag gets a darker shade (inside faces with a spot of their own) | builder notes, Thin film; soft lump recipe, Snagged |
| 4 | Torn barely shows on white film with nothing dark behind | Give the split a size and gape, or say the gap shows a dark inside | spec, Goes together; shared lists, Torn |
| 5 | Snapped on the wad can only take the loop that shows, losing the T-shirt cut | Say which loop snaps on the empty bag, or drop snapped there (shared lists: a damage only if it changes how the object reads) | spec, Goes together |
| 6 | Where the side's corner is on a filled bag (guess 26) | Say the root starts at the front panel's edge, half the flat width from the middle | soft lump recipe, Handles |
| 7 | "Folded over itself in a few layers" shows only as one flap | Say how many folds show and how (a fold edge standing out) | soft lump recipe, Empty |

**Tool suggestions**
1. **Named parts:** the builder notes now name a piece a state makes for what it is (`knot`). The check should accept it, for example by reading a state's phrase.
2. **Pivot of a lying bag with a loose handle:** map part 3 keeps loose handles out of the outline, but `pivotBox` counts the wad's loop. That moves the pivot 46 mm on the standard bag and 40 mm on the small one.
3. **Hanging states:** still pivot at the hold and trail toward +X; the pivot and front checks don't fit them (round 1, suggestion 1).
4. **Range ends** build only the first state. The `neck` size only acts on the knotted bag, so its ends were checked in the extra shots.
5. **Damage only on the first state:** the spec's Goes together now lists damage by state. The runner could build every state it lists, or `damages` could name its states. The extras did it here (`damage-by-state.json`).
6. **Picks** are still built on the empty and snagged bags, where they don't apply: 8 of 16 pick builds repeat the bag as built.
