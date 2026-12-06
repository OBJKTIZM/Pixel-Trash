# Shopping cart: reference

Background for the spec in [shopping-cart.md](shopping-cart.md), which is the spec. Research, sources, reasons and lessons from writing it on 2026-12-04. Nothing here needs reading to build a cart. Words are defined in [words.md](../../../docs/words.md).

Everything here is proposed.

## Why this object

It was picked to test the fourth complexity, the assembly: an object made of parts with their own sizes, joined in a fixed way. The question was whether the template can say how parts connect and which sizes drive others. It can, partly: ratios carry the driving sizes, and the prose carries the connections. Neither has a field of its own.

It is also one of the most recognizable post-apocalyptic props. A cart is a symbol of people carrying their whole lives with them.

## The cart style

The spec covers the nesting wire cart: a tapered basket with a swinging back gate, so carts slide into one another. The nesting cart dates from 1946 (F). Earlier folding carts, from 1937 (F), held two loose baskets on a folding frame; they would be another object or an early variant. Molded plastic carts and two-tier carts are left open.

## Sizes

US makers publish sizes in inches and baskets in cubic feet. The overall sizes come from one maker's spec sheets (A, B). Height is to the top of the handle. The 180 liter trolley is a European listing (C).

| Size | Value | Where measured | Status | Source |
|---|---|---|---|---|
| Standard cart, 6.3 cu ft | 39 11/16 × 22 13/16 × 40 in (1008 × 579 × 1016 mm) | Outside, length × width × height | proposed | A |
| Handle width, standard | 23 1/4 in (591 mm) | Across the handle | proposed | A |
| Basket length, standard | 31 1/2 in (800 mm) | Basket; not stated where | unchecked, where unclear | A |
| Basket width, standard | 16 9/16 in (421 mm) | Basket; not stated where, likely the floor or the front, since it is much less than the outside width | unchecked, where unclear | A |
| Basket depth, standard | 26 7/16 in (672 mm), listed as "basket height" | Basket; read as depth, since a rim that low would sit below the waist | unchecked, where unclear | A |
| Caster diameter | 5 in (127 mm) | Wheel diameter | proposed | A |
| Compact cart, 3.5 cu ft | 33 7/16 × 18 7/8 × 38 3/16 in (849 × 479 × 970 mm) | Outside | unchecked, from a search summary | B |
| Handle width, compact | 20 1/2 in (521 mm) | Across the handle | unchecked, from a search summary | B |
| Basket width, compact | 13 5/8 in (346 mm) | Basket; not stated where | unchecked, from a search summary | B |
| Large cart, 8.5 cu ft | 41 3/4 × 23 1/4 × 43 5/16 in (1060 × 591 × 1100 mm) | Outside | unchecked, from a search summary | B |
| European trolley, 180 l | 1060 × 600 × 1040 mm | Outside | proposed | C |
| Frame tube | About 25 mm | Tube diameter | unchecked, estimate | None found |
| Wire | About 5 mm | Wire diameter | unchecked, estimate | None found |
| Wheelbase | 0.8 of length | Between caster centers, front to back | unchecked, estimate | None found |
| Rim height | 0.9 of height | Ground to basket rim | unchecked, estimate | None found |
| Rack height | 0.15 of height | Ground to bottom rack | unchecked, estimate | None found |
| Front taper | 0.75 of basket width | Basket front width | unchecked, estimate | None found |
| Nest step | 0.25 of length | Length each extra cart adds to a row | unchecked, estimate | None found |

The handle width is a little more than the overall width on the standard cart. The maker's overall width likely leaves out the handle; the difference is 12 mm and changes nothing.

The best next sources: the maker's spec sheets (B), which are PDFs with no text to read, for the compact and large carts; and the European maker's catalog (D), which has full tables with nesting sizes but was too large to fetch.

## Sources

- A. Regency supermarket cart, 6.3 cu ft, product page: https://www.webstaurantstore.com/regency-supermarket-gray-grocery-cart-6-3-cu-ft/460SHPCRT64G.html
- B. Regency cart spec sheets, 3.5 and 8.5 cu ft: https://www.webstaurantstore.com/documents/specsheets/regency_mobile_products_460shpcrt35_specsheet_2.pdf and https://www.webstaurantstore.com/documents/specsheets/regency_mobile_products_460shpcrt85g.pdf (opened 2026-12-04, but the PDFs have no text to read; sizes seen only in a search summary)
- C. A used 180 liter trolley listing: https://www.meinex.de/en/shopping-trolley-caddy-180-liters-promotional-item-used (opened 2026-12-04; confirms 1060 × 600 × 1040 mm, from the maker's data)
- D. Wanzl shopping trolley catalog: https://www.wanzl.com/Downloads/Prospekte/Retail/1193_Shopping-trolleys_EN.pdf (too large to fetch, not read)
- E. ASTM F2372, the US safety standard for shopping carts, covers the child seat and its restraint, not sizes: https://store.astm.org/f2372-15r21.html
- F. Shopping cart history: https://en.wikipedia.org/wiki/Shopping_cart (opened 2026-12-04). Goldman's folding basket carrier, 1937; Watson's nesting cart, devised 1946 and patented 1949

## What writing this taught us

Each lesson was moved up by the manager session on 2026-12-04, to the place named. All are proposed.

1. **An assembly needs a place for how parts connect.** The template had loose parts and fixed details as lists of names, but nowhere to say where each part sits and what it joins. Here it went in the prose under Shape, as a list. Went to the template rules: an assembly says under Shape how its main parts connect, and each part is one phrase with what it joins.
2. **Ratios can carry "which sizes drive the others".** Wheelbase, rim height, rack height, front taper and nest step are all ratios of a main size. That covers simple driving rules, but not sums like "rim height minus basket depth gives the basket floor". Went to map part 3, waiting for a third spec.
3. **Some parts move but don't come off.** The back gate and the child seat are hinged. Went to the parts test in [words.md](../../../docs/words.md): a part that moves is a fixed detail, and its positions are states.
4. **A see-through texture for wire mesh.** The wire grid can't be modeled within budget, so it is a cutout texture on flat panels seen from both sides. Wire baskets, fences, grilles and racks will all need it. Went to map part 3, rules for every object, so the spec no longer lists it as an exception.
5. **Thin round parts need fewer sides than the class default.** Tubes read as round with 6 sides at 2 m. Went to [shared-lists.md](../shared-lists.md), size classes: sides go by the part's own thickness.
6. **A finish isn't a material.** The cart is chrome- or zinc-plated steel, or painted, and each ages differently. Went to [shared-lists.md](../shared-lists.md), Finishes; the spec names its finish as a pick.
7. **A new recipe: tube frame.** Bent tubes swept along paths, joined at nodes, with flat panels of see-through wire or webbing. It could also cover the hand truck, wheelbarrow frame, lawn chair, wire shelf and bike frame. Went to map part 5.
8. **The caster is a shared part.** It is the same on every variant and on many other wheeled objects. Went to [shared-lists.md](../shared-lists.md), Shared details.
9. **Rows of nested carts are the pile builder's work.** The spec only gives the nest step, so a builder knows how far apart to put them. Goes to map part 3, next to the pile rule, if more nesting objects turn up (chairs, buckets, cups).
10. **No new damage shapes were needed.** Bent, crushed from the side, flattened, snapped and melted were all on the list. The check accepted a list of three materials and free-text exceptions without trouble.

## Revision 0.2, 2026-12-04: format 5

No probe report; the owner approved the changes on 2026-12-04. The recipe line now uses the fixed words, `{name: tube frame, panels: see-through, rolls on: casters}`. The paths moved from the Shape prose into a `layout` list in the block, one line each for the side tubes, base frame, handle, basket and basket edges, since a builder reads only the block. The prose keeps the reasons and which sizes drive the others. Text the shared docs now hold was dropped: the wire grid as a see-through texture, and 6 sides on thin tubes. The cart's front is its direction of travel, by map part 3; the spec said nothing that clashed. The bends, grip sleeve and caster shares come from the [tube frame](../recipes/tube-frame.md) page's defaults; the cart's own sizes don't differ from them, so none is written.

| Size | Value | Where measured | Status | Source |
|---|---|---|---|---|
| Rim wire | About 8 mm, 7 to 10 | Diameter of the wire round the basket's top and down its corners | unchecked, estimate | None found |

The rim wire is new. The 5 mm grid wire is under the thin-part limit at 2 m (about 6 mm), so it goes in the see-through texture. Without a thicker wire at its edges the basket would have no outline in the mesh. The tube frame recipe's report flagged the "thicker wire rim" as a size no spec gave. Its range stays above the limit.

Which casters swivel moved from the prose into the caster's phrase, for the same reason as the layout: the front two swivel, the back two are fixed.

## What the revision taught us

11. **The layout list held every path in short lines.** Five lines replaced the "How the parts connect" list, and nothing that a part's phrase already said had to be written twice. Goes nowhere: the template's layout rule holds.
12. **The thin-part limit can take a part out of the mesh that the outline needs.** The basket's edges were one wire with the grid; under the limit the whole basket would be texture only. A see-through panel needs an edge in the mesh, a tube or a thicker wire. Goes to the [tube frame](../recipes/tube-frame.md) page, step 5: a see-through panel's edges are a tube or a wire above the limit; a spec names that wire's size.
13. **Anything a builder needs from the prose goes in the block.** Which casters swivel was prose only. Goes nowhere new: the template's variants rule already says it; this was a miss in writing.

## Revision 0.3, 2026-12-05: probe report and format 6

From the probe report (`field-guide/probes/shopping-cart/report.md`, probed 2026-12-04) and the rules agreed 2026-12-05. The probe's cart looked right but couldn't nest, its back frame hung in the air, three variants had one basket, and about 4 in 5 range corners didn't fit.

### What changed

- **A frame that nests, and holds its back up.** Each side tube is now one bent tube: a bottom run from the front corner back over the casters, turning up above the back casters into an upright to the handle. The back casters sit under the bends, so the uprights hold the back. Nothing joins the two sides low at the back, so the next cart rolls in. The basket and the bottom rack are held only at the back, from the uprights and the bends, with nothing under their fronts. This is how real nesting carts are built, as far as photos and general knowledge go; unchecked.
- **Nesting rules.** Every part below the rim gets narrower or higher toward the front by more than a tube over one nest step: the bottom runs close in to the base front width, the basket's sides to the front width, and the floor and rack rise toward the front by the floor rise. The gate swings up by the gate swing, a new angle size, and rests above the next basket's rim. The child seat moved to the gate's inside face, so it ends up on top when the gate swings. A `nesting` layout line says what passes where.
- **Sizes tied together.** Basket length, width and depth are now shares of the length, the width and the rim height; the front taper is renamed front width; the handle width is a share of the width with a range, since it is a little wider on two variants. The caster diameter is gone: the cart uses the shared caster's default. The rack height is gone too: the rack sits a tube above the bottom runs, which sit on the casters.
- **Where the outline reaches.** Length from the back of the handle grip to the front of the corner bumpers, which now stick forward past the swiveling caster wheels and no wider than the tube, so they don't catch the next cart. Width across the side tubes at the back. The wheelbase runs from the front corners to the bends.
- **Variants.** The capacities left the names, since the basket shares don't give them exactly (see below). The coin lock is in the European trolley's own loose parts, with a size, and that variant fixes the ad panel to the basket front. The compact cart's handle and basket width are shares.
- **Readable gate.** The gate has its own rim wire frame, and the spec stores a hero angle from behind, which shows the gate, the handle and the ad panel and makes the taper read more.
- **Format 6.** Gate swing and seat swing are angle sizes; the first pick is the default; the bottom rack switch starts off. Picks: the ad panel's place.
- **Child seat, damage, tints.** The seat's hinge drop and flap depth are shares; the leg holes are a fixed detail in the gate. One line each on how far bent, crushed and snapped go. The frame tint covers the basket.

### Corners, worked by hand

Not built: worked from the shares, at the worst ends of each range. The nest step is a quarter of the length and the basket length 0.79 of it, so the clearances below don't depend on the length.

| What must clear | Clearance at the worst corner | Needs |
|---|---|---|
| Basket side inside the next basket's side, each side | 0.035 of the width: 15.6 at 450 | a rim wire, 10, and a gap |
| Bottom run inside the next cart's run, each side | 0.086 of the width: 38.7 at 450 | a tube, 32, and a gap |
| Floor above the next floor, rack above the next rack | 0.019 of the height: 17.9 at 950 | the rack's rim wire, 10, and a gap |
| Rack under the floor, at the back | 49 at height 950, tube 32 | the rise over one step, 18, plus a rim wire |
| Basket between the uprights | 17 each side at width 450, handle 0.95 | a bracket |
| Gate above the next rim | 17.5 at gate swing 95 and the shortest cart | the gate's frame wire and the rim wire |

So every corner nests, on these rules. The probe's four range failures:

| Probe failure | Corners | Now |
|---|---|---|
| No room for the handle behind the basket | 1,024 | The basket length is 0.79 of the length; the handle is on the uprights behind it |
| Basket wider than the side tubes at the handle | 768 | The basket is 0.73 of the width; the uprights are at least 0.95 of it apart |
| Bottom rack lower than the top of the casters | 512 | The rack sits a tube above the bottom runs, which sit on the casters |
| No room between the basket floor and the base | 384 | The depth is 0.66 of the rim height, so the floor clears the rack at every corner |

The basket depth share is lower than the maker's "basket height" (672 mm on the standard cart; the share gives 603). Either that size is measured to something below the floor or the cart sits higher than the shared caster; it is unchecked either way.

### Capacities

Worked from the shares, with the taper and the floor rise: standard about 164 l (5.8 cu ft, named 6.3), compact about 108 l (3.8, named 3.5), large about 191 l (6.7, named 8.5), European about 183 l (named 180). The order is right and three are close, but the large cart falls short, so the names no longer carry capacities; a large basket that holds its name would need its own shares, unchecked.

### Report items

| # | Item | Done |
|---|---|---|
| 1 | What lets carts nest | The frame and nesting rules above, and the gate swing |
| 2 | Basket sizes per variant | Shares of each variant's outline; capacities out of the names |
| 3 | Side tubes' bends, the back of the base, the rack's ends | Side tubes and bottom rack layout lines |
| 4 | What width and length reach; where the wheelbase sits | Sizes comment and the side tubes line |
| 5 | Ranges tied together | All basket sizes are shares; the rack follows the caster |
| 6 | Coin lock in the European trolley | Done, with a size |
| 7 | Front taper's name | Now front width |
| 8 | Gate readable at 2 m | Its own rim wire frame, and a stored hero angle |
| 9 | Child seat | Hinge drop, flap depth, seat swing, leg holes in the gate |
| 10 | Ad panel place, bumper and coin lock sizes | A pick, a size by share; the bumper's reach in its phrase; the coin lock width |
| 12 | Basket tint | The frame tint covers it |
| 13 | How far bent and snapped go | Goes together |
| 11 | Wire spacing | Skipped: the recipe's eight wires across stands |
| 14 to 16 | Caster height against the rack, see-through at a distance, a shine map | Skipped: aimed at the recipe and shared docs. The recipe's caster row is followed here: the rack sits above the caster's top plate. |

### What the revision taught us

14. **An object that nests needs every part below its rim to narrow or rise toward the front.** A cart is mostly inside the cart ahead, so each part meets its own twin; a taper or a rise over one nest step must beat that part's thickness. Goes to map part 3, proposed, beside the pile rule: an object that nests names its nest step, and its spec checks each part against its twin one step on. Chairs, buckets and cups will need it.
15. **Whatever must let the next object in is held from one end only.** The basket and the rack hang from the back, and nothing low joins the sides at the back. Only about this object. Goes nowhere.
16. **A hero angle from behind can show more than the front.** The gate, handle and ad panel are all on the back, and the taper reads more when the narrow end is farther away. Goes nowhere: the map's hero angle rule allows it.
17. **A shared default can replace a spec's size.** The caster diameter matched the shared default, so it left the block, and the rack's height follows the caster row in the recipe. Goes nowhere: the shared lists say it.
18. **A part on a moving piece goes on the side that ends up out of the way.** The child seat on the gate's inside ends up on top when the gate swings in. Only about this object. Goes nowhere.

Format 7, 2026-12-05: tints as picks. Frame and basket silver when plated. Unchecked, guessed: red when painted, the handle grip and child seat red, the bumpers gray.
