# Probe: Wood pallet, first round

- **Spec:** `library/docs/specs/wood-pallet.md`, status "draft 0.4, 2026-12-07", format 7 (the first round was on draft 0.2; see "Quick check on draft 0.3" and "Quick check on draft 0.4" at the end).
- **Spec commit:** none yet, the spec is new and not committed. Repo at `253aa54`. The probe built from the working tree as it stands; the shared lists, map and template were also uncommitted in the working tree. The probe tools were committed (cdddf5f).
- **Why:** the first probe of the wood pallet, and the first object on the new [boards](../../../library/docs/recipes/boards.md) recipe, which is proposed as a whole. The main test is whether that page is enough to build both pallets from.
- **Built:** 2 variants (GMA 48 by 40 stringer pallet, EUR 1200 by 800 block pallet), one state each ("whole"), 4 pick builds (seven and five top boards; bare and painted), and snapped, cracked and burned on both (6 damaged). Each whole model at every step of its ladder. Probed 2026-12-07.
- **Evidence:** `results.json`, `shots/`. To redo: `node field-guide/probes/tools/run.mjs wood-pallet`, then `node field-guide/probes/wood-pallet/extra-shots.mjs`.
- **Pages read** beyond the spec, shared lists, builder notes and map (parts 5 and 6): the [boards](../../../library/docs/recipes/boards.md) recipe page (the spec's recipe line) and the [template](../../../library/docs/specs/template.md). No other spec is named.

## Result

Both pallets build cleanly from their sizes, and both read as pallets at 2 m. The one failure is the width at the length's low end.

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500) | pass, both under | GMA 276, EUR 244. Damaged: snapped 304 and 272, cracked 276 and 244, burned 844 and 556 (top 3,000). |
| Texture (medium: 1024, one set) | pass | One 1024 texture, one material ("wood") |
| Sizes within 1 mm | pass | Every size on both variants and all 4 pick builds. GMA: length, width, board thickness, board width, lead board width, stringer thickness and height, bottom middle (457.13), notch depth (38.27). EUR: length, width, board thickness, board width, lead board width, block height. |
| Pivot at base center, front +Z | pass | Base at y = 0, centered. The front point lands on the front stringer's outer face (GMA) or the front middle block's (EUR). |
| Readable at 2 m | pass | 402 px tall (GMA). The two decks, the dark gaps, the front stringer's notches and the EUR's three front blocks all read. |
| At 10 m | pass | 74 px (GMA), 66 px (EUR): a slatted platform; the notches and blocks still show as gaps in the side |
| Damage keeps the texture layout | pass, 6 of 6 | No damaged model uses a texel outside the whole model's, apart from the spot kept for broken edges |
| Picks | pass, 4 of 4 | Seven top boards (GMA), five (EUR), bare, painted (blue) |
| Named parts | pass, 12 of 12 | `stringers N`, `top deck N`, `bottom deck N`, `blocks N`, and markers `notches N`, `corner chamfers N`, `brand marks N` |
| Outline points | none (recipe) | Neither map part 6 nor the boards page names points for boards |
| Triangle steps | pass, 2 of 2 | Every step keeps the parts, the sizes and the texture layout |
| Variants from sizes alone | pass | The code reads the recipe's `nailed to`, never a variant's name |
| Range corners | pass, 0 of 512 broken | Gaps, notch room and the bottom middle at every corner, at both top board counts |
| Range ends | fail, 1 of 18 | Length at its low end (914): the width anchor, 1016, is then more than the length, past its own range end |

Shots:
- `hero-*` and `top-*` for both variants.
- `hero-gma-48-by-40-whole-{seven,bare,painted}.png` and `hero-eur-1200-by-800-whole-five.png` for the picks.
- `hero-<variant>-{snapped,cracked,burned}.png` for the damages.
- `end-*.png` (looking through from the end), `low-front-*.png` (notches and blocks), `stamp-*.png` (the switch on).
- `step-{-1,1,2}-gma-48-by-40.png` for the ladder.
- `near.png`, `near-eur-1200-by-800.png`, `far-10m*.png`, `sheet.png`, `sheet-damaged.png`, `ends.png`, `texture.png`.

## What the numbers mean

**Where the triangles go (GMA, 276).**
- Each notched stringer is 44: one outline with two notches, pushed out.
- Each of the 12 deck boards is 12.

**Where the triangles go (EUR, 244).**
- Each block is 8: its top and bottom are pressed flat, so they are left out (recipe step 5).
- Each stringer board is 12.
- Each plain top board is 12, and each chamfered top lead board 20.
- Each chamfered bottom board is 20.

Both pallets sit under the 300 floor. The spec expects that: "a pallet is boxes".

**The ladder.** The boards recipe's own steps (step 9). They have no number in the builder notes' list, so `rule` reads "boards 9".

| Step | What | GMA | EUR |
|---|---|---|---|
| −1 | the bottom deck's undersides drop | 266 *under* | 238 *under* |
| **0** | as built: square-cut boards | **276** *under* | **244** *under* |
| +1 | the top deck's top edges take a 3 mm bevel | 332 | 292 *under* |
| +2 | splinters: each top board's end cut into four teeth | 752 | 592 |

The splinters step is a big jump: the teeth add many small faces on every board end. Nothing is over the top or skipped.

**Gaps as built.**
- GMA: about 57 mm between top boards, 95 mm between the middle bottom boards. The notches are 229 mm long, 38 mm deep.
- EUR: 41 mm between top boards.
- At the range corners, the smallest top gap is about 17 mm (length 914, lead boards 152, boards 102, seven boards), above the 6 mm the shared lists' thin-part rule would print instead of modeling.

**Texture.**
- The top half holds a strip for each top board, at about 1 mm per texel along the board.
- Everything else is packed into the bottom half, at about 4 mm per texel.
- A quarter of the bottom half is left empty by the simple row packing.
- A tall strip at its right is kept for broken edges.

## Range ends

Each ranged size at both ends, the rest as the GMA has them. Every end builds, measures within 1 mm and fits, except:

| Size | Low | High |
|---|---|---|
| length | 914: the width anchor (1016) is more than the length, outside the width's range end "length" | 1,219: fine |
| everything else | fine | fine |

Every end is 276 triangles.

## Was the boards recipe enough?

Step by step:

| Step | Enough? | What I had to add |
|---|---|---|
| What the spec writes | Mostly | Layout lines are prose ("lead boards at both long edges and down the middle"). Each `nailed to` arrangement had to be hand-coded from them. |
| 1. Boards | Yes | Boxes, sharp edges, chamfers only where named. The EUR's bottom chamfer has no size (guess 7). |
| 2. Layout | Yes | Ground up, touching, flush. "Spread evenly" is defined. "The outer two at its ends" needed reading (guess 2). |
| 3. Cuts | Yes for how | The notch's shape isn't given, only its length and depth (guess 3). |
| 4. Nails | Mostly | Size and count are given; where across the board isn't (guess 4). It also doesn't say which faces show the heads (top deck top, bottom deck underside). |
| 5. Hidden faces | Partly | Only a face pressed flat all over is clear. A face pressed in part, like every deck underside over the stringers, isn't (guess 1). |
| 6. Shading | Partly | "From the model's seed": no seed is defined (guess 10). Nothing makes the gaps dark, which must-have 1 asks for (guess 11). |
| 7. Texture layout | Partly | The top half is clear. How the rest is packed and scaled, and where end grain and the broken spot go, isn't (guesses 9, 14). |
| 8. Damage | Partly | Each damage's kind is clear. Which board, how far a jag reaches, hang or gone, and where a fire starts aren't (guesses 12, 13). |
| 9. Triangles | Mostly | It names the three steps, but not the bevel size, the tooth count and depth, or their order. |
| Defaults | Yes | Nail size, nails per joint, shade range and edges were all used. |

Board ends: square-cut, from the recipe. Grain: along each board's length, from the recipe. A block's grain isn't covered (guess 8).

## Guesses

The code marks each one (`// guess 7`); step guesses are marked `// step guess:`.

| # | What the spec or recipe didn't say | The guess |
|---|---|---|
| 1 | Is a face pressed flat only in part left out? | No: only a face pressed all over goes (the EUR blocks' tops and bottoms). The rest is kept whole, not cut round the joint. |
| 2 | "the outer two at its ends" | The outer middle bottom boards' outer edges sit at the bottom middle's ends |
| 3 | The notch's shape | A plain rectangle with square top corners |
| 4 | Where nails sit across a board, and on which faces | At (i + 0.5) / count of the board's width, on the middle of the crossing. On the top deck's top faces and the bottom deck's undersides. |
| 5 | The stamp's "width" side, and the EUR's "outer stringer" | Counted from the left as you face the face. On the EUR, the end stringer boards' 22 mm outer edges. |
| 6 | The stringer boards' thickness (EUR) | The board thickness, 22 mm |
| 7 | The EUR bottom boards' top chamfer | 6 mm |
| 8 | A block's grain | Along its longest side |
| 9 | Texture spots | Every face its own spot, so each board can take its own shade. The top strips span the sheet's whole width, so they stretch along the board. The rest is packed in rows at one scale, with 2-texel gaps. |
| 10 | The model's seed, and how neighbors differ | A fixed seed, 7. Neighbors in a row alternate lighter and darker, by 0.03 to 0.1. |
| 11 | What makes the gaps dark | Faces inside the pallet (stringer tops, the decks' inner sides and undersides) printed at 0.62 |
| 12 | Snapped and cracked | Snapped: the second top board from the hero side breaks at the middle support. The part toward the hero is gone; four teeth reach 12 to 38 mm past the break. Cracked: three cracks on the first, middle and last top boards, 40% of the length, through the first row of nails. |
| 13 | Burned | The fire starts at the top deck's front right corner and reaches 0.75 m. The nearest top board is gone. Deck edges are eaten in by up to a third of their width times the heat, the bottom deck at 0.6 of it. Stringers, blocks and the EUR bottom boards only char. |
| 14 | Where the broken spot goes | A tall strip at the right of the bottom half |
| 15 | Markers for cut details | The notches and corner chamfers get markers, though they are cuts, not print, so a click can find them |
| 16 | What the color words look like | Placeholder shades for pale yellow, tan and blue |

Step guesses:
- The bevel is 3 mm.
- Splinters are four teeth per end, with gaps 6 to 14 mm deep.
- The bevel comes before the splinters, as the recipe lists them.

## What failed

1. **Width against length at the length's low end.** The width's range ends at "length", but its anchor stays at 1016 while the length moves alone down to 914. The model still builds, but the deck boards would then be longer than the stringers, which the spec's words "length along the stringers" rule out.

Smaller points:
- **The splinters step costs a lot:** +420 triangles on the GMA, against +56 for the bevel. The order still holds, and both stay in range.
- **The bottom half of the texture is crowded and leaves a quarter empty.** At about 4 mm per texel, the stamp and the nail heads under the deck are a few texels across.
- **Burned reads as charred rather than burned through.** The gone board and eaten edges show, but in the hero shot the char sits mostly on the far corner.

Not tested: normal maps (nail dimples, worn edges), looks (weathered gray), a stack or a lean, a snapped stringer or block.

## What the spec could add

| # | What the probe met | Suggestion | Goes to |
|---|---|---|---|
| 1 | Width over length at the length's low end | Write width as a share of length, or say a slider on length pulls width down with it | Spec |
| 2 | The EUR's "outer stringer" for the stamp is a 22 mm edge, and the prose says its marks already include one | Drop the stamp on the EUR with `without`, or say where it goes on a block pallet | Spec |
| 3 | The stringer boards' thickness (EUR) | Give it, or say it is the board thickness | Spec |
| 4 | The bottom boards' chamfer size (EUR) | Give it in the layout phrase | Spec |
| 5 | The notch's shape | Say: a rectangle, or with sloped or rounded ends | Spec |
| 6 | Painted takes blue only in the prose | Fine as it is; or tie the tint to the finish in the block | Spec |
| 7 | The EUR fixes five top boards, but the pick also offers seven | Fix the pick on the EUR, or say what seven looks like there | Spec |
| 8 | Snapped: hang or gone; which board | Name the board, or let the recipe pick; say hang or gone | Spec or recipe |
| 9 | A dark-gap rule (must-have 1) | Say how the gaps read dark: inner faces printed darker, or ambient occlusion | Recipe |
| 10 | Texture layout scale and packing | Say how the bottom half is packed and at what scale, where end grain goes, and where the broken spot sits | Recipe |
| 11 | Partly pressed faces | Say whether a face pressed in part is cut round the joint or kept whole | Recipe |
| 12 | A seed | Define the model's seed, or say neighbors alternate | Recipe or builder notes |
| 13 | A block's grain | Say which way it runs | Recipe |
| 14 | Step sizes | The bevel size, the tooth count and depth; maybe splinters on the lead boards only, so the step doesn't jump | Recipe |
| 15 | Damage numbers | How far a snapped board's teeth reach; where a fire starts and how far it reaches | Recipe or shared lists |
| 16 | Plural layout line names | `stringers 1` and `blocks 3` read oddly. Say whether a row's pieces take the singular. | Recipe or builder notes |
| 17 | Markers for cuts | Notches and chamfers have no piece of their own. Say whether a cut gets a marker, so a click finds its size. | Builder notes |
| 18 | Outline points | None are named for boards. Natural candidates: the stringer ends, the notches' edges, the deck's edge lines. | Map part 6 or recipe |
| 19 | Fixed-detail sizes | The notch's 12 mm and the chamfer's 17 mm were read from phrase words. Fine, but a builder has to parse them. | Template |

## Tool suggestions

- The outline points check treats every recipe outside spun profile, tube frame and panel box as having none, by name. A new recipe that names points will need adding to that list.
- `resolve()` lists every switch as on. The template says a switch starts off, so each build has to read the `switches` option itself.
- The texture shot is the first variant only; a second one for a second recipe choice (the EUR's) would help.
- The range ends test doesn't clamp a size whose range end names the moved size (width up to length), as the corners test does.

## Quick check on draft 0.3 (2026-12-07)

Rebuilt on draft 0.3 (spec not committed yet), repo at `499a09b`, with the probe tools as in the working tree (fixed picks, holes at flats, slides; not committed). Checked: width as a share of length, the notch's flat top and rounded corners, the EUR's fixed five top boards, the filled-in boards recipe, and the builder notes' numbered row names and cut markers. New shots: `near-2m-gma-48-by-40.png`, `near-2m-eur-1200-by-800.png` (both pallets at 2 m), `notch-{0,-2,-3,-4,1}-gma-48-by-40.png` (the front stringer alone, its left notch close up, as built and at each corner step), and `step-3-gma-48-by-40.png`. Damage: `hero-<variant>-{snapped,cracked,burned}.png`.

`wood-pallet: 2 models, range ends broken 0 of 18, triangles pass 2 (1 under), 6 damaged, 4 pick builds (triangles pass 4), ranges broken 0 of 512, named parts pass 12 of 12, outline points none (recipe), triangle steps pass 2 of 2, 266 to 944 in 8 steps (7 in range, 1 under), errors 0`

| Fix | Holds? | Measured or seen |
|---|---|---|
| Width as a share of length (0.8335, range 0.625 to 1) | Holds | The first round's only failed end, length 914, now passes: the width follows to 761.8 mm. All 18 range ends pass (width 761.9 to 1,219 at length 1,219; every end 420 triangles), and 0 of 512 range corners break. GMA width 1,016.04. The EUR's `ratio: 0.667` makes it 800.4 mm, not 800: within 1 mm, but off by a rounding. |
| Notch: flat top, top corners rounded to 0.5 to 1 times the depth | Holds | Built at a radius of 0.75 times the depth (guess 18). Measured: depth 34.71 (0.39 of 89), 228.94 long along the bottom edge (the 240.94 opening minus 12), corners 26.03, flat top 176.87. The flat top stays at every range corner, but only just at the radius's top end: length 914, bottom middle 0.4, lead board 152 and notch depth 0.45 of 121 leave a 1.3 mm flat top at a radius of 1 times the depth (28.5 mm at 0.75). Reads at 2 m: the round corners show on the front stringer. |
| How many pieces a rounded corner takes, and the ladder | Partly | Nothing says. Built at three pieces (guess 17: a quarter of the medium class's 12 sides). Each stringer goes from 44 to 92 triangles, so the GMA is now 420, in range (it was 276, under). Rule 5 steps it: four (up), two, one bevel, hard (down). The notch itself stays at every step. The ladder fits only with guess 19 (see below). With every step's points on the round, the bevel step used 8 texels the as-built model leaves empty, and two pieces used 2. |
| EUR fixes `top boards: five`; seven isn't offered there | Holds | Seven is built on the GMA (420 triangles, 82.3 mm top gaps); five on the EUR. The EUR asked for seven stays at five (5 top boards, 41.4 mm gaps, 244 triangles); `optionsFor` gives the EUR only "five", and `fixedPicks` lists "top boards". No option is left unoffered. The GMA with five: 396 triangles, 168 mm gaps. |
| EUR drops the heat-treatment stamp | Holds | The stamp switch turned on prints nothing on the EUR and adds no marker. |
| EUR stringer boards "as thick as the deck boards" | Holds | 22 mm, as guess 6 had it |
| EUR bottom chamfer "7 mm at 45 degrees" | Holds | Built 7 mm along each side (was 6) |
| Boards recipe filled from the first report | Holds | See guesses below. Dark gaps now print at 0.6 (was 0.62). Texture layout, partly pressed faces, a block's grain, the seed, step sizes and damage numbers are the same as the probe built them; they now come from the recipe instead of guesses. |
| Row pieces numbered in the singular | Holds | `stringer 1` to `3`, `block 1` to `9`, `top deck 1`, `bottom deck 1` (were `stringers 1`, `blocks 1`). Named parts pass 12 of 12. |
| Cuts get markers | Holds | `notches 1` to `6` (on `stringer 1` to `3`) and `corner chamfers 1` to `4` (on the EUR's outer top deck boards), at every step |

At 2 m both read: GMA 402 px tall, EUR 349 px. You can see the decks, the dark gaps, the GMA's rounded notches, and the EUR's three front blocks with their brands. The damages look as in the first round. Snapped: a board gone past the middle stringer, with teeth and a clean stripe. Cracked: three thin cracks. Burned: a board gone, eaten edges and char toward the front right. Damaged triangles: snapped 448 and 272, cracked 420 and 244, burned 988 and 556 (top 3,000); all 6 keep the texture layout.

**Guesses settled:**
- 1 (partly pressed faces kept whole), 2 (the outer middle bottom boards' outer edges), 6 (stringer board thickness), 8 (a block's grain), 9 (texture spots and packing), 10 (seed 7, neighbors alternate), 14 (the broken spot): settled as built.
- 3 (the notch's shape): now a flat top with rounded corners.
- 7 (the bottom chamfer): now 7 mm.
- 11 (dark gaps): now 0.6.
- 12 (snapped, cracked): now the recipe's Defaults.
- 15 (markers for cuts): now in the builder notes.
- All step guesses: bevel 3 mm, four teeth with 6 to 14 mm gaps, bevel before splinters.

**Guesses still open, or open in part:**
- 4: nails are "spread across the board", but where across and on which faces is still open.
- 5: the EUR side is settled (the stamp is dropped there). Which side the GMA stamp's width counts from is still open.
- 13: what's left of it: the EUR bottom boards are drawn end on, so they only char instead of having their edges eaten.
- 16: what the color words look like.

**New guesses:**
- 17: a rounded notch corner is built at three pieces, a quarter of the medium class's 12 sides on round parts. It takes four going up (rule 5's top).
- 18: the radius sits at the middle of "0.5 to 1 times the notch depth": 0.75, which is 26 mm at the anchor.
- 19: going down, a rounded corner's fewer pieces sit just outside the round, each touching it at its middle. As built and going up, the points sit on the round. The notch's corner is a hollow one, so pieces on the round fill it in a little more at each step down, onto texels of the stringer's side the as-built model leaves empty.

**What still fails:**
- The EUR is under the range (244). It has no notches, so the new corner steps change nothing on it. The range is a guide, and the spec expects this ("a pallet is boxes").
- The spec's prose says snapped takes "most often a lead board, where forks hit". The recipe's Default, which is built, takes the second top board. They disagree.
- The shared lists' Burned row says wood "chars and cracks". The burned pallet has no cracks, and the boards recipe doesn't ask for them.

**Tool notes:**
- `resolve()` lets a switch be turned on past a variant's `without`, so the build checks this itself.
- The parts check's `singular()` turns "notches" into "notche", so a marker named `notch 1` would fail. The markers keep their phrase's words.

### What the spec could add

| # | What the probe met | Suggestion | Goes to |
|---|---|---|---|
| 1 | How many pieces a small rounded corner takes as built | Say: by the class's sides, a quarter for a corner, or a set number | Builder notes |
| 2 | Rule 5 on a hollow corner (a cut's rounded corner) fills the corner in at each step down | Say that fewer pieces sit outside the round, touching it | Builder notes |
| 3 | The notch radius has no default; at its top end the flat top can shrink to 1.3 mm | Give a default (like 0.75), or cap the radius at the top end | Spec |
| 4 | The EUR's width share 0.667 gives 800.4 mm | Write 0.6667, or give the EUR its width as 800 | Spec |
| 5 | Snapped: the prose says "most often a lead board", the recipe's Default the second board | Pick one | Spec or recipe |
| 6 | Rows are singular (`stringer 1`), fixed details keep their phrase's words (`notches 1`) | Say whether a cut's marker is singular too | Builder notes |
| 7 | The EUR's bottom chamfer is a cut with no name, so it gets no marker; "7 mm at 45 degrees" was read as 7 mm along each side | Make it a fixed detail, worded like the corner chamfers ("along each side") | Spec |
| 8 | Where nail heads sit across a board, and on which faces | Say it | Recipe |
| 9 | What the color words look like | Give swatches | Shared lists |

## Quick check on draft 0.4 (2026-12-07)

Rebuilt on draft 0.4 (spec not committed yet), repo at `c66c9af`, with the probe tools as committed (1c97930). Checked: the notch radius's new cap and default, the EUR width at 800, the EUR's bottom chamfers as a fixed detail, the builder notes' rule 5 on small and hollow rounded corners, singular cut markers, the boards recipe's snapped on the lead board, and the burned cracks in the spec's prose. New shot: `notch-tight-gma-48-by-40.png` (the front stringer alone at the tightest range corner). Looked at again: `notch-{0,-2}-gma-48-by-40.png`, `near-2m-{gma-48-by-40,eur-1200-by-800}.png`, `hero-<variant>-{snapped,burned}.png`.

`wood-pallet: 2 models, range ends broken 0 of 18, triangles pass 2 (1 under), 6 damaged, 4 pick builds (triangles pass 4), ranges broken 0 of 512, named parts pass 12 of 12, outline points none (recipe), triangle steps pass 2 of 2, 266 to 944 in 8 steps (7 in range, 1 under), errors 0`

| Fix | Holds? | Measured or seen |
|---|---|---|
| Notch radius 0.5 to 0.75 times the depth, 0.75 by default | Holds | Read from the phrase, no longer the middle of a range. At the anchor: 26.03 mm (0.75 of 34.71), flat top 176.87, the same as before. At the tightest range corner (length 914, bottom middle 0.4, lead boards 152, stringers 121, notch depth 0.45) the flat top is now 28.52 mm at 0.75 (it was 1.3 mm at draft 0.3's top end of 1). Measured from the mesh. The shot shows two clear notches with flat tops and round corners. `fits()` now checks the flat top at the cap: 0 of 512 corners break. |
| EUR width 800 mm | Holds | Measured 800.00 (was 800.4 from the 0.667 share) |
| `bottom chamfers` as a fixed detail on the EUR | Holds | Built 7 mm along each side from its own phrase. Six markers, `bottom chamfer 1` to `6`, two on each bottom board at the middle of its chamfered edges, each naming its `bottom deck N`. Present on every damage. |
| Builder notes' rule 5: a small rounded corner at three pieces; a hollow corner's fewer pieces sit outside the round | Holds | Settles guesses 17 and 19 as built. The spec's phrase also says "three straight pieces as built". Down: two pieces, one bevel, hard. Up: four. At step −2 the pieces sit outside the round, so the corner opens a little rather than filling in. The flat top's straight part grows from 28.52 to 44.77 mm at the tight corner, and the close-up shows the corner sharper but not filled. Triangle steps pass 2 of 2 with the texture layout kept. |
| Singular cut markers (`notch 1`) | Holds | `notch 1` to `6`, `corner chamfer 1` to `4`, `bottom chamfer 1` to `6`. The parts check reads them (its `singular()` now turns "notches" into "notch"). Named parts pass 12 of 12. Printed details keep their phrase's words: `brand marks 1` to `6`. |
| Snapped takes the lead board | Holds | The hero side's end top board, a lead board on both pallets, breaks at its middle support, and the part toward the hero is gone. GMA: the +X lead board, gone in front of the middle stringer. EUR: the front lead board, gone past the middle stringer board; its two far corner chamfer markers go with it (3 of 4 left). It reads plainly from the hero angle on both: a jagged stub, and the stringer or stringer board bare beyond it with its nail heads. Triangles: 448 (GMA) and 268 (EUR, was 272). The layout is kept. The recipe's Default and the spec's prose now agree. |
| Burned boards crack as well as char (prose) | Partly | Built as guess 20: three cracks, printed only. On the GMA they read as thin pale splits on the charred boards. On the EUR they are faint at the hero angle and read as char more than cracks. Triangles unchanged: 988 and 556. |
| Nail heads: where across, on which faces | No | The recipe's step 4 is unchanged; guess 4 stays |

At 2 m both pallets still read: GMA 402 px tall, EUR 349 px. The EUR's three bottom boards show their chamfers end on. The other damages look as before. Cracked: 420 and 244, layout kept.

**Guesses settled:** 17 (three pieces a corner, now in the spec and the builder notes), 18 (the radius, now "0.75 by default"), 19 (pieces outside the round going down, now rule 5). All three were built the same way.

**Guesses still open:** 4 (nail heads across the board, and on which faces), 5 (which side the GMA stamp's width counts from), 13's remainder (the EUR's bottom boards are drawn end on, so they only char), 16 (what the color words look like).

**New guess:**
- 20: "a few cracks along the grain in the charred part" is three. They sit on the three top boards still standing with the longest charred run (heat over 0.35 along the board's middle line). Each crack runs 0.8 of that run from its hottest end. Each is printed as an ash-gray edge round a black split, so it shows on char.

**What still fails:**
- The EUR is under the range (244). The spec expects it ("a pallet is boxes").
- The burned EUR's cracks barely show at the hero angle. A crack on black char needs either a lighter edge or a normal-map groove to read.

Not tested: one or two snapped boards (built one), a snapped stringer or block (the prose names it, but the recipe has no numbers for it).

### What the spec could add

| # | What the probe met | Suggestion | Goes to |
|---|---|---|---|
| 1 | Burned cracks: how many, how long, and how they read on char | Give them numbers in the Burned Default (like "three, along the charred run"), and say whether a crack shows in the normal map | Recipe |
| 2 | Where nail heads sit across a board, and on which faces | Say it (built: spread across the width; on the top deck's tops and the bottom deck's undersides) | Recipe |
| 3 | Printed repeated details keep their phrase's words (`brand marks 1`), while rows and cuts go singular | Say whether a printed detail goes singular too (`brand mark 1`) | Builder notes |
| 4 | A snapped stringer or block, and "one or two" snapped boards | Give a Default for each, or drop them from the prose | Recipe or spec |
| 5 | What the color words look like | Give swatches | Shared lists |
