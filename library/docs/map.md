# Pixel Trash: top-level map

Working draft, 2026-12-01. Everything here can change. Goals are in [goals.md](goals.md), and words are defined in [words.md](../../docs/words.md).

Pixel Trash is a new kind of asset library: one cohesive collection of post-apocalyptic trash and junk for games, where each object is a generator: a lasting spec and a shared recipe that produce many versions. This project defines the library: what is in it, how it is organized, what is recorded about each object, how an AI would build it, and how people work with it. The library's models are not built for now. AI will build them later from this data.

Each point below is marked **agreed**, **proposed** or **open**.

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
- **Proposed (2026-12-03):** one page per object on the [template](specs/template.md), with one screen of facts and a short page of prose. The facts: identity, tags, shape (complexity, recipe, sizes with anchors and ranges, parts), variants, picks and switches, damage and looks, exceptions. The prose: what it is, must-haves, shape notes, goes together, references, exceptions, open. The field names, the era wording and how a variant overrides its object are on the template. The first example is [specs/drink-can.md](specs/drink-can.md). Research and reasons go in a separate reference file, like [specs/drink-can-reference.md](specs/drink-can-reference.md).
- **Proposed:** a spec writes only what is true of that object. How its materials break and age, and its size class's budget, come from the [shared lists](shared-lists.md); the spec lists only exceptions. Tags the database can work out are left out.
- **Proposed:** a spec carries one status line and an Open list, not a mark on every line. The agreed, proposed and open marks stay here in the map.
- **Proposed rules for every object** (written once here, so specs don't repeat them):
  - Meters, Y up, pivot at the center of the base, front facing +Z.
  - Outline in the mesh, small bumps in the normal map, print in the color texture. Tiny or hidden parts are left out.
  - Small objects are judged at arm's length (0.6 m). At 10 m only the main color and outline read. A brand name needs letters about 25 mm tall to read at 2 m.
  - Every outside face is finished, bottoms included. Insides are not modeled unless seen.
  - Every damage keeps the whole object's texture layout, so any look works on any damage.
  - Wear sits on a clean base, where its cause acts: knocks on edges, stains where water stands, fading on the sun side.
  - The hero angle is two numbers, turn and tilt, with a default in the shared lists. A spec stores its own only when another angle reads better.
  - Once models exist, a script checks: triangles within budget, one material unless glass, size within 1 mm, texture layout matches.
- **Agreed (2026-12-02, from the drink can):**
  - Every spec lists other names people search for ("also called").
  - Every size names its source and where it is measured (in the reference file). Real sizes are anchors, rounded to 1 mm; the recipe works in ranges.
  - Must-haves are set on the object, and a variant can override them.
  - Variants are a short named list where real standard sizes exist. Objects without them use ranges in the recipe.
  - Open and closed are variants.
  - Designs that differ only between makers, like can lids, are a choice inside the recipe.
- **Leaning:** labels are their own axis, apart from looks.
- **Agreed 2026-12-02:** a pile is one object only if it reads as one lump; piles built from objects are made by a pile builder ([catalog.md](catalog.md), rule 5).
- **Open:** which fields are required, and how many looks one object may have.

### 4. Shared lists
- **Proposed:** materials, eras, sizes, damage, looks, places. Labels and fictional brands get their own database.
- **Proposed (2026-12-03):** a first draft in [shared-lists.md](shared-lists.md): materials (how each breaks and ages), size classes with budget defaults, and damage shape names.
- **Proposed (2026-12-03):** four degrees of complexity, for how much an object can vary: single shape, body with details, assembly, irregular. A spec names its complexity.
- **Open:** the values, all working guesses so far. Eras, looks and places are not written yet.

### 5. Recipes
- **Proposed:** a short list of recipes shared by many objects, such as a profile spun around an axis for cups, cans and bottles. Each covers steps, measurements, ratios, style rules and prompts.
- **Proposed (2026-12-03):** a spec and its recipe together are the object's generator. The spec names what can change: sizes, picks, switches, damage and looks, and which combinations are real. Untested until one spec is run through a recipe.
- **Open:** the list of recipes, the list of shared details (knobs, handles, vents), and how a prompt is assembled from a spec.

### 6. Presentation
- **Proposed:** explored alongside every other level, since seeing the data will shape it.
- **Open:** all of it.

## Zoom levels

1. **Purpose and map** (here now)
2. Catalog and collections
3. Specs
4. Recipes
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
