# Decisions

The owner's agreements, in order, one line each, with where each one lives. Only the owner agrees things. Add a row here whenever the owner agrees something, in the same edit that records it where it lives.

Moved word for word from the map on 2026-12-07. In the Where column, "this page", "below" and "part N" mean the [map](map.md). Where says where a rule lived when it was agreed; the 2026-12-07 rules cleanup moved many since, so search the docs for the rule's words to find it now.

| Date | Decision | Where |
|---|---|---|
| 2026-12-01 | The six parts below are the starting map | This page |
| 2026-12-01 | One set of words, one word for one thing | [words.md](../../docs/words.md) |
| 2026-12-02 | Spec rules from the drink can: also called, sizes as anchors and ranges, must-haves, named variants, open and closed as variants, maker designs as a recipe choice | Part 3 below |
| 2026-12-02 | A tag is recorded at the highest level where it is always true | [database.md](database.md) |
| 2026-12-02 | 20 groups with short names | [catalog.md](catalog.md), Decisions |
| 2026-12-02 | A pile is one object only if it reads as one lump. No weapons. Paper and Organic grow to 4 categories | [catalog.md](catalog.md), rules 5 and 6 |
| 2026-12-03 | What's in: props, not levels or gameplay, at any size | [catalog.md](catalog.md), What's in the library |
| 2026-12-03 | A spec's facts sit in a YAML block, checked by `tools/check.py` | Part 3 below |
| 2026-12-04 | Manager mode: several spec sessions at once, each writing only its own spec and reference file; one manager edits the shared docs | [specs/manager.md](specs/manager.md), How we keep it clean |
| 2026-12-04 | Large class up to 3 m with a budget, huge over 3 m still open; round parts take sides by their own thickness | [shared-lists.md](shared-lists.md), Size classes |
| 2026-12-04 | Steel finishes (painted, plated, stainless) and a first list of shared details | [shared-lists.md](shared-lists.md), Finishes and Shared details |
| 2026-12-04 | Wire mesh is a see-through texture on flat panels | Part 3 below |
| 2026-12-04 | Parts and details are one phrase with where each sits; loose parts aren't repeated in switches; materials list every material any version can have; no new fields until a third spec needs one | [specs/template.md](specs/template.md), part 3 below |
| 2026-12-04 | "Finish" is a word; a part that moves but stays on is a fixed detail | [words.md](../../docs/words.md) |
| 2026-12-04 | A size read only from a search summary, or measured at an unclear point, is unchecked | [specs/README.md](specs/README.md), step 2 |
| 2026-12-04 | The size class comes from the outline only; longer sizes that aren't the outline are marked | [specs/template.md](specs/template.md), `tools/check.py` |
| 2026-12-04 | A variant can change anything on its object; picks stay words; sums stay out (format 3) | [specs/template.md](specs/template.md), part 3 below |
| 2026-12-04 | Four shared recipes: spun profile, soft lump, panel box, tube frame | Part 5 below |
| 2026-12-04 | An irregular object's hand-made shapes are a pick, one phrase each | [specs/template.md](specs/template.md) |
| 2026-12-04 | Sandbag wall section removed: a pile of objects is the pile builder's (rule 5) | [objects.md](objects.md) |
| 2026-12-04 | Cast iron, woven plastic, enameled, deflated, and five more shared details | [shared-lists.md](shared-lists.md) |
| 2026-12-04 | A facts block is about 80 lines at most, with no line written twice | [specs/template.md](specs/template.md) |
| 2026-12-04 | From the probe revisions: the drink can keeps early stay tab and seamed steel bottoms, with a fixed rim; the beer bottle's neck label is a switch; the box's handle holes sit on the object, printed, and the small shipping box drops them | Those specs |
| 2026-12-04 | The browser build reads the size class from the outline, as the check does | `browser/build.py` |
| 2026-12-04 | A share can take a range (format 4) | [specs/template.md](specs/template.md) |
| 2026-12-04 | From the bottle cap, paint can and lawn chair: tin and printed steel finishes, webbing drawn as mesh, set contents as a pick, labels facing up, sizes under 1 mm in phrases, the default variant exempt | Shared lists, part 3 below, template |
| 2026-12-04 | No vinyl or cork yet: added when a spec needs them | [shared-lists.md](shared-lists.md) |
| 2026-12-04 | Specs are routine; the map moves to level 4, recipes, starting with the spun profile | Zoom levels below |
| 2026-12-04 | Recipe pages follow the spun profile's headings, hold the defaults specs would guess, and stay words; fixed recipe choices come in one template change later | Part 5 below |
| 2026-12-04 | Fixed recipe words and a `layout` list in the block (format 5); a bag's neck is outside its filled sizes; a bag's lumps are moves on the recipe page | [shared-lists.md](shared-lists.md#recipes), [specs/template.md](specs/template.md), part 5 below |
| 2026-12-04 | Anything pushed, pulled or sat on faces the way it is used | Part 3 below |
| 2026-12-04 | A part thinner than about 3 mm per meter of judging distance goes in the texture; see-through panels take their own material; a door hanging off one hinge is damage | [shared-lists.md](shared-lists.md) |
| 2026-12-04 | No new specs for now: learn from the 12 and refine them, with the owner's feedback on models in the browser, logged in [feedback.md](feedback.md) | Zoom levels below |
| 2026-12-04 | Goal 4 raised to about 5K–10K objects, grown from places and ranked by a score; the first version is the trailer park and junkyard (numbers are placeholders) | [goals.md](goals.md), goal 4 |
| 2026-12-04 | The place list leans American for now; research starts with the trailer park and junkyard, zone by zone | [places.md](places.md), First focus |
| 2026-12-04 | No whole vehicles or survivor-built things for now: they wait on hold in `research/places/gates.csv`; vehicle parts stay in | [catalog.md](catalog.md), Decisions |
| 2026-12-05 | From the probe reports: a size on or inside a part is a share of it, and a spec is done when its range test passes; must-haves show from the hero angle; pivot and outline measured closed and at rest | [specs/template.md](specs/template.md), [specs/README.md](specs/README.md), part 3 below |
| 2026-12-05 | Format 6: angles are sizes in degrees, `without` drops a size, a pick's first choice is its default and switches start off | [specs/template.md](specs/template.md), `tools/check.py` |
| 2026-12-05 | How far each damage shape goes; the thin-part rule is for rods and wire; glass takes 1.75 times its class's triangles; default sizes for handles, casters, wheels and knobs | [shared-lists.md](shared-lists.md) |
| 2026-12-05 | Recipe fixes from the probes: a cap's label on top, darkened door edges, folding layouts that can turn, racks clear of casters, a bag's neck start, a mouth that shows, a crumpled empty bag | [recipes/](recipes/spun-profile.md) |
| 2026-12-05 | A facts block may run to about 100 lines for an object with many variants or doors; format 7: `without` drops a damage or a pick choice, and tints are written like picks; a closure doesn't count toward the size class; the drink can's flat top keeps its seam standing past the body | [specs/template.md](specs/template.md), `tools/check.py`, part 3 below, the drink can |
| 2026-12-05 | The folded sheet's nine style words; trade codes stay on its page | [shared-lists.md](shared-lists.md#recipes), [recipes/folded-sheet.md](recipes/folded-sheet.md) |
| 2026-12-05 | Trash types: six ways something became trash; growing the list favors types 1 to 5, and type 6 and junk stay but aren't the focus | [catalog.md](catalog.md#trash-types) |
| 2026-12-06 | A closure counts its triangles apart, up to 100, like a tiny object | [shared-lists.md](shared-lists.md#size-classes), part 3 below |
| 2026-12-06 | From the probes' named parts: a pick's piece takes the option's words, a switch's piece the switch's words, and a must-have piece of the main shape that a size names keeps its name | Part 3 below |
| 2026-12-06 | From the probes' outline points: a curve drags to about 0.8 of the way out; soft lumps and folded sheets have no drag points; the drink can's lid, the range's legs, oven door and drawer, the fridge's freezer door and the paint can's rings get what they need in their specs | Part 6 below, [recipes/spun-profile.md](recipes/spun-profile.md), the four specs |
| 2026-12-06 | From the probes' triangle steps: small objects take 10 to 16 sides; the slider starts as built and may go under the range; counts for going up; must-have wheels count as main round parts; moved pieces print over their part; a label's back counts as inside; closures take no steps; a spec's "in the texture" holds at every step | [shared-lists.md](shared-lists.md#triangle-steps) |
| 2026-12-06 | From the re-probe of the four fixed specs: going up skips a step that would pass the top; rounded edges drop four, two, one piece; a closure follows its object's side count; printed details get markers; column lines drag like row lines; small objects are built at 12 sides | [shared-lists.md](shared-lists.md#triangle-steps), parts 3 and 6 below |
| 2026-12-06 | From the re-probe of the six older specs: a pick choosing a part's design leaves the part its name; a joint takes the first meeting part's name; thin tubes stay at 6 sides going up; a bag's tie counts apart like a closure; a variant may set colors; a triangle range's bottom is a guide | Part 3 below, [shared-lists.md](shared-lists.md), [specs/template.md](specs/template.md) |
| 2026-12-06 | From the lighter rebuild of the ten revised specs: rounded edges drop four, three, two, then one piece; the top of a triangle range is a ceiling, not a target; a panel box door's flat sides keep its color, only the gap line dark; "just" in a tube frame is about 5 mm unless the spec says | [shared-lists.md](shared-lists.md), [recipes/panel-box.md](recipes/panel-box.md), [recipes/tube-frame.md](recipes/tube-frame.md) |
| 2026-12-07 | Rules cleanup: core plus recipe pages plus builder notes; every recipe page in five parts (what it makes, what the spec writes, build steps, defaults, open); status marked in place; the decisions log moved here; 'state' back as a word; recipes are words; 'just' is about 5 mm in the tube frame only; the cart's front gate overhang accepted | [map.md](map.md), [specs/template.md](specs/template.md), [specs/README.md](specs/README.md), [specs/manager.md](specs/manager.md), [words.md](../../docs/words.md), [builder-notes.md](builder-notes.md), [recipes/](recipes/spun-profile.md), [shared-lists.md](shared-lists.md), [shopping-cart.md](specs/shopping-cart.md) |
| 2026-12-07 | Proposals every spec already followed, or the check enforces, settled as agreed in the cleanup: the ten first materials, cork and wax, the four complexity levels, the damage names, the default hero angle, labels on glass and how a spec writes a label, foil and wax as closures, damaged models up to twice the top, the caster's plate no wider than its fork, the condenser coil; the template, the playbook and revising a spec; one page per object, axes and front, part names from their phrase, how we keep it clean; complexity, pile builder, the parts test and the gray test as words; and the recipe rules each page marks without *(proposed)*, like a seam's capped share, one side count per profile, a raised slab's share, door rounds, kite frames, a lump's flat length and ground patch | [shared-lists.md](shared-lists.md), [specs/template.md](specs/template.md), [map.md](map.md), [../../docs/words.md](../../docs/words.md), [recipes/](recipes/spun-profile.md) |
| 2026-12-07 | A recipe's build steps that a probe has built are agreed; steps nothing built, and anything said to go in the normal map, stay proposed until a probe builds them | [recipes/](recipes/spun-profile.md) |
