# Probe: Lawn chair

- **Spec:** `library/docs/specs/lawn-chair.md`, status "draft 0.2, 2026-12-04"
- **Spec commit:** `55b9e32`, repo at `164d0af`. The spec, shared lists, map and template had no unsaved changes.
- **Built:** 3 variants × open and folded flat (6 models), plus "torn" on all 3. Probed 2026-12-04.
- **Evidence:** `results.json` (every measurement), `shots/`. To redo: `node field-guide/probes/tools/run.mjs lawn-chair`.
- **One slip to know about:** the probe session also opened the tube frame recipe page, which the probe rules don't list as a source. Guesses 2, 18 and 20 agree with that page, so they don't count as independent tests of it. The page's other defaults, like its bend, were not used.

## Result

The chair reads well, but the spec's facts can't all be true at once. Its sizes disagree with each other, and the pivots it lists would stop it folding.

| Check | Result | Measured |
|---|---|---|
| Triangles (medium: 300 to 1,500) | pass | 348 classic and wide, 372 low beach. Torn 358 to 382. |
| Texture (medium: 1024, one set) | pass | 1024. A color sheet and a shine-and-metal sheet on the same layout (guess 22). |
| Sizes within 1 mm | fail | Open: depth is 820 mm against 532 (low beach 786). Folded: height is 939 mm against 813 (low beach 781 against 635). Seat height, width and depth, back height, height, folded thickness, tube and webbing width pass. Webbing width is printed, so it is read from the print. |
| Pivot at base center, front +Z | pass, by the map's wording | Base at y = 0. Centered on the ground under the two braces. The tool centers the whole box instead and reads 87 mm off on open chairs (low beach 107), because the back hangs out behind (guess 11). Front is the seat's front edge. |
| One material (see-through panels take their own) | pass | 2: one opaque, one see-through for the webbing |
| Readable at 2 m, hero angle | pass | 547 px tall on a 1920 × 1080 frame. The tube frame, arm rests, checks and stripes all read. |
| At 10 m | pass | 108 px. It still reads as a chair. The checks turn into speckle. |
| Damage keeps the texture layout | pass | All 3 torn models use no texels the whole model doesn't |
| Variants from sizes alone | pass | All 3 built without knowing their names. The wide one gets its extra strap (8 down the seat against 7). Which arms go on which is a probe choice (guess 15). |
| Range corners | fail | 256 of 256 corners are broken. All 128 with a 230 mm seat can't be built at all. All 128 with a 430 mm seat fold taller than the folded height. |

Shots: `sheet.png` and `sheet-damaged.png` (all variants; in `sheet.png` the folded row runs through the open one, a tool limit), `hero-*`, `top-*`, `side-classic-open.png` (from the side, the clearest view of the problem; taken by hand with `probe.show({turn: 90, tilt: 0})`), `near.png` (2 m, cropped by the tool), `far-10m.png`, `texture.png`.

By eye, the three must-haves read: a thin bare tube frame with arm rests, a checked webbed seat and back in three colors, and a folded chair that is plainly flat. Torn reads at once, with bare gaps and loose straps. The open chair leans back much like a lounger.

## What the numbers mean

**The back can't be 546 long, 786 high and 532 deep.** The probe took "back height" as the length of the back frame (guess 1), since the spec says the back height and its lean set the height. To end 786 mm up, a back that long has to lean about 39° from upright (low beach 34°). That puts its top about 33 cm behind the back of the seat, and the chair measures 820 mm front to back.

The other ways round don't close either. These two are hand calculations, not built:

| If you keep | Then |
|---|---|
| Height 786 and depth 532 | The back is nearly upright (about 6°) and only about 430 long, not 546 |
| Height 786 and folded height 813 | The back is about 450 long, leaning about 19°, and the chair is about 630 deep |

In both, the back legs also stop short of the middle of the arm rests.

**With the listed pivots the chair can't move.** Each side has five bars: front leg, back leg, arm rest, seat frame and back frame. Three bars pinned to each other in a triangle can't change shape. The layout pins the back leg, arm rest and back frame to each other in pairs, so they are one rigid lump. It then pins that lump, the front leg and the seat to each other in pairs, so they are rigid too. A folding chair needs at least one of those joints left out, or one that slides.

So the folded model (guess 12) stands every piece upright at its own length. Only the joint between back leg and back frame holds, plus arm rest to front leg on classic and wide. The others come apart. The thickness is 71 because the probe spaced the two layers of tube to make it so. The height is whatever the pieces add up to.

**Without arm rests, the frame falls apart.** The arm rest is a loose part, but it is the only thing holding the tops of the back legs. Take it off and, by the listed pivots, each side can collapse. This follows from the layout; the probe didn't build it.

**The ranges.** With the height set at 1.44 times the back, a low seat leaves more rise than the back can cover. The lowest seat that can be built is 248 mm with a 480 back, 277 with a 546 back and 323 with a 650 back, against a range that starts at 230. With a 430 seat and a 480 back, the lean reaches 52°.

**The low beach chair doesn't have quite the same back.** The prose says same seat and back, set lower. The classic's back top is 392 above its seat and the low beach's is 418. The same back at the same lean would need a share of 1.18, not 1.23.

## Guesses

Each guess is the smallest one that let the build go on. The code marks each one (`// guess 3`).

| # | What the spec didn't say | The guess |
|---|---|---|
| 1 | What "back height" is measured from and to | The back frame's own length, from the back pivot to the top of its top tube |
| 2 | What "seat width" is measured across, and which tubes sit inside which | The outside of the seat frame. The back frame is the same width. Legs sit just outside, side by side, so the chair is 520 wide (wide 577). |
| 3 | Where on the seat front "seat height" is measured | The top of the front tube |
| 4 | Where "seat depth" runs from and to | The front of that tube to the pivot at the back, measured level |
| 5 | How much the seat slopes "a little" | It falls one tube thickness (25 mm) from front to back |
| 6 | How high the arm rests are. No size gives it. | Their top is halfway between the seat height and the height: 590 (low beach 463) |
| 7 | How far the legs spread past the seat | The front feet go half of (depth minus seat depth) past the seat front: 57 mm |
| 8 | Whether the legs are straight, and so where the back feet land | Straight. The back leg runs from its foot through the back pivot to the middle of the arm rest, which puts the base braces 646 apart, outside to outside (low beach 571). |
| 9 | How tubes bend | Each corner is two angled joints, set back 1.6 tube thicknesses (40 mm) |
| 10 | The base braces' shape, and where they end and the legs begin | A U with its bar on the ground, running 80 mm up into each leg, same tube |
| 11 | What "center of the base" means when the back overhangs | The middle of the ground under the braces |
| 12 | How the pieces lie when folded | All upright. Seat and front legs in front, back frame and back legs behind, arm rests flat between. The arm rest hangs from the top of the front leg, or stands on the ground where it is longer than the leg. |
| 13 | The arm rest's size | A flat slab as wide as two tubes (50), since it has to reach both the leg and the back frame |
| 14 | The arm rest's thickness | Half a tube (12.5) for plastic and wood, 6 for aluminum strip |
| 15 | Which arms go with which variant | The probe walks the pick list in variant order to build all three: classic plastic, wide wood, low beach aluminum strip |
| 16 | Where the aluminum strip is "bent at a right angle" | It turns down one tube thickness at the front end |
| 17 | How many straps, and in which direction the count applies | As many as fit side by side between the tubes, both ways, leftover shared as gaps: 7 down (wide 8), 6 across the seat, 9 across the back |
| 18 | What the straps wrap round at the back of the seat and the bottom of the back, where there is no tube | The two panels meet at the back pivot, as if each strap runs on from back to seat |
| 19 | How wrapped straps, rivets and screws show | Strap colors printed round the tubes, rivets as dots, screws left out |
| 20 | The texture layout | Webbing panels on the top half, one strip per tube part below, left and right sharing, a dark spot for open tube ends and broken edges |
| 21 | How far "torn" goes | Three front-to-back straps gone from the seat, two with front halves hanging. Two cross straps gone from the back, one hanging. The holes are cut in the mesh. |
| 22 | Whether the see-through webbing gets its own texture, and how bare metal and plastic share one material | One layout for both materials, plus a second sheet that sets shine and metal by area |
| 23 | Tint colors and which straps take which | Placeholders: down straps alternate green and yellow, across straps off-white; plastic arms blue |

## What failed

1. **Depth is 288 mm over** (820 against 532; low beach 253 over). It follows from guess 1, and the hand calculations above show another size fails if depth is kept. The spec's Open list already doubts height and depth.
2. **Folded height is 126 to 146 mm over.** Back leg up to the pivot, plus the back frame, is longer than the folded height. With height kept at 786, no back length from 430 to 560 brought it closer than 70 mm. Open doesn't list folded height as unchecked.
3. **The layout's pivots lock the chair,** so "folded flat" can't be made from the open chair by turning its pieces.
4. **Every range corner is broken** (see the ranges above). 64 also leave no room for the arm rests inside a 50 mm folded chair, 64 lean the back past 45°, and 64 leave the folded arm rest longer than its front leg and reaching the ground.
5. **The straps have nothing to wrap round on two edges.** Both frames are U shapes open toward the same line.
6. **No arm rest size, height or shape,** though they are one of the first must-haves.

Not tested: normal maps, looks, aging, the other four damages (bent, snapped, flattened, melted), the chair without arm rests, and each arm design on more than one variant.

## What the spec could add

Each says where it belongs, using the map's "How we keep it clean" table. These are suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Say where back height is measured, and recheck back height, height, depth and folded height together from one real chair. Until then, add folded height to Open. | The spec and its reference file |
| 2 | Fix the pivot list so the chair can fold: say which joint isn't there, or which end slides, and where each piece ends up folded | The spec (`layout`) |
| 3 | Give the arm rest a height above the ground, a length, a width and a thickness | The spec |
| 4 | Say how the straps end at the back of the seat and the bottom of the back: one strap running through, or a tube there | The spec (`fixed details`) |
| 5 | Make the ranges hold together: raise the bottom of the seat height range to about 280, or tie the height to the seat height and not only to the back. Recheck the low beach's 1.23 against "same back, set lower". | The spec |
| 6 | Give the back's lean. The map holds angles back until a field is added; this is another spec that needs one. | The template and map part 3 |
| 7 | Say what seat width, height and depth are measured to (which face of which tube), and the order of the tubes side by side at a pivot | The spec |
| 8 | Say what holds the frame together when the arm rests are off, or make them a fixed detail | The spec |
| 9 | Say how far the legs spread front and back, and how much the seat slopes | The spec |
| 10 | Name two or three strap color sets, and how stripes fall across the two directions | The spec |
| 11 | Say which arms go with which variant or era, or that any goes with any | The spec |
| 12 | One line on how far torn goes: how many straps, from which panel | The spec (Goes together) |
| 13 | Try the tube frame recipe's folding step against pivot lists: a state "only turns pieces" needs a linkage that can turn | Map part 5, recipes |
| 14 | Define "center of the base" for objects that overhang their feet | Map part 3 |
| 15 | Say whether a second sheet for shine and metal, and a see-through material on the same sheet, count as one texture set | Shared lists, size classes |

Numbers 1 and 2 would fix most of what failed.

## For the probe tools

| # | Suggestion |
|---|---|
| 1 | `read-spec.mjs` looks for "twice the triangles", so `damageFactor` is 1 and the torn limit reads 1,500, not 3,000. Nothing failed here because of it. |
| 2 | The pivot check centers the whole box. The map says the center of the base. They differ by about 10 cm on this chair. |
| 3 | The sheet spaces its rows 0.16 m apart, so objects deeper than that overlap |
| 4 | The 2 m shot is cropped to 480 × 360, which cuts a chair 547 px tall |
| 5 | The one-material rule in `probes/README.md` names only glass. See-through panels may add one too. |
| 6 | Offer a side view. For assemblies it shows more than the hero angle. |
| 7 | Say whether probes read the recipe page. A spec and its recipe are meant to be the generator, but the probe rules leave recipes out. |
