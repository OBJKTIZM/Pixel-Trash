# Database: objects, tags and views

Working draft, 2026-12-01. Everything here is proposed and can change. Words are defined in [words.md](../../docs/words.md).

## The idea

In a library this size (see goal 4 in [goals.md](goals.md)), a fixed tree of folders forces every object into one place. Instead, objects sit in one flat pool. People search, filter and regroup the pool however they need.

**Record a few facts and derive the rest.**

## Objects

Each object has:

- **A permanent ID.** It never contains a group or tag, so anything can be re-sorted without breaking links.
- **One plain name.** The answer to "what is it?": paper cup, oil drum, lawn chair. A first list is in [objects.md](objects.md).
- **One spec.** It holds the measurements and ratios, and points to a recipe.
- **One group and category.** Labels for planning and discussion, from [catalog.md](catalog.md). They can change at any time.
- **Tags.** Described below. Which level each belongs to is open.

All variations of an object share its spec, so thousands of models need far fewer specs.

## Tags

Values come from shared lists, so "metal", "steel" and "rusty metal" don't become three separate tags.

| Tag | Answers | Values per object | Example values |
|---|---|---|---|
| Material | What is it made of? | Several, one marked main | paper, steel, glass |
| Size | How big is it really? | Measured | height, width and depth in cm |
| Place | Where is it found? | Several | roadside, kitchen, junkyard |
| Use | What was it for? | Several | drinking, sitting, storage |
| Era | When is it from? | A range | 1970s, 1950s on, any |
| Waste stream | How would it be thrown away? | One main | household, e-waste, scrap metal |
| Damage | How can its shape change? | Several | whole, crushed, torn |

## Derived tags

These are worked out from recorded facts, not tagged by hand. Each needs a rule for mixed objects, and an object can override the result.

| Derived tag | Worked out from | Example rule for mixed objects |
|---|---|---|
| Size class | Measurements | Largest dimension |
| Form | Recipe | The main part's recipe: spun, box, sheet, frame or soft. Proposed 2026-12-03: it was a recorded tag, but the recipe already says it |
| Broad material | Material | Main material |
| Burnable | Material | Main material burns |
| Floats | Material and form | Open; hollow objects need care |
| Rusts | Material | Any exposed part rusts |
| Recyclable | Material and waste stream | Open |

These are for search and description only. Detailed simulation data stays parked.

## Views

- **Search:** by word, and later by meaning ("things under a couch", "more like this").
- **Filter:** by any tag, recorded or derived, such as metal, burnable or smaller than a chair.
- **Regroup:** by any tag, stacked in any order, such as place, then material, then size.
- **Grid:** two tags crossed. Empty cells show what the library may be missing.
- **Collection:** a saved view, plus objects pinned or excluded by hand. New objects that match join automatically.
- **Groups:** the default view for planning and building out the library.

## Files and loading

*Proposed 2026-12-06, from the specs backlog.* How the library's files are laid out and what loads when, without a database server. The library is text files in git, a build step, and a browser served from a folder. That holds to the goal's 5,000 to 10,000 objects, with one change to how specs load.

**Where things are kept today:**

| What | Where | Size now | Loads |
|---|---|---|---|
| The catalog: groups, categories, object names | `docs/objects.md`, written into `browser/js/catalog-data.js` by `build.py` | 28 KB for 1,701 objects, about 16 bytes each | All at once |
| Specs and their facts | `docs/specs/<object>.md`, written by `build.py` into one file each, `browser/specs/<object>.json`, and a small index, `browser/js/specs-index.js` | 10 to 25 KB a spec; the index 3 KB for 20 specs | The index at once; a spec when its object opens |
| Shared lists and recipes | `docs/shared-lists.md`, `docs/recipes/` | Small | Read by the build |
| Models | Built live in the page by each probe's `build.js`; a few test models as `.glb` | Code only | One object at a time, when opened |
| Thumbnails | `browser/thumbs/`, with an index | About 30 KB each | Only the tiles on screen |

**At the goal's size:**

- **The catalog stays one file loaded at once.** 10,000 names come to about 170 KB, and a few tags each, like size class and material, to under 1 MB. Search, filters and regrouping need every object at hand, and that size loads in a moment.
- **Specs are one file each.** 15 KB a spec means 15 MB at 1,000 specs, too much to load up front. So the build writes one file per spec, `browser/specs/<object>.json`, loaded when the object is opened, and a small index, `browser/js/specs-index.js`, with a line per spec: that it has one and its other names for search. Done 2026-12-09, from the browser review, in place of the one `specs-data.js` that held them all.
- **Not every model is stored.** An object with 5 variants, 3 states and 6 damages has 90 models, so 10,000 objects would mean close to a million. The spec and its recipe are the lasting part, and a model is one setting of them. So the library keeps only what someone saved: exports, and each object's approved default version. Every other version is built when asked for.
- **Thumbnails load only for tiles on screen**, as now. One per object's default version is about 300 MB at 10,000 objects, on disk but never loaded at once.
- **Folders follow the flat pool.** Files are named by the object, and by its permanent ID once IDs exist, never by group or category, so re-sorting never moves a file.
- **Git keeps what is written by hand:** docs, specs, recipes, code. Models and thumbnails can always be made again, so once they run to thousands they leave git and are kept, and backed up, as files beside it. Until then they stay in git, since they are few and small.

**When a database would be worth it:** when several people edit the catalog at once, or when the browser needs to search more than fits in memory. Neither is close. Revisit at about 10,000 objects, or when the library gets more than one editor.

## Links between objects

- **Goes with:** lid and cup.
- **Part of:** hubcap and wheel.
- **Found near:** can and cooler.

## Open questions

- Which tags are required on every object?
- **Where do tags belong?** Agreed 2026-12-02: record a fact at the highest level where it is always true, and let lower levels override it. On the drink can, era, size and "rusts" turned out to be variant facts.
- Should look be a tag, as damage is?
- Do similar objects (drink can, food can, paint can) need something shared above them, or is a shared recipe enough?
- Can a collection contain other collections?
- Who tags at this scale: AI first with review, or by hand?
