# Wood pallet: reference

Background for the spec in [wood-pallet.md](wood-pallet.md), which is the spec. Research, sources, reasons and lessons from writing it on 2026-12-07. Nothing here needs reading to build a pallet. Words are defined in [words.md](../../../docs/words.md).

Everything here is proposed.

## Why this object

It was picked to test the slimmer rules on an object with no recipe yet. A pallet is boards and blocks, flat wooden boxes nailed together, and no recipe page makes those. So the spec names a new recipe, `boards`, and this file drafts its page (below, under What writing this taught us). The same recipe could later carry the wood crate, picket fence panel, wood stairs, a ledged door and plain wooden furniture.

It is also one of the commonest things left behind wherever goods moved: hundreds of millions are in use, most are used a few times, and they stack up behind every store. In a ruined world they are fences, beds, barricades, raised floors and firewood.

## Placing it

It is in [objects.md](../objects.md) under Packaging, Shipping. The plastic pallet is listed apart, and passes the gray test as its own object: it is one molded shape with ribs and feet, not boards and gaps, so its must-haves differ.

The stringer pallet and the block pallet are one object. Painted gray, people call both a pallet, and they share their must-haves: two decks of boards with gaps, held apart. What holds them apart is a recipe choice, `nailed to`, and the variants set it.

Complexity: assembly. Its variety is mostly named standard sizes, and the spec says how the parts connect.

## Sizes

US pallet sizes are in inches; the GMA pallet has no single official drawing, and its member sizes are the trade's usual build. One design page gave the full GMA build (A), and a deckboard guide (B) gave the same build with board positions; two more pages gave the outline and counts (C, D). The EUR pallet's overall size comes from EPAL's own page (E) and Wikipedia (F); its member sizes come from one drawing site (G).

| Size | Value | Where measured | Status | Source |
|---|---|---|---|---|
| Length, GMA | 48 in (1219 mm) | Outside, along the stringers | proposed | A, C, D |
| Width, GMA | 40 in (1016 mm); written as 0.8335 of the length, range 0.625 to 1 (48 × 30 to square) | Outside, the deck boards' length | proposed | A, C, D |
| Deck board thickness, GMA | 5/8 in (16 mm) | Each deck board | proposed | A, B |
| Deck board thickness range | 1/2 to 7/8 in (13 to 22 mm) | Each deck board | proposed | B |
| Interior deck board width | 3 1/2 in (89 mm) | Each board, top and bottom | proposed | A, B |
| Deck board width range | 3 1/2 to 4 in (89 to 102 mm); 76 mm is an estimate | Interior boards | 102 proposed; 76 unchecked | B |
| Lead board width | 5 1/2 in (140 mm); 6 in (152 mm) also made | The board at each end of a deck | proposed | A, B |
| Stringer | 1 3/8 × 3 1/2 × 48 in (35 × 89 × 1219 mm) | Thickness × height × length | proposed | A |
| Stringer thickness range | 1 1/8 to 1 1/2 in (29 to 38 mm) | Thickness | unchecked, from search summaries | H |
| Stringer height top end | 121 mm | Height | unchecked: worked back from C's overall height of 5 1/2 to 6 in | C |
| Top deck | 7 boards: 2 lead, 5 interior; gaps 3 1/4 in (83 mm) | Along the length | proposed | A, B, D |
| Bottom deck | 5 boards: 2 lead, 3 interior starting 15 in (381 mm) from each end, gaps 3 3/4 in (95 mm) | Along the length | proposed | A, B |
| Opening over each notch | 9 1/2 in (241 mm) | From a bottom lead board to the first interior board | proposed | B |
| Notch depth | 1 to 1 3/8 in (25 to 35 mm) on 3 1/2 in stringers, 0.28 to 0.39 of the height; 35 mm on a 48 × 40 | Up from the stringer's bottom edge | proposed, one maker's sheets | K |
| Notch length and shape | 9 in (229 mm), starting 6 in (152 mm) from the end; flat top, top corners rounded at 1/2 to 1 1/2 in (13 to 38 mm) | Along the stringer's bottom edge | proposed, one maker's sheets | K |
| Height, GMA | 4 3/4 in (121 mm), worked out from the members; C gives 5 1/2 to 6 in | Overall | proposed for 121 | A, C |
| Nails, GMA | 84; two per joint on boards up to 5 1/4 in wide, three on wider | Count | proposed | A, B |
| EUR outline | 1200 × 800 × 144 mm | Length × width × height | proposed | E, F, G |
| EUR boards | 22 mm thick (EPAL allows 22 to 24); top deck 3 at 145 mm and 2 at 100 mm; 3 stringer boards 145 mm wide and 22 mm thick, like the deck; bottom 3 boards, 100 and 145 mm | Each board | proposed | E, G |
| EUR blocks | 9, about 78 mm tall; 145 × 100 mm in the edge rows, 145 × 145 mm down the middle | Each block | proposed; 78 also matches 144 less three boards | G |
| EUR bottom board chamfer | Upper edges along the long sides; 7 mm at 45 degrees | Bottom boards | edges proposed; 7 mm unchecked, a working size | E |
| EUR top deck corner chamfer | 17 mm at 45 degrees | Corners | unchecked, from a search summary of a datasheet | I |
| EUR nails and marks | 78 nails; brand marks on the long side's blocks: an oval brand on the corner blocks, codes on the middle one | Count, place | proposed | E, F |
| EUR 6 half pallet | 800 × 600 × 144 mm; 13 boards, 9 blocks, 69 nails | Outline, counts | proposed; not in the spec | J |

How I read the EUR layout: the five top boards run along the 1200 mm length and spread across the 800 mm width (3 × 145 + 2 × 100 = 635 mm, leaving four gaps of about 41 mm). The three stringer boards run across the width, one over each line of three blocks. The three bottom boards run along the length under the three rows of blocks, 100 mm boards under the edge rows and a 145 mm board under the middle row, so every block matches the boards above and below it. G gives the widths and counts but not the order; this reading is the only one where they all fit.

**Era.** Wooden pallets came into wide use with the forklift in the 1940s; the start is an estimate. The EUR pallet was standardized by European railways in 1961 (F).

## Corners, worked by hand

- **Top deck, shortest pallet, most boards:** length 914, seven boards, lead boards 152, others 102: 2 × 152 + 5 × 102 = 814, leaving six gaps of 17 mm. Tight, still a pallet. Nine boards wouldn't fit, so the pick stops at seven.
- **Top deck, longest pallet, fewest boards:** length 1219, five boards, leads 89, others 76: gaps of 203 mm. Sparse, like a cheap one-way pallet.
- **Bottom middle:** at length 914 its share must hold three 102 mm boards: 0.35 × 914 = 320 ≥ 306. That is why the share stops at 0.35. The opening over each notch is then at least (914 − 0.4 × 914 − 2 × 152) / 2 = 122 mm, room for a fork.
- **Block pallet width:** at width 762, five boards at their widest are 660 mm, which still fits.

## Sources

A. palletdesign.ai, 48 × 40 pallet page (https://palletdesign.ai/pallet-sizes/48x40), opened: the full GMA stringer build, its nails and its height.
B. pallet.design, deckboard thickness and spacing guide (https://www.pallet.design/deckboard-thickness-and-spacing), opened: thickness and width ranges, the gap rule, bottom board positions and the opening over the notches.
C. Interlake Mecalux, GMA pallet (https://www.interlakemecalux.com/blog/gma-pallet), opened: 48 × 40 in, height 5 1/2 to 6 in, weight.
D. Racklify, the anatomy of the GMA pallet (https://racklify.com/encyclopedia/the-anatomy-of-the-gma-style-wooden-pallet/), opened: three stringers, seven top and five bottom boards.
E. EPAL, the EPAL 1 pallet (https://dk.epal-pallets.org/load-carriers/epal-euro-pallet), opened: outline, totals, board thickness, chamfered bottom boards, where the marks go.
F. Wikipedia, EUR-pallet (https://en.wikipedia.org/wiki/EUR-pallet), opened: outline, 78 nails, 1961, the marks on the long side's blocks.
G. palletdrawing.com, the EPAL / EUR pallet specification (https://www.palletdrawing.com/en/blog/epal-euro-pallet-specification), opened: board widths and counts, block sizes.
H. Correa Pallets recon specs and other search results: stringer thickness 1 1/8 to 1 3/8 in, read only in a search summary.
I. EPAL 1 product datasheet PDF (qimarox.com), read only in a search summary: the 17 mm corner chamfer.
J. EPAL, the EPAL 6 half pallet (https://epal-pallets.org/eu-en/load-carriers/epal-6-half-pallet), opened: outline and totals, no layout.
K. Pallet Design System example sheets (palletfoundation.org, `PDS-Specification_Drawings_Analysis-EXAMPLE.pdf`, and similar), read only in a search summary: on 48 × 40 stringer pallets, notches 9 in long, starting 6 in from the end, 1 to 1 3/8 in deep, with top corner radii of 1/2 to 1 1/2 in.

**Best next sources.** The NWPCA drawing of the GMA stringer pallet (qimarox.com, `GMA-Stringer.pdf`) couldn't be read as text: it should settle the notch size and place. The EPAL 1 datasheet's drawing text couldn't be pulled out either (its text is drawn as shapes); a person reading it should settle both EUR chamfers. The EPAL 6 product sheet PDF should give the half pallet's layout.

## What writing this taught us

1. **A new recipe, boards.** Nothing on the five recipe pages makes flat wooden boxes nailed in rows. Draft page below. *Goes to: a new page in `recipes/`, and a row in the shared lists' Recipes table: `boards | nailed to | stringers, blocks`.*
2. **No damage shape for burning.** Wood, paper, cardboard and fabric all burn, and a half-burned pallet is a classic sight, but the shared list has only melted, which is for plastic. Proposed row: **Burned**: charred black in the texture, edges eaten in by up to a third of a thin part's width, thin parts burned through in a few places and some gone; thick parts keep their outline. *Goes to: the shared lists, Damage shapes.*
3. **Wood doesn't snap flat.** The shared Snapped row says the break face is flat across, which is true of plastic and cast iron, not wood: wood breaks in splinters along the grain. The draft recipe gives it a jagged break; the general fix is one clause in the Snapped row, "wood breaks jagged, along the grain". *Goes to: the shared lists, Damage shapes.*
4. **Finishes are steel only.** Pool pallets are painted blue or red, and so are fences, doors and furniture. Painted wood ages by peeling and flaking, not like painted steel. *Goes to: the shared lists, Finishes: say whether finishes apply to wood, and add how painted wood ages.*
5. **Gaps are what is left.** A row of boards spread evenly with the end ones flush has gaps no one writes. The template already says sizes made by adding aren't written; this is the same rule for a size made by taking away. *Goes to: the template, Variants bullet "Sizes made by adding other sizes aren't written", widened to "adding or subtracting".*
6. **Counts are picks.** The number of top boards is a pick of number words, `seven, or five`, like the hand truck's cross straps. That is the second spec to need it, so the template could say so: a count is a pick, its words are numbers, and the layout says how the pieces spread. *Goes to: the template, Picks.*
7. **`without` and layout lines.** The block pallet has no stringers in the GMA sense, but nothing says whether `without` can drop a layout line. Renaming worked here (EUR pallets really call their cross boards stringer boards), but a later spec will need it. *Goes to: the template, Variants, the `without` bullet.*
8. **One tone, on purpose.** The tints rule asks default colors to stand apart, so the object doesn't read as one tone. A pallet is one tone. What keeps it from reading as a slab is the recipe shading each board apart. *Goes to: the template, Tints: "unless the recipe shades its pieces apart".*
9. **Labels on a flat face.** The shared Labels rule says what a spec writes as a band and degrees round, which fits round objects. A stamp on a stringer's side has no "round". The spec wrote a plain place phrase. *Goes to: the shared lists, Labels, What a spec writes: add "on a flat face, the face and where on it".*
10. **Trademark brand marks.** The real EUR pallet carries its pool's brands, which are trademarks. The spec uses a made-up oval brand. Probably already the plan, since labels and fictional brands get their own database (map part 4), but no rule says so for a spec writer. *Goes to: map part 3 or the shared lists' Labels, one line.*
11. **Check bug: dropping a size and its share together.** The block pallet drops both `stringer height` and `notch depth`, a share of it, in one `without`. The check still says notch depth depends on stringer height, because it looks for sizes that lean on the dropped one without leaving out the ones dropped alongside. *Goes to: `tools/check.py` (the manager).*
12. **Check repeats an unknown recipe.** A variant that changes a recipe choice repeats "recipe 'boards' is not in the shared lists". Harmless, one line extra. *Goes to: `tools/check.py`, if worth it.*

### The boards recipe, drafted

Moved on 2026-12-07 to its own page, [recipes/boards.md](../recipes/boards.md), proposed as a whole. The draft that stood here is now that page.

## Revision 0.2, 2026-12-07: the shared docs take the lessons

The owner agreed the lessons above as recommended. The boards recipe got its page and Recipes row, the shared lists a Burned row, jagged wood in Snapped, painted wood in Finishes and flat-face labels, and the template number-word counts, sizes made by subtracting and made-up brand marks. The check's `without` bug is fixed. The half pallet and the skid come later, and a missing board stays damage, not a loose part.

### What changed

- Draft 0.2.
- The recipe link points to boards.md.
- The nail heads fixed detail is gone, since the recipe prints them.
- The prose on board lengths, gaps, board shading, and how snapped, cracked and burned look is gone, since the recipe says it; the gaps worked out for the 48 by 40 stay in Sizes above.
- `top boards: seven or five`, in the template's number words.
- A `finish: bare or painted` pick, now that painted covers wood; painted takes the blue tint.
- The brand marks and the heat-treatment stamp are placed as flat-face labels, in shares of the face's width and height; the label places are unchecked.
- The trademark sentence under Labels is gone, since the template now says brand marks are made up.
- Open lists the half pallet and the skid as later variants.

### What the revision taught us

13. **A label near a cut.** Along the stringer, the notch can start as early as 0.08 of the length (length 1219, lead boards 89 mm), so the stamp's 0.02 to 0.1 of the face's width can reach over it. Its height, 0.5 to 0.9, keeps it above the deepest notch (0.45 of the stringer height) at every corner instead. A flat-face label beside a cut-out has to be checked at every corner, like a handle hole. *Goes to: the spec only, for now; the shared Labels rule if a second spec meets it.*

## Revision 0.3, 2026-12-07: after the first probe

The model builder probed 0.2 (`field-guide/probes/wood-pallet/report.md`). Both pallets built and read at 2 m; one range end failed. The owner agreed this revision from the report's "What the spec could add". The report's recipe and builder-notes rows (dark gaps, grain, texture layout, step sizes, damage amounts, seed, partly pressed faces) are going to boards.md, so the spec doesn't restate them.

### What changed

- Draft 0.3.
- **Width is a share of length,** 0.8335 (1016 mm at 1219), range 0.625 to 1. At length 914 the old anchor, 1016, was longer than the length, past its own range end; now a shorter pallet narrows with it. The EUR writes `width: {ratio: 0.667}`, 800 mm, fixed.
- **The EUR drops the heat-treatment stamp** with `without`: its outer stringer is a 22 mm edge, and the stamped code on its middle blocks already is one.
- **The EUR stringer boards** are as thick as the deck boards, 22 mm.
- **The EUR bottom boards' chamfer** is 7 mm at 45 degrees, on both top edges; unchecked.
- **The notch's shape:** flat top, top corners rounded to 0.5 to 1 times the notch depth, its 12 mm shortfall measured along the bottom edge. From K, the notch depth moved to 0.39 of the stringer height (35 mm at 89), range 0.28 to 0.45.
- **Seven top boards on the EUR:** the variant already fixes the pick with `top boards: five`, as the template says; the prose now says seven isn't offered there.
- **Snapped:** one or two top boards, most often a lead board, broken over a stringer or stringer board; the piece past the break is gone and the stub stays nailed.
- The bottom layout reads "the outer two's outer edges at its ends", the probe's guess 2.
- Painted still takes blue only in the prose: a tint can't be tied to a pick's choice yet, and the prose is enough.

### What the revision taught us

14. **A range end that names another size.** "Width up to length" holds at the anchors but breaks when the length moves alone to its low end. When a range end names a size, its anchor has to fit at that size's ends too; a share does it by itself. *Goes to: the template, Sizes; maybe the check, which could test each anchor against a named range end at the named size's ends.*
15. **A variant fixing a pick.** The probe read the EUR's `top boards: five` as leaving seven on offer. The template says writing the choice fixes it, so this is the probe tools' reading. *Goes to: the probe tools (the model builder).*

## Revision 0.4, 2026-12-07: after the quick check

The model builder's quick check of 0.3 (the report's "Quick check on draft 0.3") found every fix held and 0 of 18 range ends broken. This small revision answers its spec rows.

### What changed

- Draft 0.4.
- **The notch's corners:** the radius is now 0.5 to 0.75 times the notch depth, 0.75 by default, each corner three straight pieces as built. At 1 times the depth the flat top shrank to 1.3 mm at the worst corner (length 914, bottom middle 0.4, lead boards 152, notch depth 0.45 of 121, a 110 mm notch); at 0.75 it keeps 28.5 mm. The probe built 0.75 and the round corners read at 2 m. K's sheets give radii of 0.5 to 1.1 times the depth, so the cap trims only the top.
- **EUR width** is written as 800 mm instead of a 0.667 share, which made 800.4. The check takes a mm size on a variant for a size the object writes as a share; the template only names a changed share, so this is worth a line there.
- **EUR bottom chamfers** are a fixed detail of their own, `bottom chamfers`, worded like the corner chamfers: 7 mm along each side. They came out of the bottom deck's layout line, so a cut has a name and gets a marker.
- **Burned** now says the boards crack as well as char, as the shared Burned row says for wood.
- **Snapped** keeps "most often a lead board, where forks hit": lead boards take the forks' blows, so they break most. The recipe's Default (the second top board from the hero side) disagrees; see below.

### What the revision taught us

16. **A recipe Default that was a probe's guess.** The boards recipe's snapped Default, the second top board from the hero side, came from the first probe's guess 12, not from how pallets break. The hero-side lead board is the real case and the stronger read: the gone board opens the deck's end. *Goes to: the boards recipe's Defaults (the manager), changing snapped to the hero-side end board of the top row. Until then the spec and the recipe disagree.*

## Revision 0.5, 2026-12-24: medium starts at 200

Medium's triangle range now starts at 200, not 300 (agreed by the owner, [shared lists](../shared-lists.md#size-classes)). So both pallets, 244 at the least, are now inside the range, and the spec's Exceptions no longer says it comes in under. No size, pick or part changed.
