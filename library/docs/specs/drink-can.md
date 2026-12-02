# Spec: drink can

First draft, 2026-12-02. The library's first complete spec, written on paper to find out which fields matter. Words are defined in [words.md](../../../docs/words.md).

**Nothing here is agreed.** Every point is **proposed** or **open** until the owner says otherwise. The **From** column names the Field Guide card or research fact behind a value, so it is clear which demos earned their place.

Sizes for the standard can come from a can supplier's spec sheet and can-end drawings (section 5, sources at the end of it). Sizes marked *unchecked* are typical values from general knowledge or a single web page. Nobody has measured a can by hand yet.

## 1. Identity

| Field | Value | Status | From |
|---|---|---|---|
| ID | Not assigned. It must never contain a group or tag | open | database.md |
| Plain name | Drink can | proposed | words.md example |
| Also called | soda can, pop can, beer can, tin can, tallboy | proposed | new field (see section 16) |
| Group | Packaging | proposed | catalog.md |
| Category | Drink containers | proposed | catalog.md |
| Spec version | 0.1 | proposed | Per-asset versions (maybe) |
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
| Damage | Whole, dented, opened, side crushed, end crushed, flattened, torn, shot | proposed | Material-based damage |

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

Open: the oldest variant has no neck and no tab, so features 2 and 3 change with the era. Must-haves may need to be set per variant.

Open: whether the tab and rim are slightly enlarged so they read at a distance. This depends on the style question (see section 15).

## 5. Measurements

In millimeters. Height includes the rim.

**How cans are named.** Can makers name sizes in inches and sixteenths. "211" means 2 and 11/16 inches, the body. "202" means 2 and 2/16 inches, the lid. A standard can is a "211 body with a 202 end". The metric name of a 202 end is 52 mm. These names are labels, not exact sizes (source C).

**Sizes per variant**

| Variant | Diameter | Height | Lid (end) | Holds | Status | Source |
|---|---|---|---|---|---|---|
| Standard 12 oz, modern | 66.1 | 122.2 | 202 (52 mm) | 355 ml | proposed | A |
| 330 ml | 66 | 115 | 202 | 330 ml | proposed, unchecked | B |
| Sleek 12 oz | 57 | 155 | 202 | 355 ml | proposed, unchecked | B |
| Tall 16 oz | 66 | 157 | 202 | 473 ml | proposed, unchecked | B |
| Slim 250 ml | 53 | 134 | 200 | 250 ml | proposed, unchecked | B |
| Flat top, 1950s | 66 | 122 | 66 | 355 ml | open, unchecked | Field Guide era can |
| Pull ring, 1970s | 66 | 122 | 62 | 355 ml | open, unchecked | Field Guide era can |

**Profile of the standard can**, bottom to top. These are the points a spun recipe turns around the axis.

| Point | Size | Status | Source |
|---|---|---|---|
| Foot (the ring it stands on) | 48.3 across | proposed | A |
| Dome inside the foot | 10.7 deep | proposed | A |
| Body | 66.1 across | proposed | A |
| Neck height | 18.3 | proposed | A |
| Curve where the body turns into the neck | 7.1 radius | proposed | A |
| Top of the neck | 52.4 across | proposed | A |
| Flange, before the lid is seamed on | 56.6 across | proposed | A |
| Rim after seaming (the outer edge seen from above) | About 57 to 59 across | open | Between A's flange and E's lid curl. No source gives it |
| Lid panel below the rim top | About 6 deep | proposed | D, E (5.97 and 6.35) |
| Finished height | 122.2 | proposed | A |
| Wall height between the base curve and the neck | Not given | open | |
| Metal thickness, lid | About 0.2 | proposed | D. Not modeled; only matters for torn edges |

**Lid and tab** (stay tab, modern). The lid parts are named in source C.

| Part | What it is | Size | Status |
|---|---|---|---|
| Rim | The rolled seam where the lid meets the body | See profile | proposed |
| Countersink | The groove just inside the rim, about 6 mm deep | See profile | proposed |
| Center panel | The flat middle of the lid | Not given | open |
| Opening | Tear-shaped panel, scored so it pushes in. Hinged on the side under the tab, so it stays attached | About 20 to 24 mm across, estimated from photos | open |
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

Tab sizes come from patents, and Ball, Crown and Ardagh tabs differ a little. The 25 × 15.7 mm tab fits the estimate from the owner's photos (about 25 × 14). The opening has two common sizes: standard and wide (large open end). The opening still needs one real can measured, and the tab layout would be firmer with a ruler in the photo. Status: open.

**What this means for the model** (proposed): the tab is one flat surface lifted about 1.3 mm above the lid panel, never above the rim. Its thickness and underside are left out, since they are hidden. At arm's length the finger hole is about 17 × 11 pixels, so it is cut into the mesh. The rivet (about 5 pixels), its coined ring, the C-shaped slot and the rolled edge stay in the normal map and color texture.

**Source rule (proposed):** every number carries its source letter. A manufacturer's sheet beats a web page; a web page beats general knowledge. Values from one web page stay marked unchecked.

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
- F to I come from research the owner pasted in. Their numbers are recorded as given; the patents were not reread here.
- Not used: a size chart image from sizesvisualizer.com. Its labels contradict themselves ("500 mL = 160 mL", "440 oz").

## 6. Variants

A variant differs in size, type or era. Proposed as a short named list, not every size crossed with every era, because most crossings never existed.

| Variant | Era | Metal and build | Base | Lid and opening | Status |
|---|---|---|---|---|---|
| Standard 12 oz, modern | Late 1990s to now | Aluminum, 2 pieces | Domed, narrow foot | Wide mouth, stay tab | proposed |
| 330 ml | Late 1990s to now | Same as standard | Same | Same | proposed |
| Sleek 12 oz | 2000s to now | Same as standard, narrower body | Same | Same | proposed |
| Tall 16 oz | 1980s to now | Same as standard | Same | Same | proposed |
| Slim 250 ml | 1990s to now | Same as standard | Same | Same | proposed |
| Stay tab, 1980s | About 1975 to 2000 | Aluminum, 2 pieces | Domed | Small oval, stay tab | proposed |
| Pull ring, 1970s | About 1965 to late 1970s | Steel, 3 pieces, side seam | Seamed end | Tear strip with ring | proposed |
| Flat top, 1950s | About 1935 to early 1960s | Steel, 3 pieces, side seam | Seamed end | Flat, opened with two punched holes | proposed |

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
| Opened | Mouth pushed in or strip torn off, tab up | See note below | open |
| Side crushed | Stepped on while lying down. Folded flat in the middle, ends still round | Mesh | proposed |
| End crushed | Squashed from the top, folded like an accordion | Mesh | proposed |
| Flattened | Run over. A rough disc or strip | Mesh | proposed |
| Torn | Cut or ripped open, sharp edges, inside visible | Mesh, inside needs a texture | proposed |
| Shot | 1 to 3 bullet holes, edges pushed in or out | Texture with a small mesh dent | proposed |

**Where damage happens** (from Damage where it happens): rims and the bottom edge take knocks; the bottom rusts or stains where water stands; the side facing up fades in the sun.

**When a dent needs the mesh** (proposed): when it changes the outline seen from the side. Smaller dents stay in the normal map. From: Detail split rule, and the planned idea "When damage needs geometry".

**Opened is not really damage.** The words list retired "state", so open and closed has no word of its own. For now it sits here. Status: open (see section 16).

**Loose parts** (from the parts test in words.md):

| Part | Result | Status |
|---|---|---|
| Stay tab | Fixed detail on the can. But people twist tabs off, and a loose tab is a find of its own, with a torn tongue | open |
| Pull ring with its strip | Loose part, listed under the drink can. Found on the ground by itself | proposed |
| Lid | Fixed detail, except on torn cans | proposed |

Every damage keeps the same UV layout as the whole can, so every label and look works on every damage. Proposed. From: Shared UV layout per family, and the planned idea "Unwrap before you crumple".

## 8. Looks

Looks change only the surface. A look is a label plus a wear layer on a clean base (from Decals, and the planned idea "Factory-clean base textures").

| Field | Value | Status | From |
|---|---|---|---|
| Label | Picked from the labels database, which is not written yet | proposed | map.md, Invented brands |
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
| Color texture | Label, the dark opening when seen from afar, pressed words on the lid | proposed |
| Left out | Inside wall, the drink, the plastic liner, stacking grooves, real lid text | proposed |

**Material zones** (from Material budget per item): one material and one texture set. Two zones: printed side, and bare metal for the lid, rim, base and tab. Metalness and roughness maps tell them apart. Proposed.

**Label area and UV layout** (from Shared UV layout per family): the wall unwraps to a strip 207 mm by about 100 mm, close to 2 to 1. It fills the top half of a square sheet. Lid, base and tab share the bottom half. The layout is the same for every can of one size. Proposed.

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

**Hero angle** (from Hero angle): turn 20 degrees from the label front, tilt 30 degrees down, so the label, rim and tab all show. Proposed, picked by reasoning, not by eye.

## 10. Budgets

| Field | Value | Status | From |
|---|---|---|---|
| Sides | 12 | proposed | Segment counts |
| Rings along the profile | 6: foot, wall bottom, wall top, neck top, rim top, lid | proposed | Rings where it curves |
| Fewer sides where it narrows | Not used. The neck only narrows from 66 to 52 mm | proposed | Fewer sides where it narrows |
| Triangles, whole can | About 150. Range 100 to 250 | proposed | Triangle budgets by size, research |
| Triangles, damaged | Up to twice the whole can | proposed | Field Guide test models |
| Materials | 1 | proposed | Material budget per item |
| Texture sheet | 512 × 512 | proposed | Readable labels, research |

**How the 150 adds up:** 5 bands between 6 rings at 12 sides cost 5 × 2 × 12 = 120 triangles. The lid and base are flat 12-sided faces with no center point, 10 triangles each. The tab adds about 10 to 20: a flat outline of about 8 points with a finger hole of about 6. At arm's length the tab is about 40 pixels long and its finger hole about 17 across, so the hole reads; the 2 mm slot round the rivet is 3 pixels, so it stays in the normal map. From research LP-932, LP-933, LP-966.

**Why 12 sides:** the research gives no single answer. The Segment counts demo suggests 6 to 8 sides for small round things. Kenney's measured food cans use 16 (LP-938). The owner's test can uses 20, at 80 triangles, by leaving the neck and rim out of the mesh. Twelve is the middle, and cans are often seen at arm's length, where the rim shows its corners first. Status: open until checked in the Segment counts demo at 0.6 m.

**Why 512:** at arm's length the label needs about 1.6 pixels per mm on a 1080-line screen. A 512 sheet gives about 2.5 on the wall. 256 would fall short. From research LP-879 (128 to 512 for small props). Status: open; a 4K screen doubles the need, and the texel density standard isn't set.

The research numbers come from stylized packs, so they are a lower bound for a realistic can.

## 11. Recipe

| Field | Value | Status | From |
|---|---|---|---|
| Recipe | Spun profile: a profile line turned around an upright axis. Shared with bottles, cups and food cans | proposed | map.md |
| Lid insert | A flat lid with its opening and tab, swapped per era | proposed | Era-accurate details |
| Damage | Applied after the whole can is built, with a seed | proposed | Damage post-pass |
| Units and pivot | Meters, Y up, pivot at the center of the base, label front facing +Z | proposed | Units and orientation |

**Parameters with ranges** (from Generators, not one-offs):

| Parameter | Range | Standard can |
|---|---|---|
| Diameter | 50 to 70 mm | 66 |
| Height | 85 to 160 mm | 122 |
| Neck top diameter | 48 mm to the body diameter | 52.4 |
| Neck height | 0 to 20 mm | 18.3 |
| Lid depth below rim | 3 to 7 mm | 6 |
| Sides | 8 to 16 | 12 |
| Seed | Any whole number | open |

**Notes for the AI builder** (proposed; how a prompt is put together from a spec is open):

> Build a drink can from the measurements in section 5. Keep the side a smooth cylinder and put triangles into the neck, the rim and the sunken lid, which carry its outline. The tab is a thin flat piece on the lid. Finish the base. Do not model the inside. Use the shared UV layout, with the label on the top half of the sheet. Stay within the triangle budget in section 10.

## 12. Links and collections

| Field | Value | Status | From |
|---|---|---|---|
| Goes with | Six-pack ring, can carton, can cooler sleeve | proposed | database.md |
| Part of | Nothing | proposed | database.md |
| Found near | Cooler, trash bag, beer bottle, plastic cup, cigarette butt, vending machine | proposed | database.md |
| Reused as | Cup, ashtray, small stove, noise alarm on a string, target | proposed | new field (see section 16) |
| Collections | Roadside ditch, campsite, trailer park yard, gas station lot | proposed | Themed sets |
| Inside | Holds 355 ml. Opening about 20 to 24 mm across, estimated from photos | open | Containers |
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
| Variants | 8 | Section 6 |
| Damage | 8 | Section 7 |
| Models | Up to 64 | Fewer in practice: flat tops don't open the same way |
| Labels | Open | The Field Guide idea "Archetypes × variation axes" reaches 60,000 cans from 2,000 labels |
| Looks | Open | Goal 4 allows up to 100K looks for the whole library, so one object can't take most of them |

## 15. Parked or waiting on other decisions

- **Style.** The four-part style was agreed for the Field Guide. Whether it applies to the library is open. It decides bevels, enlarged features and decals here.
- **Simulation.** Weight (about 14 g empty, source B, unchecked), rolling, crushing, sound, floating. Parked on the map.
- **LODs and far versions.** Parked. The owner's 80-triangle test can shows what a far version might look like.

## 16. What writing this taught us

Proposed. For the owner to review and move into the map and words once agreed.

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

**Field Guide demos that would have helped**

1. **Segment counts at arm's length.** The demo shows 2, 5 and 10 m. Small objects are judged at arm's length (goal 3).
2. **Readable labels on a can.** The demo uses an oil drum. A can at 0.6, 2 and 10 m would test the 25 mm rule above.
3. **Measured can sizes.** Real-world dimensions says its numbers are unchecked. A can maker's spec sheet now covers the standard body (section 5). Patents now give the tab's length, width and thickness, and the owner's photo gives its layout. The opening still needs one can measured by hand.
4. **A full triangle count for a can by profile.** Showing 6, 8, 12 and 16 sides with the same 6 rings, with the count, would settle section 10.
5. **"When damage needs geometry"** (planned). It would set the line between a painted dent and a modeled one.
6. **Opened states.** States and pieces uses a bottle. Openings with a dark plug (planned) covers the mouth from afar but not a close-up.

**Demos that did the most work:** Era as a parameter, Era-accurate details, Shared UV layout per family, Detail split rule, Readable labels, Identifying features and the research triangle arithmetic. Spec inheritance, Containers and Hero angle added little for a can.
