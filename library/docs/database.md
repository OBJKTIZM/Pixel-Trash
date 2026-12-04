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
