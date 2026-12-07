# Drink can: reference

Background for the one-page spec in [drink-can.md](drink-can.md), which is the spec. This file keeps the research, sources, reasons and lessons from writing it on 2026-12-02, and from revising it on 2026-12-04 after the Field Guide's probe built it (section 17). Nothing here needs reading to build a can. Words are defined in [words.md](../../../docs/words.md).

**Mostly proposed.** Points the owner agreed on 2026-12-02 are marked **agreed**; everything else is **proposed** or **open**. The **From** column names the Field Guide card or research fact behind a value, so it is clear which demos earned their place.

Sizes for the standard can come from a can supplier's spec sheet and can-end drawings (section 5, sources at the end of it). Sizes marked *unchecked* are typical values from general knowledge or a single web page. Nobody has measured a can by hand yet.

## 1. Identity

| Field | Value | Status | From |
|---|---|---|---|
| ID | Not assigned. It must never contain a group or tag | open | database.md |
| Plain name | Drink can | proposed | words.md example |
| Also called | soda can, pop can, beer can, tin can, tallboy | field agreed, names proposed | section 16 |
| Group | Packaging | proposed | catalog.md |
| Category | Drinks (was Drink containers until the 2026-12-02 regroup) | proposed | catalog.md |
| Spec version | 0.6 (0.5 was probed on 2026-12-04) | proposed | Per-asset versions (maybe) |
| Status | Draft, waiting for the owner's review | proposed | Coverage tracking |

## 2. Description

A sealed metal cylinder that holds one serving of soda or beer. It narrows at the top to a rim, with a lid that is opened by a tab or ring. The printed label covers the whole side. In a ruined world it is the most common piece of litter there is: thrown from cars, left at camps, crushed underfoot, reused as a cup, an ashtray or a stove.

Status: proposed.

## 3. Tags

Recorded by hand. Values come from the shared lists, which are still open.

| Tag | Value | Status | From |
|---|---|---|---|
| Material | Aluminum (main). Steel on the two oldest variants | proposed | database.md |
| Form | Spun | proposed | database.md |
| Size | Per variant, in section 5 | proposed | Real-world dimensions |
| Place | Roadside, ditch, parking lot, campsite, kitchen, bar, gas station, beach, junkyard | proposed | database.md |
| Use | Drinking | proposed | database.md |
| Era | About 1935 to now, narrowed per variant | proposed | Era as a parameter |
| Waste stream | Household recycling | proposed | database.md |
| Damage | Whole, dented, side crushed, end crushed, flattened, torn, shot | proposed | Material-based damage |

**Derived tags** (worked out, not tagged):

| Derived tag | Result | Note |
|---|---|---|
| Size class | Small (longest side 85 to 160 mm) | Class limits are a Field Guide guess: tiny up to 5 cm, small up to 30 cm |
| Broad material | Metal | |
| Burnable | No | The label paint burns, the can doesn't |
| Floats | Open | Sealed or empty and upright it floats; opened it fills and sinks |
| Rusts | Steel variants only | Aluminum dulls and pits, it doesn't rust. So this tag belongs to the variant, not the object |
| Recyclable | Yes | |

## 4. Identifying features

The 2 or 3 things that must survive simplification, small sizes and damage.

| # | Feature | Status | From |
|---|---|---|---|
| 1 | Tall plain cylinder, about 1.8 times as tall as it is wide, printed all the way round | proposed | Identifying features |
| 2 | A rim at the top, with a lid set slightly below it. On necked variants the top narrows before the rim | proposed | Identifying features |
| 3 | The tab or ring on the lid, and its opening | proposed | Identifying features, Era-accurate details |

**Agreed:** must-haves are set on the object, and a variant can override them. Proposed override: the flat top (1950s) has no neck and no tab, so its features 2 and 3 are "a flat lid as wide as the body, with a seamed rim" and "two punched holes when opened".

Open: whether the tab and rim are slightly enlarged so they read at a distance. This depends on the style question (see section 15).

## 5. Measurements

In millimeters. Height includes the rim.

**Real sizes are a reference, not a target** (agreed). The recipe is a generator that makes many different cans. The real sizes below anchor it, so the standard can looks right and the ranges in section 11 stay believable. A model doesn't need to match them to a tenth of a millimeter. Building rounds to the nearest millimeter. Fine detail such as metal thickness, tolerances and seam specs is kept only as background.

**How cans are named.** Can makers name sizes in inches and sixteenths. "211" means 2 and 11/16 inches, the body. "202" means 2 and 2/16 inches, the lid. A standard can is a "211 body with a 202 end". The metric name of a 202 end is 52 mm. These names are labels, not exact sizes (source C).

**Sizes per variant**

| Variant | Diameter | Height | Lid (end) | Holds | Status | Source |
|---|---|---|---|---|---|---|
| Standard 12 oz, modern | 66.1 | 122.2 | 202 (52 mm) | 355 ml | proposed | A |
| 330 ml | 66 | 115 | 202 | 330 ml | proposed, unchecked | B |
| Sleek 12 oz | 57 | 155 | 202 | 355 ml | proposed, unchecked | B |
| Tall 16 oz | 66 | 157 | 202 | 473 ml | proposed, unchecked | B |
| Slim 250 ml | 53 | 134 | 200 | 250 ml | proposed, unchecked | B |
| Early stay tab, 1980s | 66 | 122 | 206 (57 mm) | 355 ml | proposed, unchecked | N, O |
| Pull ring, 1970s | 66 | 122 | 209 (62 mm) | 355 ml | open, unchecked | Field Guide era can; fits the steps in N and O |
| Flat top, 1950s | 66 | 122 | 66, as wide as the body | 355 ml | open, unchecked | Field Guide era can |

**Lid sizes shrank in steps** (N, O): 211, 209, 207.5, 206, 204, 202, and now 200 outside North America. A 66 mm body is necked to 57 mm for a 206 lid, 55 for a 204, 52 for a 202 and 50 for a 200 (N). The stay-tab years ran through 209, 206 and 204 lids before 202 took over in the 1990s, so a 1980s can's neck top was about 5 mm wider than today's. At arm's length that is about 9 pixels: a visible shape difference, so the early stay tab stays a variant with the 206 neck top, the middle of its years. The dates of each step are not sourced: unchecked.

**Profile of the standard can**, bottom to top. These are the points a spun recipe turns around the axis.

| Point | Size | Status | Source |
|---|---|---|---|
| Foot (the ring it stands on) | 48.3 across | proposed | A |
| Foot rise, from the foot's edge to where the wall reaches full width | About 10, written as 0.15 of the body diameter | proposed, unchecked | Estimated from A's drawing, which shows the shape but gives no size for it |
| Dome inside the foot | 10.7 deep, written as 0.16 of the body diameter | proposed | A |
| Body | 66.1 across | proposed | A |
| Neck height | 18.3 | proposed | A |
| Curve where the body turns into the neck | 7.1 radius | proposed | A |
| Top of the neck | 52.4 across | proposed | A |
| Flange, before the lid is seamed on | 56.6 across | proposed | A |
| Rim after seaming (the outer edge seen from above) | About 57 to 59 across | open | Between A's flange and E's lid curl. No source gives it. Seen from above, two images show the lid, rim and neck together about 62 across (L, M) |
| Rim width, how far the rim stands out from the neck top, all round | About 3, a fixed size: the seam doesn't grow with the body (the owner, 2026-12-04) | proposed, unchecked | Half of 58 minus 52.4: the middle of the row above. From above it reads as a flat ring about this wide |
| Lid panel below the rim top | About 6 deep | proposed | D, E (5.97 and 6.35) |
| Finished height | 122.2 | proposed | A |
| Wall height between the base curve and the neck | Not given | open | |
| Metal thickness, lid | About 0.2 | proposed | D. Not modeled; only matters for torn edges |

**Lid and tab** (stay tab, modern). The lid parts are named in source C.

| Part | What it is | Size | Status |
|---|---|---|---|
| Rim | The rolled seam where the lid meets the body | See profile | proposed |
| Countersink | The groove just inside the rim, about 6 mm deep | See profile | proposed |
| Center panel | The flat middle of the lid | About 49 across (L) | proposed, estimated |
| Opening | Panel scored so it pushes in. Hinged on the side under the tab, so it stays attached. Teardrop, pear or kidney shaped, by design | About 20 to 25 wide and 15 to 20 long (L, M, owner's photos) | proposed, estimated |
| Lid designs | Makers differ: tab width from 15.7 to about 19, opening shape, and the raised beads on the panel. The recipe picks one (agreed) | 2 or 3 designs per era | proposed |
| Tab | Flat lever with a finger hole at the lift end and a rivet near the middle. The other end, the nose, pushes the opening in | 25.0 long × 15.7 wide, about 1.6 to 1 (F). Shorter tabs exist, down to about 22 (F, G) | proposed |
| Tab thickness | Sheet metal, slightly thicker than the lid | 0.22 to 0.31 (H). Too thin to model | proposed |
| Tab height | The lift end sits more than 1.3 mm above the center panel and stays below the rim top, so a fingernail fits under it and cans still stack | Above 1.3, below the rim (I) | proposed |
| Tab position | The lift end sits close to the rim | Less than 7.6 from the outer edge (pasted research, source not named) | open |
| Finger hole | Rounded oval near the lift end, its edge pressed into a lip | About 11 × 7 (K) | proposed |
| Rivet | A small post pressed up out of the lid, flattened over a hole in the tab | Hole in the tab about 3.3 across (J) | proposed, unchecked |
| Coined ring round the rivet | A flat pressed circle on the lid, under the rivet | About 9 across (J) | proposed, unchecked |
| Rivet tongue | The part of the tab that carries the rivet, cut free on three sides by a C-shaped slot. The slot's outline is an arch about 9 wide and 7 long (K) | See layout below | proposed |

**Tab layout**, measured from the owner's photo of a loose tab (K), along its length from the lift end:

| Stretch | Length | Note |
|---|---|---|
| Solid band at the lift end | About 2.6 | |
| Finger hole | About 7 | Center about 6 from the lift end |
| Bridge between the two holes | About 2 | |
| Arch round the rivet tongue | About 7 | The rivet sits inside it, about 10 from the nose |
| Solid nose, with a pressed V-shaped bead | About 6.4 | |
| Side bands beside the holes | About 3.4 each | |

The photo has no ruler, so it was scaled to source F's 25.0 × 15.7 mm. Its own shape is a little longer (1.65 to 1 against F's 1.59 to 1), so this tab is either a bit narrower or a bit longer than F's, or the photo is slightly off square. Each size above may be off by about half a millimeter. The tongue on this tab has torn away, which leaves the arch open and shows the jagged tear. The tab's outer edge is rolled under, so it reads thicker than the metal is.
| Score line, beads, pressed words | Grooves and raised lines that only show as shading | Not modeled | proposed |

Tab sizes come from patents, and Ball, Crown and Ardagh tabs differ a little. The 25 × 15.7 mm tab fits the estimate from the owner's photos (about 25 × 14). The opening has two common sizes: standard and wide (large open end). The center panel and opening are estimated from rough images, which the owner judged good enough. Each may be off by a few millimeters. Status: proposed.

**What this means for the model** (proposed): the tab is one flat surface lifted about 1.3 mm above the lid panel, never above the rim. Its thickness and underside are left out, since they are hidden. At arm's length the finger hole is about 17 × 11 pixels, so it is cut into the mesh. The rivet (about 5 pixels), its coined ring, the C-shaped slot and the rolled edge stay in the normal map and color texture.

**Where diameters are measured** (proposed in the shared lists, 2026-12-04, from this can's probe): at the corners of the low-poly polygon, so the model's widest point is the real size. Across its flats a 12-sided can is 2.2 mm narrower. The neck top diameter is measured at the top of the neck, just under the rim; the probe had measured it at the rim's outer edge.

**Old lids** (all estimates, unchecked):

| Part | Size | Note |
|---|---|---|
| Pull ring | About 22 across, hole about 16 | A fingertip has to fit. One patent summary gives 16 to 18 mm for the finger ring of a tear-tab closure, not a can (search result, not read). No dimensioned can drawing was found |
| Flat top's punched holes | About 15 wide at the rim, 12 long toward the middle | A can opener (church key) hooks under the rim and punches a triangle. One to drink from at the front, one to let air in at the back |
| Steel cans' bottom | A seamed end like the lid: no foot, sunk about 6 below the bottom seam (0.09 of the body diameter) | From the reference's "seamed end" in section 6. The probe didn't test it |

**Source rule (agreed):** every size carries its source letter and says where it is measured. A manufacturer's sheet beats a web page; a web page beats general knowledge. Values from one web page stay marked unchecked.

**Sanity check (proposed):** a plain cylinder of the given size must hold at least the stated volume. 66 × 122 mm holds about 417 ml, enough for 355 ml. From: Real-world dimensions.

**Sources**

- A. American Canning, [211 body-diameter cans (standard), product specifications](https://cdn.shopify.com/s/files/1/2284/5853/files/12oz_Standard_211_Body-Diameter_Cans.pdf). Inches, converted here.
- B. ML Measurement, [beverage can dimensions guide](https://mlmeasurement.com/beverage-can-dimensions-guide/). A web page citing other web pages. It contradicts itself on the lid (54.1 mm and "about 52 mm").
- C. Assem Z., "Carbonated Beverages Aluminum Cans Quick Overview", LinkedIn article, 2017. Names the parts of the can, lid and tab, and explains the size codes.
- D. Ball, 202 CDL+ end drawing, END-246, 2014. Countersink 0.235 in, lid curl 2.337 in before seaming, metal 0.0082 in. The drawing is marked proprietary, so only these rounded facts are recorded.
- E. Ardagh CDL 202 end spec, quoted in a search result, not read in full: countersink 6.35 mm, curl 59.31 mm.
- F. Rexam/Ball patent application, [ecology tab can end tooling and method](https://trea.com/information/ecology-tab-can-end-tooling-and-method/patentapplication/2c621337-58ad-448a-950d-bd3fa5f871c0). Conventional tab about 0.985 × 0.620 in; reduced-length tabs 0.810 to 0.950 in.
- G. Crown patent application, [US20170253371A1](https://patents.google.com/patent/US20170253371A1/en). Tab length 23.6 mm, near the minimum for normal opening.
- H. Alcoa, [tab stock specifications](https://dtsheet.com/doc/1498360/specifications). 5182-H39 tab stock, 0.220 to 0.305 mm.
- I. Canadian patent [2566777](https://brevets-patents.ic.gc.ca/opic-cipo/cpd/eng/patent/2566777/summary.html). Lift end more than 0.050 in above the center panel.
- J. A stay-on tab patent quoted in a web search summary: coined area 0.358 in, tab rivet hole 0.130 in. The patent itself was not identified or read. Unchecked.
- K. The owner's photo of a loose gold tab, 2026-12-02. Measured by pixel counts and scaled to F.
- L. A line drawing of a stay-tab lid with an inch ruler, from the owner, 2026-12-02. The drawing's 202 circle measures 53.8 mm against the ruler. Other sizes are scaled from it. Rough: its tab is drawn about 19 mm wide.
- M. A photo of a lid with a pear-shaped opening and a wide tab, from the owner, 2026-12-02. No scale, so it was scaled to a 58 mm rim. Rough.
- N. Patent summaries from a web search, 2026-12-04, including [small diameter can end with large opening](https://patents.justia.com/patent/7594585): a 66 mm body necked to 57 mm (206), 55 (204), 52 (202) or 50 (200). Read only in the search summary: unchecked.
- O. A Michigan State University thesis, quoted in a search summary: lid diameters fell in steps from 211 to 209, 207.5, 206, 204 and 202. Not read in full. Best next source for the dates of each step: a can maker's history, like the Can Manufacturers Institute's.
- F to I come from research the owner pasted in. Their numbers are recorded as given; the patents were not reread here.
- Not used: a size chart image from sizesvisualizer.com. Its labels contradict themselves ("500 mL = 160 mL", "440 oz").

## 6. Variants

A variant differs in size, type or era.

**Agreed:** variants are a short named list, not every size crossed with every era, because most crossings never existed. This works for objects with real standard sizes, like cans. Objects without them, like cardboard boxes, use ranges in the recipe instead.

**Agreed:** sealed and opened are variants too. Every variant below comes sealed or opened.

| Variant | Era | Metal and build | Base | Lid and opening | Status |
|---|---|---|---|---|---|
| Standard 12 oz, modern | Late 1990s to now | Aluminum, 2 pieces | Domed, narrow foot | Wide mouth, stay tab | proposed |
| 330 ml | Late 1990s to now | Same as standard | Same | Same | proposed |
| Sleek 12 oz | 2000s to now | Same as standard, narrower body | Same | Same | proposed |
| Tall 16 oz | 1980s to now | Same as standard | Same | Same | proposed |
| Slim 250 ml | 1990s to now | Same as standard | Same | Same | proposed |
| Early stay tab, 1980s | About 1975 to 2000 | Aluminum, 2 pieces | Domed | Wider neck top (206 lid), small oval opening, stay tab | proposed |
| Pull ring, 1970s | About 1965 to late 1970s | Steel, 3 pieces, side seam | Seamed end | Tear strip with ring, no stay tab | proposed |
| Flat top, 1950s | About 1935 to early 1960s | Steel, 3 pieces, side seam | Seamed end | Flat, as wide as the body, opened with two punched holes, no stay tab | proposed |

**Stay tab: merge or keep** (2026-12-04). The probe found the stay tab and standard 12 oz built the same model. The owner approved merging them, with the lid design as a pick by era, unless research showed a visible shape difference. It did: the 1980s can's neck top is about 5 mm wider (section 5). So the variant stays, renamed early stay tab so it doesn't share a name with the fixed detail, and now differs by its neck top. Its small oval opening is a lid design.

Dates are approximate and overlap, as in the Era-accurate details demo. Status: open until checked.

**What changes per era** (from Era as a parameter): metal, number of pieces, side seam, base shape, lid width, neck height, opening, tab, label style, barcode. Proposed.

**Open:**
- Cone-top beer cans (1930s to 1950s), the stubby 250 ml, the 7.5 oz mini, the 19.2 oz stovepipe and the 500 ml can. Variants, or later?
- Which era is "now" in the setting. That decides which variants are the newest trash and which are old finds.

## 7. Damage

Damage changes the shape. Aluminum crumples and tears; steel dents and holds its shape longer (from Material-based damage).

| Damage | What it looks like | Mesh or texture | Status |
|---|---|---|---|
| Whole | As made | Mesh | proposed |
| Dented | 1 to 3 dents, mostly on the rim and bottom edge | Small dents in the normal map, large ones in the mesh | proposed |
| Side crushed | Stepped on while lying down. Folded flat in the middle, ends still round | Mesh | proposed |
| End crushed | Squashed from the top, folded like an accordion | Mesh | proposed |
| Flattened | Run over. A rough disc or strip | Mesh | proposed |
| Torn | Cut or ripped open, sharp edges, inside visible | Mesh, inside needs a texture | proposed |
| Shot | 1 to 3 bullet holes, edges pushed in or out | Texture with a small mesh dent | proposed |

**Where damage happens** (from Damage where it happens): rims and the bottom edge take knocks; the bottom rusts or stains where water stands; the side facing up fades in the sun.

**When a dent needs the mesh** (proposed): when it changes the outline seen from the side. Smaller dents stay in the normal map. From: Detail split rule, and the planned idea "When damage needs geometry".

**Opened is a variant, not damage** (agreed). See section 6. An opened can shows its mouth pushed in, or its strip torn off on the 1970s can, and the tab lifted.

**Loose parts** (from the parts test in words.md):

| Part | Result | Status |
|---|---|---|
| Stay tab | Fixed detail on the can. It stays on when the can is opened. People do twist tabs off, and whether a loose tab is a find of its own, with a torn tongue, is open | proposed; the loose tab open |
| Pull ring with its strip | Loose part, added by the pull ring variant. Found on the ground by itself | proposed |
| Lid | Fixed detail, except on torn cans | proposed |

Every damage keeps the same UV layout as the whole can, so every label and look works on every damage. Proposed. From: Shared UV layout per family, and the planned idea "Unwrap before you crumple".

## 8. Looks

Looks change only the surface. A look is a wear layer on a clean base (from Decals, and the planned idea "Factory-clean base textures"). Whether the label belongs to the look or is its own axis is open, leaning toward its own axis.

| Field | Value | Status | From |
|---|---|---|---|
| Label | Picked from the labels database, which is not written yet. Leaning: labels are their own axis, apart from looks, so a look is only wear | open | map.md, Invented brands |
| Label rule | Invented brands only, no real trademarks. A label mocks a sort of drink (cola, lemon soda, cheap beer, energy drink), not one company | proposed | Invented brands |
| Label style per era | Few flat colors and no barcode on old variants, busy gradients and a barcode on modern ones | proposed | Era as a parameter |
| Colorways | Label background takes a tint; print, metal and lettering keep their color | proposed | Tint masks |
| Tintable zones | Label background, lid and tab, each tinted on its own | proposed | Tint masks |
| Lid and tab colors | Lid: plain metal, black or a color. Tab: plain metal, gold, black or a color. Often different from each other | proposed | reference photos from the owner |
| Wear scale | New, used, weathered, ruined | proposed | Decay axis |
| Wear types | Sun fade (reds fade first), dirt and mud, water stain line, scratches through the paint to bare metal, soot and blistered paint from fire | proposed | Damage where it happens, planned "Sun-faded prints" |
| Wear by metal | Aluminum: dull gray bloom and pits. Steel: orange rust from the seams and rims | proposed | planned "Each material ages its own way" |
| No two copies alike | Small random shifts in tint and wear per copy | open | planned "No two copies alike" |

## 9. Where detail lives

**Detail split** (from Detail split rule):

| Where | What goes there | Status |
|---|---|---|
| Mesh | Body, neck, rim, sunken lid, foot, tab outline with its finger hole | proposed |
| Normal map | Lid score line and rivet, the tab's C-shaped slot, lid beads, small dents, the dome inside the foot | proposed |
| Color texture | Label, the opening (a score line when sealed, dark when opened: printed, not cut, by the map's proposed rule), pressed words on the lid | proposed |
| Left out | Inside wall, the drink, the plastic liner, stacking grooves, real lid text | proposed |

**Material zones** (from Material budget per item): one material and one texture set. Two zones: printed side, and bare metal for the lid, rim, base and tab. Metalness and roughness maps tell them apart. Proposed.

**Label area and UV layout** (from Shared UV layout per family): the label covers the straight body only. The shoulder and neck take the label background's tint, the rim takes the lid's, and the foot and bottom are bare metal. The wall unwraps to a strip 207 mm by about 100 mm, close to 2 to 1. It fills the top half of a square sheet. Lid, base and tab share the bottom half. The layout is the same for every can of one size. Proposed.

Open: variants of a different size have a different strip shape (the slim can is closer to 1.5 to 1), so a label made for one size does not fit another without stretching.

**Readable labels** (from Readable labels). Worked out for a 1080-line screen with a 60 degree view, the setup the demo uses:

| Distance | Can on screen | What reads |
|---|---|---|
| 0.6 m, arm's length | About 190 pixels tall | Brand name, artwork, lid details |
| 2 m | About 57 pixels tall | Brand name if its letters are 25 mm or taller |
| 10 m | About 11 pixels tall | Only the main color and the outline |

Proposed rules: brand name letters at least 25 mm tall; one strong main color so the can reads as a mark at 10 m; small print is texture, not meant to be read. Status: proposed.

**Finished sides** (from No hidden faces): every outside face is finished, including the base, because cans roll and get flipped. The inside is not modeled. The mouth shows a dark plug, from the planned idea "Openings with a dark plug". Proposed.

**Silhouette** (from Silhouette first): from the side, the step from wall to neck to rim; from above, a ring around a sunken lid with the tab; lying down, a rectangle with one stepped end. Spend triangles on these. Proposed.

**Hero angle** (from Hero angle): turn 20, tilt 60, stored as the spec's exception. The default tilt of 30 was picked by reasoning; the probe showed that the rim then hides the near 10 mm of the sunken lid, where the opening is. Tilt 60 shows the tab and opening. Proposed.

## 10. Budgets

| Field | Value | Status | From |
|---|---|---|---|
| Sides | 12 | proposed | Segment counts |
| Rings along the profile | 7 on the outside: foot edge, foot curve, body bottom, body top, shoulder curve, neck top, rim top | proposed | Rings where it curves; the template's rule for counting them |
| Fewer sides where it narrows | Not used. The neck only narrows from 66 to 52 mm | proposed | Fewer sides where it narrows |
| Triangles, whole can | The small class's 100 to 300. The probe measured 232 with 6 rings; the 7th ring adds 24 | proposed | Triangle budgets by size, the probe |
| Triangles, damaged | Up to twice the whole can | proposed | Field Guide test models |
| Materials | 1 | proposed | Material budget per item |
| Texture sheet | 512 × 512 | proposed | Readable labels, research |

**How it adds up** (the probe, 2026-12-04): 232 for a standard can, from 120 on the outside wall (6 rings, 12 sides), 36 for the domed bottom, 48 for the rim's inside, 12 for the lid and 16 for the tab. The ring between the neck top and the rim's top brings it to about 256, still inside the class. Reaching 150 would mean dropping the dome or the rim's inside, which carry the outline.

**The first estimate, kept for the reasons:** 5 bands between 6 rings at 12 sides cost 5 × 2 × 12 = 120 triangles. The lid and base are flat 12-sided faces with no center point, 10 triangles each. The tab adds about 10 to 20: a flat outline of about 8 points with a finger hole of about 6. At arm's length the tab is about 40 pixels long and its finger hole about 17 across, so the hole reads; the 2 mm slot round the rivet is 3 pixels, so it stays in the normal map. From research LP-932, LP-933, LP-966.

**Why 12 sides:** the research gives no single answer. The Segment counts demo suggests 6 to 8 sides for small round things. Kenney's measured food cans use 16 (LP-938). The owner's test can uses 20, at 80 triangles, by leaving the neck and rim out of the mesh. Twelve is the middle, and cans are often seen at arm's length, where the rim shows its corners first. Status: open until checked in the Segment counts demo at 0.6 m.

**Why 512:** at arm's length the label needs about 1.6 pixels per mm on a 1080-line screen. A 512 sheet gives about 2.5 on the wall. 256 would fall short. From research LP-879 (128 to 512 for small props). Status: open; a 4K screen doubles the need, and the texel density standard isn't set.

The research numbers come from stylized packs, so they are a lower bound for a realistic can.

## 11. Recipe

The recipe is the [spun profile](../recipes/spun-profile.md), proposed 2026-12-04. Its page holds the steps, the texture layout, damage after the build, and where sides, budgets, pivot and front come from. This section keeps only what is the can's own.

- **Top:** the lid below a rim. The opening is printed and the stay tab or pull ring sits on the lid. Within an era the recipe picks one of the lid designs the spec names (agreed: designs that differ between makers are a choice inside the recipe).
- **Ranges** (from Generators, not one-offs). The real cans in section 5 sit inside the spec's ranges; the generator can make cans that never existed, as long as they stay inside them. The standard can's real values, for comparison:

| Size | In the spec | Standard can |
|---|---|---|
| Diameter | 50 to 70 mm | 66.1 |
| Height | 85 to 160 mm | 122.2 |
| Neck top diameter | 0.74 to 0.88 of the body diameter (draft 0.8) | 52.4, 0.79 |
| Neck height | 8 to 20 mm; the flat top has none | 18.3 |
| Rim width and height | Fixed | About 3 each |
| Foot rise, dome depth | 0.15 and 0.16 of the body diameter | About 10, and 10.7 |
| Lid depth below rim | 3 to 7 mm | 6 |

- **Where the triangles go:** keep the side a plain cylinder, and spend triangles on the neck, the rim and the sunken lid, which carry the outline (section 9, Silhouette).

## 12. Links and collections

| Field | Value | Status | From |
|---|---|---|---|
| Goes with | Six-pack ring, can carton, can cooler sleeve | proposed | database.md |
| Part of | Nothing | proposed | database.md |
| Found near | Cooler, trash bag, beer bottle, plastic cup, cigarette butt, vending machine | proposed | database.md |
| Collections | Roadside ditch, campsite, trailer park yard, gas station lot | proposed | Themed sets |
| Inside | Holds 355 ml. Opening about 20 to 25 wide and 15 to 20 long, estimated from images | open | Containers |
| Rarity | Very common | proposed | Catalog cards |

## 13. Checks

Limits a script could check once models exist (from Automated gates). Proposed.

- Triangles within the budget for the variant and damage.
- One material, one texture set.
- UV layout matches the shared layout for its size.
- Size within 1 mm of the spec, before damage.
- Base is finished; no open holes except the mouth.

## 14. How many

| Count | Proposed | Note |
|---|---|---|
| Variants | 16 | 8 in section 6, each sealed or opened |
| Damage | 7 | Section 7 |
| Models | Up to 112 | Fewer in practice: a flattened can looks the same sealed or opened |
| Labels | Open | The Field Guide idea "Archetypes × variation axes" reaches 60,000 cans from 2,000 labels |
| Looks | Open | Goal 4 allows up to 100K looks for the whole library, so one object can't take most of them. A cap is decided later, when the labels database is planned (agreed) |

## 15. Parked or waiting on other decisions

- **Style.** The four-part style was agreed for the Field Guide. Whether it applies to the library is open. It decides bevels, enlarged features and decals here.
- **Simulation.** Weight (about 14 g empty, source B, unchecked), rolling, crushing, sound, floating. Parked on the map.
- **LODs and far versions.** Parked. The owner's 80-triangle test can shows what a far version might look like.

## 16. What writing this taught us

Reviewed with the owner on 2026-12-02.

| Lesson | Decision |
|---|---|
| Also called | Agreed: a field in every spec |
| Source and measuring point for each size | Agreed |
| Must-haves per variant | Agreed: set on the object, variants can override |
| Reused as | Not added |
| Open and closed | Agreed: a variant |
| Variants as a named short list | Agreed, where real sizes exist. Otherwise ranges in the recipe |
| Tags at the highest level where always true | Agreed |
| How precise is enough | Agreed: real sizes as anchors, rounded to 1 mm |
| Designs inside one variant | Agreed: a choice inside the recipe |
| Label versus look | Open. Leaning: labels as their own axis |
| Looks per object | Decide later, with the labels database |
| Size class limits, side count | Kept as working guesses until checked in the demos |

The notes below are kept as the reasons behind these decisions.

**Fields that were missing**

1. **Also called.** People search for "soda can" or "beer can". The database has one plain name and no other names.
2. **Opened and closed.** It fits none of variant, damage or look. Words.md retired "state", so there is no word for it.
3. **Source for each number.** Real-world dimensions asks for it, but the spec had no place to record it per value. Section 5 now uses source letters. A shared list of sources could serve every spec.
4. **Named measuring points.** "Lid diameter" meant four different things across sources: the 52 mm name, the neck top (52.4), the flange (56.6) and the lid curl (59.4). Each size needs to say where it is measured.
5. **Reused as.** For a ruined world, what people turn an object into may matter as much as what it was for.
6. **Must-haves per variant.** The oldest can has no neck or tab, so identifying features change with the era.
7. **Looks per object.** Goal 4 has a total, but nothing stops one object from taking most of it.

**Fields that were unclear**

1. **Variant.** Is a variant one size, one era, or one size in one era? A named list worked better than crossing them.
2. **Where tags belong.** Rusts, material, era and size all turned out to be variant facts. This supports the database idea: record a fact at the highest level where it is always true.
3. **Size class limits.** The Field Guide's 5 cm and 30 cm are a guess. The can sits in "small" either way.
4. **Label versus look.** The words list calls a different label a look. But a label is also a database of its own, sized to a UV layout that changes with the variant.
5. **Side count.** Three sources give three answers: 6 to 8, 12 and 16.
6. **How precise is enough.** Research produced sizes to a tenth of a millimeter, but the generator only needs believable ranges. Specs need a rule: real sizes as anchors, rounded to 1 mm, and ranges for the generator.
7. **Designs inside one variant.** Lids from different makers in the same era differ in tab width, opening shape and beads. That is not size, type or era, so it is not clearly a variant. It is not only surface, so it is not a look. For now it is a lid design chosen inside the recipe.

**Field Guide demos that would have helped**

1. **Segment counts at arm's length.** The demo shows 2, 5 and 10 m. Small objects are judged at arm's length (goal 3).
2. **Readable labels on a can.** The demo uses an oil drum. A can at 0.6, 2 and 10 m would test the 25 mm rule above.
3. **Measured can sizes.** Real-world dimensions says its numbers are unchecked. A can maker's spec sheet now covers the standard body (section 5). Patents now give the tab's length, width and thickness, and the owner's images give its layout and the opening. All are good enough for a spec; a measured can would only tighten them.
4. **A full triangle count for a can by profile.** Showing 6, 8, 12 and 16 sides with the same 6 rings, with the count, would settle section 10.
5. **"When damage needs geometry"** (planned). It would set the line between a painted dent and a modeled one.
6. **Opened states.** States and pieces uses a bottle. Openings with a dark plug (planned) covers the mouth from afar but not a close-up.

**Demos that did the most work:** Era as a parameter, Era-accurate details, Shared UV layout per family, Detail split rule, Readable labels, Identifying features and the research triangle arithmetic. Spec inheritance, Containers and Hero angle added little for a can.

## 17. Revision from the probe, 2026-12-04

The Field Guide's probe built draft 0.5: 8 variants, sealed and opened, plus one damage. Its report is `field-guide/probes/drink-can/report.md`. The owner approved six changes, made in draft 0.6:

| Change | What the spec now says |
|---|---|
| Hero angle | Stored as an exception: turn 20, tilt 60 |
| Format 3 variants | Pull ring and flat top drop the stay tab with `without`. Pull ring adds its ring as a loose part, with a size. Flat top adds its punched holes, with size and place, and its neck top equals its body |
| Stay tab variant | Kept, not merged: research showed a wider neck top (section 6). Renamed early stay tab. The lid design pick now names its designs |
| Shape sizes | Foot rise and dome depth as ratios of the body diameter. Rim width as a fixed 3 mm, the owner's call, since the seam doesn't grow with the body |
| Prose numbers | "About 150 triangles, 12 sides, one 512 texture" dropped from Exceptions |
| Prose gaps | An opened stay tab stays on. The label covers the straight body; the shoulder takes the label background's tint, the foot and bottom none |

Also from the new proposed rules: rings counted on the outside from the foot's edge to the rim's top (now 7, with the neck top between the shoulder and the rim); the neck top measured under the rim; front is the label's middle; the opening printed, not cut. Added beyond the six: the steel variants' seamed bottom, which the old reference already named but the block didn't.

**What the revision taught us** (proposed; the manager moves them):

1. **A fact only in the prose doesn't get built.** "The flat top overrides 2 and 3" said what the block didn't, and the probe built a tab on it. Whatever changes the model belongs in the block. Goes to: the template's rules.
2. **A variant that differs only by a pick builds the same model.** Before a variant is kept, it needs at least one size, part or material of its own; otherwise it is a pick. Goes to: the template, beside the variants rule.
3. **One name for a variant and a part confuses `without`.** The stay tab was both. Variant names shouldn't repeat a part's name. Goes to: the template.
4. **Lid sizes have a history.** Can lids shrank in steps, so an era can change a size even inside one sort of lid. Worth a line in the playbook's step 2: check whether a standard size changed over the years before merging old variants into new ones. Goes to: the playbook.
5. **Every diameter needs its measuring point named in the spec, not only the reference.** The probe read "neck top" as the rim's edge. Where a size is measured is now in the Shape prose; a short note in the size's own line might be better. Goes to: the template.
6. **A rim that stands out adds a ring.** Rings are counted on the outside, and a seam that sticks out past the neck is one more. Fine for a can; worth knowing for bottles and jars. Goes to: shared lists, next to sides on round parts (as an example only).
7. **Ratio 0 and ratio 1 do work.** "As wide as the body" and "doesn't rise" are clearer as `{ratio: 1}` and `{ratio: 0}` than as numbers that only fit the anchor. Goes to: the template's sizes rule, as an example.

Format 5, 2026-12-04: recipe line in fixed words.

## 18. Revision from the second probe, 2026-12-05

The probe's second round built draft 0.7 (`field-guide/probes/drink-can/report.md`): 8 variants, sealed and opened, crushed from the side. Draft 0.8 answers it under the rules agreed 2026-12-05: format 6, ranges that fit at every corner, must-haves seen from the hero angle.

**The range corners, one by one.** The probe found 224 of 256 corners broken: 192 put the rim past the body, 64 left a flat ledge for a neck.

| Corner | Why it broke | Now |
|---|---|---|
| Neck top at the body diameter | The rim adds 3 mm each side outside the neck top, so it stood 3 mm past the body | The neck top is a share of the body, 0.74 to 0.88. The rim's outside is the neck top plus 6 mm; at 0.88 that is at most the body (50 mm: 44 + 6 = 50; 70 mm: 61.6 + 6 = 67.6) |
| Body diameter 50 | The neck top's fixed 48 to 52 was wider than the body allowed | Follows the body as a share, as above |
| Neck height 0 | No neck to narrow in, so the body stepped in on a flat ledge | The range is 8 to 20. The flat top, the only can with no neck, drops the size with `without` and has a neck top as wide as the body |
| Sleek and slim | They inherited the standard 52 mm neck top: rim 0.5 and 2.5 mm past the body | Their own shares, 0.88 and 0.86: rims 56 on 57 and 52 on 53 |
| Pull ring | A 62 mm neck top put the rim 1 mm past the body | 0.88: a 58 mm neck top, rim 64. A 209 lid on a 211 body was necked in so the seam didn't stand out; the old 62 was an unchecked estimate |
| Flat top | Rim 3 mm past the body | Kept on purpose: a 211 lid on a 211 body, like a food can, has its seam standing out. Said in the block and the prose |
| Tab and opening on a small lid | Fixed sizes on a lid that now shrinks with the body | Shares of the neck top, from the standard can's 25, 16, 22 and 19 mm on its 52 mm neck top. Their top shares (0.48) are below what the probe fitted on a 48 mm lid (25 mm, 0.52) |
| Pull ring's ring on the smallest lid | A 44 mm lid at body 50 | The ring lies behind the rivet with its front edge just over it, so it reaches about 19 mm back on a lid of 22 mm radius |
| Pull ring's tear strip | The inherited 19 mm opening against a strip from the middle to the rim (31 mm) | Opening length 0.45 and width 0.38 of its neck top: 26 by 22 mm, ending near the rim. Its widest point stays inside the lid at every corner |
| Lid below rim at 7 | Could it reach below the neck? | The neck is at least 8 mm and the rim 3 mm, so 7 mm stays inside the neck |
| Height 85 with every size at its top | Foot rise up to 10.5, neck 20 and rim 3 leave a straight body of about 51 mm | Fine |

**The other report items.**

| # | Suggestion | Done |
|---|---|---|
| 1 | Rim inside the body | Done, above |
| 2 | Narrow the ranges | Done with shares, so no sum is needed |
| 3 | Early stay tab's lid design | `lid design: small oval opening` in its block. Format 6: the first choice is the default, so the pick now starts with the teardrop |
| 4 | Rim height | 3 mm, the probe's guess, unchecked. The neck height's comment says it runs from the body's top to the neck's top |
| 5 | Pull ring's opening and ring side | Done, above. The ring lies over the back half, opposite the strip, so it is pulled up and forward: unchecked, from memory of photos |
| 6 | Steel bottom | Set up inside the bottom seam by the dome depth; the seam is as wide and tall as the rim. Said in the sizes' comments |
| 7 | `without` takes a part's sizes | Format 6 lets `without` drop a size: the pull ring and flat top drop the stay tab's sizes, the flat top the opening's and the neck height |
| 8 | Prose into the block | Opening place and what opening does to each lid are in the parts' phrases; tint zones in the tints list |
| 9 | Opening and hole outlines | The punched holes are triangles in the block. The lid designs' outlines are the recipe page's: skipped |
| 10, 11, 12 | Thin-part rule, recipe page for probes, damage reach | Shared lists, probe rules and the damage table: not this spec's. 12 is settled in the shared lists |

**What the revision taught us** (proposed; the manager moves them):

8. **A rim on a share keeps itself inside.** A seam that stands out by a fixed width fits only if what it sits on is a share of the body, with the share's top end at (smallest body − two seam widths) ÷ smallest body. Worth one line in the spun profile recipe, step 1. Goes to: the recipe page.
9. **A pick can't be dropped.** The lid design means nothing on the pull ring and flat top, but `without` takes only sizes, parts and switches, so a YAML comment says "stay-tab lids only". Goes to: the template, `without` dropping a pick too.
10. **Two variants can't share a change.** The pull ring and flat top write the same steel foot three times each, and the bottom seam went into comments rather than be written twice. A variant based on another variant, or a named group of changes, would fix it. Goes to: the template, when a third spec meets it.
11. **Tints need their zones.** Naming a tint isn't enough for a builder; a phrase per tint saying what it covers, like a part's, moved the zones out of the prose. Goes to: the template, the tints line.
12. **The block grows past 80 lines on a can with eight variants.** Draft 0.8's block is about 90 lines, from the steel variants' repeated foot and the parts' longer phrases. Goes to: the template's 80-line aim, as a note that variant-heavy specs run over.

Format 7, 2026-12-05: tints as picks. Lid and tab from section 8's colors. Unchecked, guessed: the label background red. `without` adds the three lid design choices on the pull ring and flat top, which settles lesson 9; the "stay-tab lids only" comment went. The flat top's seam standing past the body is agreed (2026-12-05).

## 19. Revision from the probes' named parts and outline points, 2026-12-06

From `field-guide/probes/named-parts.md` (item 3) and the owner's go-ahead on 2026-12-06. Draft 0.9.

| Change | What the spec now says |
|---|---|
| Lid | A fixed detail, `lid, the flat end sunk inside the rim, below the rim's top`, so the model has a piece named `lid` and a click finds it. The size `lid below rim` names the lid first, so it belongs to it by name (map part 3). No size changed |

13. **A part known only through a size can't be clicked.** The lid was built, measured and must-have, but only a size named it, so the named-parts rule had no phrase to take its name from. A part that a must-have names needs its own phrase. Goes to: the template's Parts and details rule, as an example, if a second spec meets it (the range's legs did, in its own variant).

## 20. Revision from the third probe, 2026-12-06

From the third probe (`field-guide/probes/drink-can/report.md`, its findings and suggestions 1 to 3 and 7) and the spec manager's list, with the owner's go-ahead on 2026-12-06. Draft 1.0. Suggestions 4 to 6 went to the shared lists and map as agreed rules: small objects are built at 12 sides, going up skips a step that would pass the top, and printed details get markers.

| Change | What the spec now says |
|---|---|
| Steel bottom seam (guess 6) | It stands out past the body by the rim width all round, as a food can's seams do on three-piece steel cans; `foot diameter: {ratio: 1}` puts its inner edge at the body wall. The rim width's comment says so, and the Shape prose. Unchecked, from general knowledge of three-piece cans |
| Rim height's comment | "Both seams are this tall" became "the rim, and on steel the bottom seam, are this tall": an aluminum can has only the rim, and the prose says why |
| The opened pull ring's hole (finding 1) | The pull ring no longer drops `opening`. Its tear strip is "the opening's score"; opened, it is torn out and the hole is still the opening, so a click finds the opening's own sizes, which the pull ring already sets |
| "Near the rim" (guess 8) | The opening's far end is 2 mm inside the lid's edge, the probe's guess, now in the opening's phrase. The phrase also starts it "just in front of the rivet", not under the tab's nose, so it holds on the pull ring, which has no tab; the prose still says the stay tab's nose covers that end. Unchecked |

14. **A hole a part leaves keeps the name its sizes give it.** The pull ring's tear strip is torn out, and the hole is the opening, sized by `opening width` and `opening length`. Dropping the opening with `without` had left the hole nameless. Goes to: map part 3, Named parts, as an example.
15. **A seam's direction needs saying where a share sets its edge.** `foot diameter: {ratio: 1}` reads as "flush with the body" unless something says the seam stands out past it. Goes to: this file only.

## 21. Revision 1.2 from the quick check, 2026-12-06

From the quick check on draft 1.1 (`field-guide/probes/drink-can/report.md`, its last section) and the fixes the owner agreed on 2026-12-06. Draft 1.1 gave the pull ring its own body range, 62 to 70; every change in it landed.

| Change | What the spec now says |
|---|---|
| The opening set three ways (new finding 1) | The near end's wording is gone: the opening length and the far end, 2 mm inside the lid's edge, set it. The probe found "just in front of the rivet" disagreed with those two by 2.8 to 6 mm. The stay tab's phrase now says its nose lies over the opening's near end, which the prose already said |
| The pull ring's tear strip | Runs from the opening's near end to its far end, not from the rivet: it is the opening's outline, as the probe drew it |
| The pull ring's range note (new finding 2) | Keeps 62 to 70, for the real reason: pull ring cans were the standard width. The probe found the 22 mm ring reaches the rim only below a body of about 47 mm, so the old note's reason was wrong |

16. **A part placed three ways is placed wrong at least once.** Two sizes already fixed the opening; a third phrase could only agree or disagree. Goes nowhere: the template's "never write a line twice" covers it.
