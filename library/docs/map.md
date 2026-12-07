# Pixel Trash: top-level map

Working draft, 2026-12-01, updated 2026-12-04. Everything here can change. Goals are in [goals.md](goals.md), and words are defined in [words.md](../../docs/words.md).

Pixel Trash is a new kind of asset library: one cohesive collection of post-apocalyptic trash and junk for games, where each object is a generator: a lasting spec and a shared recipe that produce many versions. This project defines the library: what is in it, how it is organized, what is recorded about each object, how an AI would build it, and how people work with it. The library's models are not built for now. AI will build them later from this data.

Each point below is marked **agreed**, **proposed** or **open**.

## Decisions so far

Every agreed decision, one line each, with where it lives. To know what is agreed, read this list.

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
| 2026-12-04 | Manager mode: several spec sessions at once, each writing only its own spec and reference file; one manager edits the shared docs | [specs/README.md](specs/README.md#manager-mode), How we keep it clean |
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

Add a line here whenever something is agreed, in the same edit that records it where it lives.

## The six parts (agreed as the starting map)

| Part | Question it answers |
|---|---|
| 1. Catalog | What objects exist, and how are they tagged and grouped? |
| 2. Collections | Which objects belong together for a purpose? |
| 3. Specs | What do we record about each object? |
| 4. Shared lists | What common values do specs draw on? |
| 5. Recipes | How would an AI make it? |
| 6. Presentation | How do people browse, understand and edit it? |

How they connect:

- Objects sit in one flat pool and can be regrouped by any tag. A collection is a saved view of the pool.
- A spec describes one object. It takes its values from the shared lists.
- A spec points to a recipe and adds its own measurements and ratios. Together they are the object's generator.
- Presentation reads all of the other parts.

## The parts in rough outline

### 1. Catalog
- **Agreed direction:** a flat pool of objects with tags, searched, filtered and regrouped on the fly.
- **Agreed direction:** groups are kept for discussing objects and building out the library.
- **Proposed:** the details in [database.md](database.md), the 20 groups in [catalog.md](catalog.md), and the first list in [objects.md](objects.md).
- **Agreed 2026-12-03:** what is in: props, not levels or gameplay, at any size ([catalog.md](catalog.md)).
- **Open:** which tags are required, which level each tag belongs to, the groups themselves.

### 2. Collections
- **Proposed:** a collection is a saved view, plus objects pinned or excluded by hand. Examples: trailer park yard, 1970s kitchen, roadside ditch.
- **Open:** quantities, and whether collections can contain other collections.

### 3. Specs
- **Agreed 2026-12-03:** a spec's facts sit in a YAML block at the top of its page, and the prose below explains them. A fact is written once, in the block. A script, [tools/check.py](../tools/check.py), checks every block against the spec rules and the shared lists. Why: a script, the browser and an AI builder can read exact values, and mistakes get caught at 1K specs ([research](../research/data-tooling.md)).
- **Proposed (2026-12-03):** one page per object on the [template](specs/template.md), with a facts block of about 80 lines at most (agreed 2026-12-04, raised from one screen once probes showed what a builder needs) and a short page of prose. The facts: identity, tags, shape (complexity, recipe, sizes with anchors and ranges, parts), variants, picks and switches, damage and looks, exceptions. The prose: what it is, must-haves, shape notes, goes together, references, exceptions, open. The field names, the era wording and how a variant overrides its object are on the template. The examples so far are the [drink can](specs/drink-can.md), the [beer bottle](specs/beer-bottle.md), the [cardboard box](specs/cardboard-box.md), the [filled trash bag](specs/filled-trash-bag.md), the [refrigerator](specs/refrigerator.md), the [shopping cart](specs/shopping-cart.md), the [range](specs/range.md), the [hand truck](specs/hand-truck.md), the [sandbag](specs/sandbag.md), the [bottle cap](specs/bottle-cap.md), the [paint can](specs/paint-can.md) and the [lawn chair](specs/lawn-chair.md). Research and reasons go in a separate reference file, like [specs/drink-can-reference.md](specs/drink-can-reference.md).
- **Proposed:** a spec writes only what is true of that object. How its materials break and age, and its size class's budget, come from the [shared lists](shared-lists.md); the spec lists only exceptions. Tags the database can work out are left out.
- **Proposed:** a spec carries one status line and an Open list, not a mark on every line. The agreed, proposed and open marks stay here in the map.
- **Proposed rules for every object** (written once here, so specs don't repeat them):
  - Meters, Y up, pivot at the center of the base, front facing +Z. A round object's front is the middle of its label or its main feature, like a can's opening. *Proposed 2026-12-04, from the drink can probe.* An object with no label or main feature faces a long side to +Z. *Proposed 2026-12-04, from the cardboard box probe.* An object that is pushed, pulled or sat on faces the way it is used: a cart or a hand truck its direction of travel, a chair where you sit down. *Agreed 2026-12-04, from the tube frame recipe.*
  - Outline in the mesh, small bumps in the normal map, print in the color texture. Tiny or hidden parts are left out. Labels on glass are made from the glass's own faces, taking the opaque material, so nothing overlaps: see [Labels](shared-lists.md#labels) (proposed 2026-12-05, replacing faces just off the surface). *Proposed 2026-12-04, from the probe revisions of the drink can, beer bottle and cardboard box.*
  - Small objects are judged at arm's length (0.6 m). At 10 m only the main color and outline read. A brand name needs letters about 25 mm tall to read at 2 m.
  - Every outside face is finished, bottoms included. Insides are not modeled unless seen.
  - An opening nobody can see into, like a can's, is printed on the texture, not cut. *Proposed 2026-12-04, from the drink can probe.*
  - Parts on a texture layout keep a small gap between them, so colors don't bleed across. *Proposed 2026-12-04, from the drink can probe.*
  - Every damage keeps the whole object's texture layout, so any look works on any damage. The layout keeps a small spot for broken edges, so damage that opens the shape has something to show. *Proposed 2026-12-04, from the beer bottle probe.*
  - Wire mesh, grilles, netting and woven webbing (webbing added from the lawn chair, agreed 2026-12-04) are a see-through cutout texture on flat panels, seen from both sides, not modeled wire. *Agreed 2026-12-04, from the shopping cart.*
  - **Named parts.** *Proposed 2026-12-05, from the specs backlog, for click to edit in the browser.* Every piece of a model carries the name its spec uses, so a click on the model finds that piece's controls. A loose part or fixed detail is named by its phrase's words before the first comma (`body label`, `stay tab`, `toe grille`). The main shape is `body`, but a piece of it that a size names and that is a must-have keeps its own name, like a bag's `neck`. A piece a pick makes takes the chosen option's words (`crown cap`, `cork`), but a pick that only chooses an existing part's design leaves the part its own name (`arm caps`, `shelves`) (agreed 2026-12-06, from the re-probe of the six older specs), and a piece a switch makes takes the switch's words before the first comma (`neck label`). *Agreed 2026-12-06, from the probes' named parts.* A panel box's doors and drawers take their words from the layout's front line (`freezer door`), and a tube frame's tubes take their layout line's name (`handle`). Repeated pieces share one name with a number, counting from the front left: `caster 1` to `caster 4`. A joint where several parts meet takes the name of the first of them in the spec's layout (agreed 2026-12-06, from the re-probe of the six older specs). A piece links to its controls by name: the sizes that name it (`wheel diameter` belongs to `wheel`), the pick or switch of the same name, and its layout line. A hole a part leaves keeps the name its sizes give it, like the opening a can's torn-out tear strip leaves (proposed 2026-12-06, from the second revision of the four fixed specs). A piece moved into the texture by a triangle step keeps an empty marker with its name where it sits, so a click still finds it, and the marker names the part it is printed on. A fixed detail the spec prints, like a can's opening or a range's clock, gets a marker the same way (agreed 2026-12-06, from the re-probe of the four fixed specs). An exported model keeps these names.
  - Wear sits on a clean base, where its cause acts: knocks on edges, stains where water stands, fading on the sun side.
  - The hero angle is two numbers, turn and tilt, with a default in the shared lists. A spec stores its own only when another angle reads better.
  - Pivot and outline are measured with the object closed and at rest: a hanging handle, an open door or a loose part doesn't move them. An object that overhangs its feet, like a chair's back, takes its pivot from the middle of what touches the ground. *Agreed 2026-12-05, from the paint can, lawn chair and trash bag probes.*
  - Once models exist, a script checks: triangles within budget, one material unless glass, size within 1 mm, texture layout matches.
- **Agreed (2026-12-02, from the drink can):**
  - Every spec lists other names people search for ("also called").
  - Every size names its source and where it is measured (in the reference file). Real sizes are anchors, rounded to 1 mm; the recipe works in ranges.
  - Must-haves are set on the object, and a variant can override them. A must-have has to read from the hero angle at the class's judging distance. One that doesn't becomes a detail, or the spec stores a hero angle that shows it. On tiny objects, print reads as color and shape, not letters. *Agreed 2026-12-05, from the probe reports: the cap's teeth, the sandbag's seam, the cart's gate, the fridge's door seam, the paint left in a can and the open bag's mouth didn't show.*
  - Variants are a short named list where real standard sizes exist. Objects without them use ranges in the recipe.
  - Open and closed are variants. A state can include another object, like the cap on a sealed bottle; the object's height leaves it out. *Proposed 2026-12-04, from the probe revisions of the drink can, beer bottle and cardboard box.* Where one object sits on another, the host's range ends at the guest's real size, like a bottle's finish against a crown cap, and the guest may change shape on its host, like a cap hugging the lip. *Proposed 2026-12-06, from the closures probe.* A closure, like a cap, cork, foil or wax, never counts toward the size class, which comes from the object's own outline (agreed 2026-12-05, from the beer bottle's corked Belgian, about 311 mm with its cork). Nor toward its triangles: a closure has its own budget, up to 100 (agreed 2026-12-06, [shared lists](shared-lists.md#size-classes)).
  - Designs that differ only between makers, like can lids, are a choice inside the recipe.
- **Leaning:** labels are their own axis, apart from looks.
- **Proposed (2026-12-05, from the shopping cart revision):** an object that nests, like a cart, checks each part against its twin one nest step on, so one slides into the next without parts passing through. Its spec names the margin, measured middle to middle, and a part as thick as the margin clears its twin by it (proposed 2026-12-06, from the second revision of the six older specs). A part pushed aside in a nest, like a cart's gate, swings until it rests on its neighbor, and the spec says what it rests on (proposed 2026-12-06, from the lighter rebuild, where a fixed gate swing failed a row of three).
- **Agreed 2026-12-02:** a pile is one object only if it reads as one lump; piles built from objects are made by a pile builder ([catalog.md](catalog.md), rule 5).
- **Agreed (2026-12-04, from the filled trash bag):** the size class comes from the outline only. A longer size that isn't the outline is marked `outline: false`, and the check skips it (template rules, format 2).
- **Agreed (2026-12-04, from the refrigerator and shopping cart):** no new fields for body with details or assembly yet. Where parts sit fits in one phrase per part, and how they connect fits under Shape (template rules). Three gaps wait until a third spec needs them: a variant can't change a ratio (the bottom freezer), a size can't be a sum of others (the cart's basket floor), and there is no field for angles (how far a door opens). Angles became sizes in degrees once four specs needed them (agreed 2026-12-05, format 6). A row of nested objects, like carts, may be the pile builder's work if more turn up. Agreed 2026-12-04, from the recipe pages: how the main pieces sit and join now goes in a `layout` list in the block (format 5), since a builder reads only the block.
- **Agreed (2026-12-04, from the range, hand truck and sandbag):** a variant can change anything on its object: sizes and ratios, a size only it has, parts, switches and states. Picks stay plain words. Sums stay out, and the prose explains them. The template is on format 3. A share can't have a range yet, so proportions change only between named variants. Agreed 2026-12-04, after the beer bottle and paint can: a share takes a range (template rules, format 4). A state that opens now names an angle size for how far, since angles are sizes in degrees (agreed 2026-12-05, format 6).
- **Proposed (2026-12-04, from the range, hand truck and sandbag):** a pose, like a cart on its side or a hand truck on its back, is the scene builder's: it turns the model, and specs don't list it. Contents that pour, like sand, belong to the damaged model; contents that are library objects are the pile builder's. Contents that set hard, like dried paint in an opened can, are a pick (agreed 2026-12-04, from the bottle cap, paint can and lawn chair). A label facing up, like a bottle cap's, has no front: it reads upright from the hero angle (agreed 2026-12-04, from the bottle cap, paint can and lawn chair).
- **Open:** which fields are required, and how many looks one object may have.

### 4. Shared lists
- **Proposed:** materials, eras, sizes, damage, looks, places. Labels and fictional brands get their own database.
- **Proposed (2026-12-03):** a first draft in [shared-lists.md](shared-lists.md): materials (how each breaks and ages), size classes with budget defaults, and damage shape names.
- **Agreed (2026-12-04, from the refrigerator and shopping cart):** a budget for large objects up to 3 m, with huge objects over 3 m still open; sides that follow each part's thickness; finishes for steel (painted, plated, stainless); and a first list of shared details.
- **Proposed (2026-12-03):** four degrees of complexity, for how much an object can vary: single shape, body with details, assembly, irregular. A spec names its complexity.
- **Open:** the values, all working guesses so far. Eras, looks and places are not written yet.

### 5. Recipes
- **Proposed:** a short list of recipes shared by many objects, such as a profile spun around an axis for cups, cans and bottles. Each covers steps, measurements, ratios, style rules and prompts.
- **Proposed (2026-12-03):** a spec and its recipe together are the object's generator. The spec names what can change: sizes, picks, switches, damage and looks, and which combinations are real. Untested until one spec is run through a recipe.
- **Proposed (2026-12-04, from the beer bottle and cardboard box):** two recipes are named so far. A spun profile covers the can and the bottle, with a choice of what sits on top (a lid or a crown finish). A folded sheet covers the box, named by its trade style code (FEFCO 0201). Two objects needing no new recipe is the first sign the shared recipes hold.
- **Proposed (2026-12-04, from the filled trash bag):** a third recipe, the soft lump: a squashed sphere gathered into a tied neck, with folds in the normal map and contents shown only as bulges. It varies by a few hand-described lumps rather than many sizes. It could also cover the sandbag, flour sack, cement bag and bulk sack.
- **Proposed (2026-12-04, from the refrigerator and shopping cart):** two more recipes. The **panel box**, a box with rounded edges whose faces are cut into doors, drawers and panels, with shared details placed on them, could cover the range, washer, dryer, dishwasher, microwave, filing cabinet and locker. The **tube frame**, bent tubes joined at nodes with see-through panels, could cover the hand truck, wheelbarrow, lawn chair, wire shelf and bike frame. That makes five recipes for six specs: each new complexity brought one, so the next specs should test reuse.
- **Agreed (2026-12-04, from the range, hand truck and sandbag):** four recipes, each carrying at least two objects: the spun profile (can, bottle), the soft lump (trash bag, sandbag), the panel box (refrigerator, range) and the tube frame (shopping cart, hand truck). Since then the spun profile carried the paint can and bottle cap, and the tube frame the lawn chair, all with nothing new (agreed 2026-12-04, from the bottle cap, paint can and lawn chair). The folded sheet (box) stays proposed until a second object uses it; its style words were agreed 2026-12-05. Each recipe carried its second object, and each grew one option. The panel box joins several boxes at named faces, with legs if needed (the range's backguard, the early range on legs). The tube frame sweeps any profile, round tube, flat bar or channel, and its panels are solid or see-through (the hand truck's nose plate). The soft lump stands or lies, takes a fill level, and runs from ball to pillow (the sandbag).
- **Agreed (agreed 2026-12-04, from the spun profile recipe):** each recipe has a page in [recipes/](recipes/spun-profile.md), and the [spun profile](recipes/spun-profile.md) sets the headings every recipe page follows: what it makes, what it reads from a spec, steps, measurements, style rules, and what it leaves open. A recipe holds the defaults every spec would otherwise guess, like how far a curve bulges between two rings, and a spec overrides them only when it must. Designs that differ between makers are described on the recipe page. A recipe may borrow another recipe's step for one detail, like the paint can's wire handle from the tube frame. Recipes are words: build code stays in the Field Guide's probes for now. Each recipe's top or main choices become a fixed list of words in the spec's recipe line, in one template change once every recipe page is written.
- **Agreed (2026-12-04, from the soft lump, panel box and tube frame recipe pages):** each recipe's main choices are fixed words in the spec's recipe line, listed in the [shared lists](shared-lists.md#recipes) (format 5). Where the main pieces sit and join, like a panel box's front or a tube frame's paths, goes in a `layout` list in the block. A bag's filled sizes leave its neck out. A bag's settled shapes, like slumped or overstuffed, are moves on the [soft lump](recipes/soft-lump.md) page that a spec's lump pick names, not sizes written in each spec.
- **Open:** how a prompt is assembled from a spec. A first list of shared details is in the [shared lists](shared-lists.md).

### 6. Presentation
- **Proposed:** explored alongside every other level, since seeing the data will shape it.
- **Built ahead (2026-12-03):** the library browser in [browser/](../browser/index.html). It reads the catalog and the specs through `build.py` and never writes them. A spec that fails the check is left out.
- **Proposed (2026-12-04):** pause browser polish until about four specs exist, so its pages aren't shaped around one example.
- **Proposed (2026-12-04, from the browser's stand-in sliders):** the browser's controls come only from the spec, so each object's panel fits it with nothing set by hand. A size with a range is a slider from its anchor; a share follows its parent; a fixed size is a number; a pick is a choice; a switch is on or off; a variant is a preset of every size; a state is a button; the size class's budget sets the triangles. The spec says what can change and how far, never how the panel looks. Moving a control needs a generator, the recipe in code, which takes sizes as well as a variant; for now that is each probe's build code in the Field Guide. An approved object is a generator that passed review, and an exported model is one setting of it. Sliders also test the rule that ranges fit at every corner: every slider at either end should still give a believable object, and what breaks goes in the [feedback log](feedback.md).
- **Proposed (2026-12-05, from the specs backlog): what an export holds.** An exported model is one setting of the generator (above), so it carries that setting with it.
  - **Format:** glTF binary, a `.glb` file. One file holds the mesh, its named parts, its materials and its textures, and Blender and the common game engines open it. glTF uses meters, Y up and +Z front, the same as map part 3, so nothing is turned on the way out. Other formats wait until a game needs one.
  - **In the file:** the model at its setting, every piece named as in part 3, one material (plus glass or see-through panels' own), and the three textures as PNG inside it. The setting is stored in the file too, in glTF's space for extra data: the object, its spec's draft, the variant, state, damage and look, and every size, pick, switch, tint, outline edit and the triangle step. That lets the browser open an exported model back at its setting, or rebuild it after the spec changes. The spec itself stays in the library and isn't copied.
  - **Names:** the object, variant, state, damage and look, in lower case, words joined by hyphens and parts by underscores, leaving out what is the default: `beer-bottle_longneck-12-oz_sealed_snapped_weathered.glb`. When sliders have moved off the variant's own sizes, a short code made from the setting is added, like `_c7f2`, so two different models never share a name. Once objects get ids, the id goes first.
  - **A set:** exporting every variant, state and damage of an object writes one folder named after the object, with the files named as above.
- **Proposed (2026-12-05, from the specs backlog): a thumbnail for each model.** A small picture saved when a model is built, so the gallery shows pictures without loading any 3D model.
  - **Picture:** square, 512 by 512 pixels, a WebP file with a see-through background, so the gallery's own tile color shows behind it in light and dark. 512 stays sharp on the gallery's tiles at their usual sizes, and on sharp screens. One is about 20 to 40 KB, so 10,000 of them stay under half a gigabyte.
  - **View:** the object's hero angle, its spec's own where it stores one, with the shared studio light. The camera fits the whole outline with a small margin, so a can and a fridge both fill their tile; the picture shows shape, not size.
  - **Which models:** every model built gets one, at the same moment and from the same setting. The gallery shows the object's default version: its first variant, first state, whole, with its default look.
  - **Where and named:** beside its model, with the same name as its export and `.webp` in place of `.glb`: `beer-bottle_longneck-12-oz_sealed.webp`.
  - **Kept fresh:** a thumbnail older than its model is made again. Until an object has a model, the gallery shows what it shows today.
  - **Until model files exist:** the probes build each model in the page, and no model files are saved yet. Until they are, thumbnails are rendered from the probe's build, kept in `library/browser/thumbs/` under the same names, and made again when the probe's build or the spec changes. They move beside the models once model files exist.
- **Proposed (2026-12-05, from the specs backlog): texture fields, first version.** The least a spec says for the texture panel to show an object's look. The full look spec comes later. Every model has the same three textures: color, a normal map for small bumps, and one map for how shiny and how metal each spot is. Their size comes from the size class. The panel shows:
  - **Regions:** the spots of the texture sheet, named like the parts on them (Named parts in part 3), from the recipe page's texture layout step. A spec writes nothing for these.
  - **Tints:** each zone that takes a color, with its usual colors to pick from, default first, like `body: white or harvest gold or avocado`. The spec's `tints` take the same form as picks (agreed 2026-12-05, format 7).
  - **Label slots:** each label the spec names (see [Labels](shared-lists.md#labels)), with its print area worked out in mm from its band and degrees, so an image can be fitted.
  - **Finish:** the finish pick, where the spec has one.
  - **Wear:** one slider from new to ruined. How it looks comes from each material's and finish's "ages by" in the shared lists, and where it sits follows the wear rule above. A spec writes nothing for it unless its object wears differently.
  Looks, the named sets of these settings like rusty or faded, are still to write in the shared lists.
- **Proposed (2026-12-05, from the specs backlog): outline editing.** Some points of a shape can be dragged on the model itself: a spun profile's rings, a tube frame's bends and ends, a panel box's row and column lines (column lines agreed 2026-12-06, from the re-probe of the four fixed specs). A point can move only where a size in the spec moves it. Dragging changes that size, or its share, and stops at the ends of its range, so an edited outline is always one the spec allows; a point that moves both ways, like a ring's width and height, changes two sizes. A point no size moves stays put. The curve between two points, like how far a bottle's shoulder bulges, can be dragged between the limits its recipe page gives. An edit never adds or removes a point: a new ring or bend is a spec change. Edits are settings, saved with the model like slider values; they change the spec only through a revision the owner agrees. To make more of a shape editable, the spec gives that point a size. A soft lump or a folded sheet has no points to drag: its size sliders do the job (agreed 2026-12-06, from the probes' outline points).
- **Open:** what the browser needs that specs don't hold yet: a list of looks, and a typical triangle count per size class.

## How we keep it clean (proposed 2026-12-04)

**Layers.** Each layer feeds the one below, and nothing below changes anything above.

| Layer | Docs | Its job |
|---|---|---|
| 1. Direction | [goals.md](goals.md), this map | Why, and what is decided |
| 2. Rules | [words.md](../../docs/words.md), [catalog.md](catalog.md), [shared-lists.md](shared-lists.md), [specs/template.md](specs/template.md) | What every spec draws on |
| 3. Content | [objects.md](objects.md), `specs/*.md` and their reference files | The objects themselves |
| 4. Views and tools | `tools/check.py`, `browser/build.py`, the browser | Made from layers 2 and 3, never a source |

Research, [card-sort.md](card-sort.md), the archive and the Field Guide's probe reports (`field-guide/probes/`) sit to the side. Nothing in them counts until it moves into a layer. A probe builds throwaway models from a spec and reports what the spec doesn't say; the spec manager moves its lessons, like a spec session's.

**One home per fact.** Each fact is written in one doc, and others link to it. A spec holds only what is true of that one object.

**After each spec, move its lessons up** to the most general place where they are still true:

| A lesson that is... | Goes to |
|---|---|
| Only about this object | The spec, or its reference file |
| True because of material or size | [shared-lists.md](shared-lists.md) |
| True of every spec | The template, or part 3 of this map |
| About recipes | Part 5 of this map |
| About a word | [words.md](../../docs/words.md) |
| A change of direction | [goals.md](goals.md), What changed |

**Changing the template.** Raise `format` in the template and in `tools/check.py` when the fields change. The check then flags every spec still on the old format.

**Sessions.** One session edits the shared docs at a time. A browser session reads specs and docs and doesn't write them. Each session commits its own work when it stops. *Agreed 2026-12-04:* in [manager mode](specs/README.md#manager-mode), several spec sessions run at once. Each writes only its own spec and reference file; the manager is the one session editing the shared docs, and commits the batch when the owner asks.

## Zoom levels

1. **Purpose and map:** done enough to work from
2. **Catalog and collections:** the catalog is drafted; collections are not started
3. **Specs:** routine since 2026-12-04, written in batches with the [spec playbook](specs/README.md). Part 3 names the examples so far. Paused 2026-12-04 at 12 specs: the owner looks at their models in the browser, and the feedback refines the specs, recipes and shared lists before more are written
4. **Recipes** (here now, from 2026-12-04): each shared recipe written out, with steps, measurements and style rules, starting with the spun profile
5. Individual objects, group by group

## Level 1: purpose

The purpose is in [goals.md](goals.md). Who the library is for first is open there.

**Ways people use it (proposed)**

- **The librarian** defines, sorts and edits it, and needs to see the whole and find the gaps.
- **An AI builder** reads a spec and its recipe, and needs enough detail to make the model without guessing.
- **A scene builder** looks for objects by place or purpose, and pulls out collections of them.

## Parked

- **Simulation specs:** what data simulations need (weight, stiffness, breakage, floating, how things pile up). Set aside on 2026-11-30 to return to later.

## Reference material

[archive/kickoff/](../../archive/kickoff/README.md) holds the first quick exploration. It is useful source material, and nothing in it is locked.
