# Office chair: reference

Background for the spec in [office-chair.md](office-chair.md), which is the spec. Research, sources, reasons and lessons from writing it on 2026-12-07, in manager mode. Nothing here needs reading to build an office chair. Words are defined in [words.md](../../../docs/words.md).

Everything here is proposed.

## Why this object

It was picked to test one object that needs two recipes, in the first wave of specs on the slimmer rules. Its base, column, spine and arms are a tube frame on casters, like the [hand truck](hand-truck.md) and [lawn chair](lawn-chair.md). Its seat and back are foam under fabric or vinyl, which no tube frame step builds. The question was how a spec names a second recipe for some of its pieces.

It is also one of the most common pieces of junk there is. Offices threw them out by the hundred, they roll, so they travel, and the vinyl ones peel and split in a way that reads as abandoned from across a room.

## The office chair

The spec covers the swivel chair on a five-legged star base with casters and a gas-lift column: the task chair most people know, from about the 1970s on. Three variants:

- **Task chair**, the default: a mid-back chair, fabric, t-arms. Armless is the arms pick's `none`, not a variant: it changes no size, and the template says a pick that changes nothing else isn't a variant.
- **High-back executive**: a taller, thicker, wider chair with loop arms and stitched back rolls, often in vinyl sold as leather.
- **Mesh back**: a task chair whose back is mesh stretched on a frame, from the mid 1990s, when mesh office chairs became common. The mesh is a see-through panel, so the tube frame's own `panels: see-through` carries it.

Left out: the older four-legged swivel chair with a screw to raise the seat, which the owner agreed on 2026-12-07 is its own object later, and the gaming chair, which the owner set aside for now.

## Sizes

Makers publish office chair sizes in inches, on product pages and in government buying lists. The default task chair's sizes were seen only in search summaries; one state's buying list (H, I) was opened and gives two chairs fully. A good page for a mid-back task chair, one of the best next sources, wasn't found: one candidate (Liberty task chair, uci.utah.gov) returned not found.

| Size | Value | Where measured | Status | Source |
|---|---|---|---|---|
| Base diameter | 28 in (710 mm), listed as Φ710 mm | Across the base, read as over the leg tips | unchecked, search summary | A |
| Base diameter, smaller | 26 in (660 mm); 25 in seen on one budget chair | as above | unchecked, search summary | B |
| Hub height | 4 in (100 mm), "product height" of a replacement base | Read as the base's own height, leg tips to hub top | unchecked, search summary; measuring point read | A |
| Column | 50 mm outer tube, 28 mm piston | Gas lift outer diameter | unchecked, search summary, several listings agree | A, D |
| Caster | 50 mm twin wheel, 11 mm stem; 60 mm wheels also sold | Wheel diameter | unchecked, search summary | C |
| Caster height | 60 mm "mount height" | Read as floor to the top of the caster's hood | unchecked, search summary; measuring point read | C |
| Seat height, task | 16 1/2 in (419 mm) lowest; to 20 3/4 or 21 1/2 in | Floor to top of seat | unchecked, search summary | F, G |
| Lift | 4 1/2 in (114 mm) stroke; 3, 5 and 5 1/2 in also sold | Gas lift stroke, seat lowest to highest | unchecked, search summary | D |
| Seat height, standards | 15 to 22 in (HFES 100); 14.8 to 20.2 in (BIFMA G1) | The range a chair should cover | unchecked, search summary | E |
| Seat width | 19 1/2 in (495 mm) | "Seat width" | proposed | I |
| Seat depth | 18 in (457 mm) | "Seat depth" | proposed | I |
| Back height, task | 572 mm, from 39 in overall less 16 1/2 in seat | Seat top to back top, as a difference | unchecked, search summary, worked out | F |
| Seat height, executive | 17 to 21 3/4 in (432 to 552 mm), so a lift of 121 mm | Floor to top of seat | proposed | H |
| Seat, executive | 20 1/2 × 19 in (521 × 483 mm) | "Seat width" × "seat depth" | proposed | H |
| Back height, executive | 737 mm, from 46 in overall less 17 in seat | Seat top to back top, as a difference | proposed, worked out | H |
| Arm height | 8 in (203 mm); 8 5/8 in on a second chair | "Arm height", read as above the seat | proposed; measuring point read | H, I |

The two opened chairs are both high-back. The second (I), a "high back swivel task chair" with a low 15 to 18 in seat, gives the default's seat width and depth, since seats vary little between back heights.

**Estimates**, unchecked, from general knowledge and photos: leg width (50 mm), seat thickness (75 mm; 100 mm on the executive), cushion round, back width (0.9 of the seat), back thickness, back gap (130 mm; 20 mm on the executive), back lean (12°), tilt (15°), tube (35 mm), the mechanism's size, the column cover's width, the t-arm pad's size and the lumbar pad. The 65 mm top of the caster range is a guess at the larger "rollerblade" casters, not seen in any source.

**Ranges.** The seat height range keeps a chair's lowest seat inside the standards' range. The tightest corner is a low seat (380 mm) with the thickest cushion, the tallest hub and the biggest casters: the column then shows only about 27 mm under the mechanism, which a short gas lift really does. The executive's back height and back gap take their own ranges (revision 0.2), so the task chair's stay its own. The back lean and tilt together reach 40°, a back well past the base; a still model doesn't tip.

**The era.** Gas lifts and the five-legged base became usual on office chairs in the 1970s, by general knowledge; Wikipedia's office chair page (J), opened, dates neither. The mesh back's start is the mid 1990s, also general knowledge. Both are estimates.

The best next sources: BIFMA G1-2013 and ANSI/HFES 100-2007 (paywalled; only a preview and summaries were seen); a maker's spec sheet for a mid-back task chair; the full pages behind F and G.

## Sources

- A. 28 in replacement office chair base, Φ710 mm, 50 mm column hole, 100 mm high, 11 × 22 mm caster sockets: https://www.lowes.com/pd/-/5016114549 (search summary only; several other listings of 28 in bases agree)
- B. Safco Task Master workbench chair, 26 in steel base: https://www.officedepot.com/a/products/536629/Safco-Task-Master-Economy-Workbench-Task/ (search summary only)
- C. Twin-wheel office chair casters, 50 mm, 11 mm stem, 60 mm mount height: https://uk.rs-online.com/web/p/castor-wheels/7956240 and https://www.manomano.co.uk/p/pack-of-5-50mm-two-wheel-office-chair-caster-11mm22mm-office-chair-caster-wheel-quiet-smooth-glide-swivel-casters-for-carpet-tile-hardwood-floors-81171684 (search summaries only)
- D. Replacement gas lift guide, 50 mm outer cylinder, 28 mm piston, strokes of 3 to 5 1/2 in: https://home.lazada.sg/key-specifications-to-check-when-buying-a-replacement-chair-gas-lift-sg/ (search summary only)
- E. WELL standard's summary of BIFMA G1 and HFES 100 seat heights: https://standard.wellcertified.com/v8/node/24535 (search summary only)
- F. Diffrient Smart task chair, seat height 16 1/2 to 20 3/4 in, overall 39 to 43 1/4 in, seat 19.29 in wide: https://uci.utah.gov/?p=10376 (search summary only)
- G. HON ComforTask 5903, seat height 16 1/2 to 21 1/2 in: https://www.officedepot.com/a/products/593593/HON-ComforTask-5903-Multi-Task-Chair/ (search summary only)
- H. San Marco Original High-Back, a state buying list's executive chair: https://www.nj.gov/deptcor/products/furniture/seating/subproducts/executive_2.inc (opened 2026-12-07). Height 46 to 50 3/4 in, seat height 17 to 21 3/4 in, seat 20 1/2 × 19 in, arm height 8 in, waterfall seat, tufted roll back, knee-tilt control.
- I. San Marco Stanza, high back swivel task chair: https://www.nj.gov/deptcor/products/furniture/seating/subproducts/executive_3.inc (opened 2026-12-07). Height 46 to 49 1/4 in, seat height 15 to 18 in, seat 19 1/2 × 18 in, arm height 8 5/8 in, swivel-tilt with lock.
- J. Office chair, Wikipedia: https://en.wikipedia.org/wiki/Office_chair (opened 2026-12-07). Swivel chairs on casters go back to the 1800s; no date for the five-legged base or the gas lift.

## What writing this taught us

Proposed 2026-12-07. The manager moves each lesson to the place named.

1. **Borrowing one step for one detail isn't enough here, but borrowing steps for named pieces is.** The casters already borrow the spun profile, a detail. The cushions are different: they carry a must-have, and no step of the tube frame builds them. A recipe per part as a new field isn't needed yet (no new field until a third spec needs one). What the spec needed was smaller: keep the recipe line for the recipe that lays the object out and gives its states (the tube frame), and let a piece built another way name that recipe's steps in its own layout line or phrase. Goes to map part 5, as a rule for every recipe, moved from the [spun profile](../recipes/spun-profile.md) page where it sits now: *"A recipe may borrow another recipe's steps, for one detail or for whole named pieces. The recipe line names the recipe that lays the object out. A piece built another way names that recipe's steps in its layout line or phrase, with what those steps don't make."*
2. **A borrowed piece's build facts go in the block.** The template says the builder reads the Shape prose only where a recipe page says so, and the tube frame's page says so only for which sizes drive the others. So the cushions' crown, waterfall front and curved back sides went into the seat and back layout lines, and the prose only explains them. Goes to the template's Layout rule, one clause, with lesson 1.
3. **Upholstered pieces will want a recipe of their own.** The soft lump doesn't fit foam: it is built by gravity, with a neck and a ground patch. The panel box's box and edge rounds come close, plus a crown, a waterfall edge, curved sides and a welt seam. The couch, loveseat, armchair, recliner, ottoman, booth seat, mattress and car seat would all use it. Goes to map part 5 as an open line: *"(open) A padded slab recipe for upholstered pieces, once a second object needs it; the office chair borrows the panel box's steps 1 and 2 for now."* Recommendation: make the couch the next upholstered spec, to test it.
4. **The shared Caster has no twin-wheel design.** An office chair's caster is two small wheels side by side under a hood, on a stem, 50 to 65 mm, far under the shared row's 100 to 152 mm. Goes to the [shared lists](../shared-lists.md), Shared details, Caster row: add the design *"twin wheel: two wheels side by side under a rounded hood, on a stem, 50 to 65 mm, default 50 mm; its top about 1.2 diameters off the ground"*, and a clause in the tube frame's step 5 that a twin-wheel caster has a hood, not a fork and top plate.
5. **Foam has no material row.** It shows only when torn or burned, but then it is the main color. Goes to the shared lists, Materials, proposed: *Foam | Crumbles, tears | Yellows, then browns and goes powdery | No | Yes | Yes.* Also needed by the couch, mattress and car seat.
6. **Vinyl has no material row, a second time.** The lawn chair asked for it (its lesson 6) only if the vinyl chair was wanted; the office chair needs it outright. Goes to the shared lists, Materials: *Vinyl | Splits, cracks, peels from its cloth backing | Fades, goes sticky then brittle, cracks in a web, flakes off in patches | No | Melts | Some.*
7. **A variant's size in mm must sit in its object's range.** The check flags a variant's anchor outside the range, and the template allows a variant its own range only for a share. So the executive's taller back widened the task chair's back height range. That works here, but it was found only by the check. Goes to the template's Variants rule, one sentence: a variant's size in mm sits inside its object's range; widen the range, or write the size as a share so the variant can give its own.
8. **Melted means burned on every assembly.** The lawn chair, the hand truck and now the office chair each say in their prose that melted burns the soft parts away and blackens the metal, which isn't what the shared Melted row says (a lump down to half its height). That is three specs. Goes to the shared lists, Damage shapes: add to Melted, *"On an assembly, soft parts burn away to the frame, plastic parts slump and metal blackens; the frame keeps its shape."* Or a row of its own, Burned.
9. **The check's size class misses a height made by adding.** The chair's height, about 1 to 1.3 m, is a sum and isn't written, so the check classes it by the base (710 mm) and the executive's back (737 mm). Both are medium, so nothing changed. An object whose sum crossed 1.5 m would be classed wrong. Goes to the template's known limits, beside the one about states, and to the check's owner as a note.
10. **"Mesh" means two things.** The docs say "mesh" for a model's shape ("outline in the mesh") and for wire or fabric mesh. On a mesh-back chair the two meet. Goes to [words.md](../../../docs/words.md): say "the model" for the shape, and keep "mesh" for the material.
11. **Two kinds of state don't combine.** Lowered and raised, and upright and tilted, would make four states. The spec keeps three, tilted only when lowered, because a chair is found that way. Only about this object for now. Goes nowhere, unless a second spec needs two kinds of state at once.
12. **Picks and variants split cleanly.** Arms none, fabric or vinyl, and the three bases change no size, so they are picks; the executive and mesh back change sizes or parts, so they are variants. The template's rule held. Goes nowhere.

## Revision 0.2, 2026-12-07: lessons moved up

The owner agreed the lessons above on 2026-12-07, and the spec manager moved them into the shared docs. This revision aligns the spec with them.

- **Burned, not melted.** The shared lists now have a Burned row for fire; Melted is plastic that softens and droops. The chair after a fire is `burned`. Melted is dropped: a chair's plastic softening without a fire doesn't read as a damage of its own.
- **The cushions' borrow** is written as map part 5 now says: each cushion's layout line names the panel box's steps 1 and 2 it borrows, and its build facts stay in the block.
- **Twin caster.** The casters are the shared caster's twin wheel design. The spec's own `caster diameter` and the hood's description are dropped, since the shared row now holds the 50 to 65 mm range, the 50 mm default and the height.
- **The executive's own ranges.** The template now lets a variant give its own `{anchor, range}`, so the executive's back height and back gap take their own ranges, and the task chair's ranges go back to its own back: 450 to 650 mm high, 60 to 200 mm gap.
- **Gaming chair** left out of the other names, as the owner set it aside.
- **Open** loses what the shared docs now settle: the caster, foam and vinyl, the borrow, the four-legged chair and the gaming chair.

## What the revision taught us

13. **A variant's own range kept the default honest.** Widening the task chair's ranges to hold the executive had let a task chair grow a 0 mm back gap and an 800 mm back. With the variant's own range, each chair keeps its own. Goes nowhere: the template now says it.

## Revision 0.3, 2026-12-07: first probe

From the probe report (`field-guide/probes/office-chair/report.md`, probed 2026-12-07) and the fixes the owner agreed the same day. The chair read as an office chair at 2 m and 10 m, and every size measured within 1 mm, but 65,024 of 131,072 range corners broke, on the back's round, the lift against the column and the t-arm pad against the back. Loop arms on a metal base also passed 1,500 triangles.

### What changed

- **Plain slabs.** The cushions are plain padded slabs: the crown, the waterfall front, the back's forward-curving sides and the executive's back rolls are gone. They wait for the padded slab recipe, which the couch will test; the spec's Open says so. The probe found the borrowed panel box steps gave the slab, but a builder had to invent the grid for each of those shapes.
- **Each cushion its own round.** `cushion round`, a share of the seat thickness, didn't fit the thinner back. Now `seat round` is a share of the seat thickness and `back round` of the back thickness, each at most half. Both thicknesses include the 12 mm shell, so at the thinnest back (0.7 of a 50 mm seat, 35 mm) the cushion's side is 23 mm and the round 17.5 mm. The mesh back drops `back round` with `back thickness`.
- **The column runs through the hub.** The column now starts at the hub's bottom, level with the leg tips. Its length is the seat height less the casters, the mechanism and the seat thickness, at least 160 mm at the worst corner (380 mm seat, 100 mm thick), against a 127 mm lift at most. Raised, the tube stays at least 30 mm inside its cover and hub. The hub runs from the tips' level up to the hub height, the way a replacement base's 100 mm height reads (A).
- **Plain legs on every base pick.** The metal picks' rounder legs cost 70 triangles, which put loop arms on a metal base at up to 1,524. Now the base picks change only the surface. Loop arms on metal come to about 1,454 at most, before the plain slabs save more. No exception needed.
- **The executive's back is never wider than its seat.** Its back width range ends at 1, not 1.05, so the loop arms, running just outside the seat, pass outside the back. The object's back is never wider than the seat either.
- **The t-arm's place.** The post is bolted 60 mm in from the seat's side, at the seat's middle front to back, its pad centered over it and outside the seat. At the shortest seat the pad's back end is 80 mm ahead of the seat's back edge, and the back is never wider than the seat, so they can't meet. The clash came from the back's curved sides, now gone.
- **Loop arms** start 60 mm in from the side under the seat's front third and end in a tab bolted to the back shell's side, so a back narrower than the seat still meets them.
- **The twin caster's wheels and hood**, as the probe built them: each wheel a quarter of its diameter wide, the two touching, under a hood that is half a round over both, open below; the stem half a tip's width in from the leg's end. The shared Caster row doesn't say this yet (lesson 15).
- **Left and right.** The lift lever is on the sitter's right, written as -X. The probe had put it on +X.
- **Bent and snapped.** Bent now kinks the spine sideways toward +X as well as back, so the back hangs askew and reads as broken from the front; the probe's backward kink looked like a recline. With loop arms, which hold the back, bent kinks the +X loop arm instead. Snapped with loop arms tears their tabs out with the back, leaving the arms' back ends free.
- **The mechanism tilts** with the seat, with its lever and knob, as the probe guessed.
- **Flat bars are 8 mm thick.** At a 25 mm tube, the tube frame's default flat bar is 5 mm, under the 6 mm thin-part limit at 2 m, so the spine, arms and lever would have been printed. `bar thickness` sets them at 8 mm, about what a chair's steel arm bar is (an estimate).
- **The probe's other guesses written in:** base diameter as twice the reach to a leg tip, since five legs have no two tips opposite; the hub 2.4 leg widths across; the leg level over its socket for its last 1.2 tip widths; seat thickness at the middle; the back gap to the back's lowest point; the t-arm pad 25 mm thick and a loop arm's run padded the same; the lever's place and size; the tilt knob hanging under the mechanism's front; the lumbar pad 80 by 12 mm; the mesh back's frame with the back's sizes as its outside; and the cushions' tops in the top half of the texture sheet, as the panel box's front.
- **Must-have 1** now says the base is raised on small casters. The probe found they read as small dark lumps at 2 m, which is how a real chair's read.
- **Three variants, with arms as a pick**, as intended: armless changes no size, so it is the arms pick's `none`, not a fourth variant.

### What the revision taught us

14. **A size that rides on a shell must leave room for it.** Both cushion thicknesses include the 12 mm shell, so a round of half the thickness could only fit because the thinnest thickness is still over twice the shell. Only about this object. Goes nowhere.
15. **The twin caster needs its wheel width and hood in the shared row.** Goes to the [shared lists](../shared-lists.md), Caster row, twin wheel: *"each wheel a quarter of its diameter wide, the two touching, under a hood that is half a round over both, open below"*.
16. **Left and right need an owner.** "Right" on a chair can mean the sitter's or the viewer's. Goes to map part 3, Axes: *"Left and right are as you face the object's front, -X on the left. A spec that means the user's side says so."*
17. **The tube frame's flat bar falls under the thin-part limit at small tubes.** A fifth of a tube under 30 mm is under 6 mm, the medium class's limit. Goes to the [tube frame](../recipes/tube-frame.md) Defaults, flat bar: *"never thinner than its class's thin-part limit; a spec may give its own thickness."*
18. **A damage that must read from the front can't only bend toward the back.** A kink straight back reads as a recline. Goes to the shared lists' Bent row as a note: *"a kink that would read as a pose, like a back leaning back, turns partly sideways."*
19. **A part a pick adds can hold another part up.** Loop arms bolted to the back changed what bent and snapped do. Only about this object. Goes nowhere.
20. **A column that telescopes runs through what holds it.** Measuring the column from the hub's top made the lift outrun it; from the hub's bottom, as a gas lift really sits, it never does. Only about this object for now; a probe check that a stroke is shorter than its tube is a tool note for the probes.

## Revision 0.4, 2026-12-07: quick check on draft 0.3

From the quick check at the end of the probe report (`field-guide/probes/office-chair/report.md`). Every 0.3 fix held: range ends 0 of 36, range corners 0 of 262,144, slides 33 of 33, the highest pick build 1,472 triangles. The plain slabs freed enough triangles that the step to 16 sides now fits. This revision only answers the guesses the probe still had to make.

- **The loop arm's tab** carries on from the level run's end, in until it meets the back shell's side (the frame's side on the mesh back), then back 40 mm flat along the middle of that side, bolted there. The 40 mm is an estimate, a bolt's room.
- **A loop arm starts** a sixth of the seat depth back from the seat's front, the middle of its front third, 60 mm in from the side, as the probe guessed.
- **A bent loop arm** kinks halfway up its front upright, outward toward +X, so its back end swings out and down clear of the seat. The probe's downward kink left the pad 6 mm above the seat's back corner and read only as a drooping arm.
- **A bent spine** kinks toward halfway between +X and the back.
- **Snapped** leaves a 30 mm stub, as the probe built it. Each broken end, the stub's or a torn tab's, takes the texture's broken-edge spot.
- **The twin caster's stem** is 11 mm, the common stem in the listings (C), hidden in the socket. The hood clears the wheels by 2 mm at each side and above, as the probe built it.
- **The leg's level run** of 1.2 tip widths is counted from where its bend ends. **The tilt knob's front** is flush with the mechanism's.
- **Open** now notes the tightest corner: seat height 380, seat thickness 100 and lift 127 leave 160 mm of column against the lift plus 30 mm, only 3 mm spare. It holds, but a taller mechanism or caster would break it.

### What the revision taught us

21. **The 0.3 rules held at every corner on the first rebuild.** Answering each probe guess with a size or a place, rather than a new idea, is enough for a quick check. Goes nowhere.
