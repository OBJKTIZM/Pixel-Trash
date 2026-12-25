# Pixel Trash library

One cohesive collection of post-apocalyptic trash and junk for games, where each object is a generator: a lasting spec and a shared recipe that produce many versions. No models are built for now; AI will build them later from this data.

| Doc | What it covers |
|---|---|
| [goals.md](docs/goals.md) | Purpose and goals, on one page. Start here |
| [map.md](docs/map.md) | The six parts of the library. Part 3 holds the rules for every object |
| [decisions.md](docs/decisions.md) | Everything the owner has agreed, in order. A row is added when the owner agrees something |
| [database.md](docs/database.md) | Objects, tags and views |
| [catalog.md](docs/catalog.md) | Groups and categories |
| [objects.md](docs/objects.md) | The first object list, unreviewed |
| [places.md](docs/places.md) | Where objects are found. The list grows from these places. Draft for review |
| [scoring.md](docs/scoring.md) | Gates and a score that decide which objects to add first. Proposed |
| [card-sort.md](docs/card-sort.md) | Field Guide cards sorted into the map |
| [shared-lists.md](docs/shared-lists.md) | Values specs draw on: materials, size classes and their budgets, damage shapes, shared details |
| [builder-notes.md](docs/builder-notes.md) | How the model builder steps triangles, names pieces and lays out textures. Not for spec writers |
| [low-from-the-start.md](docs/low-from-the-start.md) | How the model builder builds a new model with few triangles, and how many each shape takes. Not for spec writers |
| [feedback.md](docs/feedback.md) | The owner's notes on models in the browser, and where each one went: build, spec, recipe or shared |
| [specs/README.md](docs/specs/README.md) | How to write a spec, step by step, for any session. Start here to add an object. `/write-spec <object>` runs it. [specs/manager.md](docs/specs/manager.md) is manager mode, for running several spec sessions at once |
| [recipes/](docs/recipes/spun-profile.md) | The six recipe pages, each holding the rules for its kind of object: [spun profile](docs/recipes/spun-profile.md) (round things), [panel box](docs/recipes/panel-box.md) (boxes with doors), [tube frame](docs/recipes/tube-frame.md) (frames of tubes), [soft lump](docs/recipes/soft-lump.md) (bags and sacks) [folded sheet](docs/recipes/folded-sheet.md) (cardboard) and [boards](docs/recipes/boards.md) (nailed boards, proposed) |
| [specs/template.md](docs/specs/template.md) | Blank one-page spec to copy for a new object: facts in a YAML block at the top, prose below, and the rules every spec follows |
| [specs/drink-can.md](docs/specs/drink-can.md) | The first spec, a drink can, on one page, built on the template. Mostly proposed |
| [tools/check.py](tools/check.py) | Checks every spec's facts against the spec rules and the shared lists, and shows each variant's size class and years. After editing a spec, run `python3 library/tools/check.py` |
| [tools/grok_import.py](tools/grok_import.py) | Converts Grok's spreadsheet into `grok-` zone files. The spreadsheet itself stays out of git; the `grok-` files are the record that places.py reads. Grok's variants are dropped and our own research decides aftermath |
| [tools/places.py](tools/places.py) | Merges the place research in `research/places/`, scores every object and adds the approved ones to objects.md. Run `python3 library/tools/places.py`, or with `--apply` to add |
| [research/](research/data-tooling.md) | Research on tools for the data and the build, and the [Grok brief](research/grok-places-brief.md) for finding objects by place. Kept apart: nothing in it is agreed until it moves into the docs |
| [specs/drink-can-reference.md](docs/specs/drink-can-reference.md) | Research, sources and lessons behind the drink can spec |
| [specs/beer-bottle.md](docs/specs/beer-bottle.md), [specs/cardboard-box.md](docs/specs/cardboard-box.md) | The second and third specs, each with a reference file. The bottle tests a shared recipe; the box tests an object with no standard size |
| [specs/filled-trash-bag.md](docs/specs/filled-trash-bag.md) | The fourth spec and the first irregular object, with a reference file. It tests a shape with no real sizes of its own, worked out from the flat bag |
| [specs/refrigerator.md](docs/specs/refrigerator.md), [specs/shopping-cart.md](docs/specs/shopping-cart.md) | The fifth and sixth specs, each with a reference file: the first body with details and the first assembly |
| [specs/range.md](docs/specs/range.md), [specs/hand-truck.md](docs/specs/hand-truck.md), [specs/sandbag.md](docs/specs/sandbag.md) | Specs seven to nine, each with a reference file. Each tests whether a recipe carries a second object: the panel box, the tube frame and the soft lump |
| [specs/bottle-cap.md](docs/specs/bottle-cap.md), [specs/paint-can.md](docs/specs/paint-can.md), [specs/lawn-chair.md](docs/specs/lawn-chair.md) | Specs ten to twelve, from groups with no spec before, each on an existing recipe |
| [specs/pizza-box.md](docs/specs/pizza-box.md), [specs/car-tire.md](docs/specs/car-tire.md), [specs/wood-pallet.md](docs/specs/wood-pallet.md), [specs/office-chair.md](docs/specs/office-chair.md) | Specs thirteen to sixteen, the first wave on the slimmed rules, each with a reference file: a second folded sheet, a spun profile closed into a ring, the first boards object, and a tube frame whose cushions borrow the panel box |
| [specs/oil-drum.md](docs/specs/oil-drum.md), [specs/plastic-shopping-bag.md](docs/specs/plastic-shopping-bag.md) | Specs seventeen and eighteen, the first of the second wave, each with a reference file: a spun profile with a clamp ring lid, and a soft lump bag with handles |
| [specs/milk-carton.md](docs/specs/milk-carton.md), [specs/chip-bag.md](docs/specs/chip-bag.md) | Specs nineteen and twenty, each with a reference file: the first small folded sheet (a gable top) and the first small soft lump (a pouch sealed at both ends) |
| [browser/](browser/README.md) | The library browser: the main page for moving through groups, categories and objects. How it works and how to run it: [browser/README.md](browser/README.md) |
| [browser/editor.html](browser/editor.html) | The earlier black and white page for browsing and filling in objects, kept as the place the browser's edit link opens. Its fields are the kickoff drafts, not the current spec format; for a spec, copy the template. Opens by double-click |
| [../archive/library-prototypes/](../archive/library-prototypes/README.md) | The navigation prototypes the browser grew out of. Old material, reference only |

Words are defined in [docs/words.md](../docs/words.md), shared with the Field Guide. Earlier material is in [archive/kickoff/](../archive/kickoff/README.md).
