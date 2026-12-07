# Probe: Plastic shopping bag, first round

- **Spec:** `library/docs/specs/plastic-shopping-bag.md`, status "draft 0.2, 2026-12-07", format 7.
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
