# Probe: Wood pallet, first round

- **Spec:** `library/docs/specs/wood-pallet.md`, status "draft 0.2, 2026-12-07", format 7.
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
