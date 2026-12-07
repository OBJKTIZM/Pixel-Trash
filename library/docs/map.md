# Pixel Trash: top-level map

Working draft, 2026-12-01, updated 2026-12-07. Everything here can change. Goals are in [goals.md](goals.md), and words are defined in [words.md](../../docs/words.md).

Pixel Trash is a new kind of asset library: one cohesive collection of post-apocalyptic trash and junk for games, where each object is a generator: a lasting spec and a shared recipe that produce many versions. This project defines the library: what is in it, how it is organized, what is recorded about each object, how an AI would build it, and how people work with it. The library's models are not built for now. AI will build them later from this data.

Agreed unless marked *proposed* or *open*.

## Decisions so far

The owner's agreements, in order, are in [decisions.md](decisions.md).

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
- The 20 groups in [catalog.md](catalog.md).
- *(proposed)* The details in [database.md](database.md), and the first list in [objects.md](objects.md).
- What is in: props, not levels or gameplay, at any size ([catalog.md](catalog.md)).
- *(open)* Which tags are required, and which level each tag belongs to.

### 2. Collections
- *(proposed)* A collection is a saved view, plus objects pinned or excluded by hand. Examples: trailer park yard, 1970s kitchen, roadside ditch.
- *(open)* Quantities, and whether collections can contain other collections.

### 3. Specs

How to write a spec is in the [template](specs/template.md) and the [spec playbook](specs/README.md). The rules below hold for every object, so specs don't repeat them.

- **Axes.** Meters, Y up, pivot at the center of the base, front facing +Z. A round object's front is the middle of its label or its main feature, like a can's opening. An object with no label or main feature faces a long side to +Z. An object that is pushed, pulled or sat on faces the way it is used: a cart or a hand truck its direction of travel, a chair where you sit down. Left and right are as you face the object's front, unless the spec says whose, like the sitter's right. *(proposed)*
- **At rest.** Pivot and outline are measured with the object closed and at rest: a hanging handle, an open door or a loose part doesn't move them. Handles and necks lying loose at rest, like a bag's, stay out of the outline. An object that overhangs its feet, like a chair's back, takes its pivot from the middle of what touches the ground. A hanging state pivots at the point it hangs from, and keeps the size class of the object's first state.
- **What goes where.** Outline in the mesh, small bumps in the normal map, print in the color texture. Tiny or hidden parts are left out. An opening nobody can see into, like a can's, is printed on the texture, not cut.
- **Reading distance.** Each size class's judging distance and the default hero angle are in the [shared lists](shared-lists.md#size-classes). At 10 m only the main color and outline read. A brand name needs letters about 25 mm tall to read at 2 m. *(proposed)*
- **Wire mesh**, grilles, netting and woven webbing are a see-through cutout texture on flat panels, seen from both sides, not modeled wire.
- **Labels facing up**, like a bottle cap's, have no front: the label reads upright from the hero angle. A lying bag with its print facing up turns its long side to the front instead, as the [soft lump](recipes/soft-lump.md) says.
- **Editable outline.** To make more of a shape draggable on the model (part 6), the spec gives that point a size. *(proposed)*
- **Not in a spec.** A pose, like a cart on its side or a chair tipped over, is the scene builder's: it only turns the model, and specs don't list it. *(proposed)* Anything that changes shape is a state or damage. Moving things, like a bag blowing, are in no spec. Contents that pour, like sand, belong to the damaged model; contents that are library objects are the pile builder's. *(proposed)* Contents that set hard, like dried paint in an opened can, are a pick.
- *(open)* Which fields are required, and how many looks one object may have.
- *(open)* Whether labels become their own axis, apart from looks. For now a different label is a look ([words.md](../../docs/words.md)).
- *(open)* How variants on two axes combine, like a drum's size and its open head.
- *(open)* How an object made from another builds on its spec, like the burn barrel on the oil drum.

### 4. Shared lists
- *(proposed)* Materials, eras, sizes, damage, looks, places. Labels and fictional brands get their own database.
- *(proposed)* A first draft in [shared-lists.md](shared-lists.md): materials (how each breaks and ages), size classes with budget defaults, and damage shape names.
- A budget for large objects up to 3 m, with huge objects over 3 m still open; sides that follow each part's thickness; finishes for steel (painted, plated, stainless); and a first list of shared details.
- Four degrees of complexity, for how much an object can vary: single shape, body with details, assembly, irregular. A spec names its complexity.
- *(open)* The values, all working guesses so far. Looks and places are not written yet.

### 5. Recipes
- Six recipe pages: the [spun profile](recipes/spun-profile.md), [soft lump](recipes/soft-lump.md), [panel box](recipes/panel-box.md), [tube frame](recipes/tube-frame.md), [folded sheet](recipes/folded-sheet.md) and [boards](recipes/boards.md), the last two *(proposed, until a second object uses each)*. A spec names its recipe in the shared lists' [words](shared-lists.md#recipes).
- A recipe holds the defaults every spec would otherwise guess, like how far a curve bulges between two rings, and a spec overrides them only when it must.
- Designs that differ only between makers, like can lids, are a choice inside the recipe, described on its page.
- A recipe may borrow another recipe's steps, for one detail, like a paint can's wire bail swept as a tube, or for whole named pieces, like an office chair's cushions borrowing the panel box's box and edge rounds. The recipe line keeps the recipe that lays the object out. A borrowed piece names the steps it borrows in its layout line, and its build facts go in the block. No new field for this until a third spec needs one.
- *(open)* How a prompt is assembled from a spec.
- *(open)* How a generator picks a version inside the ranges.
- *(open)* A padded slab recipe for upholstered pieces, to test with the couch.

### 6. Presentation
- *(proposed)* Explored alongside every other level, since seeing the data will shape it.
- **Built ahead:** the library browser in [browser/](../browser/index.html). It reads the catalog and the specs through `build.py` and never writes them. A spec that fails the check is left out.
- **Controls** *(proposed)*: the browser's controls come only from the spec, so each object's panel fits it with nothing set by hand. A size with a range is a slider from its anchor; a share follows its parent; a fixed size is a number; a pick is a choice; a switch is on or off; a variant is a preset of every size; a state is a button; the size class's budget sets the triangles. The spec says what can change and how far, never how the panel looks. Moving a control needs a generator, the recipe in code, which takes sizes as well as a variant; for now that is each probe's build code in the Field Guide. An approved object is a generator that passed review, and an exported model is one setting of it. Sliders also test the rule that ranges fit at every corner: every slider at either end should still give a believable object, and what breaks goes in the [feedback log](feedback.md).
- **Triangle slider.** The slider starts at the model as built, which is the spec's default, and runs across the size class's triangle range; a spec's triangle exception moves both ends. The bottom of a range is a guide, not a rule, so the slider may go below it, marked as under the range, but never past what can't go. An object with no triangle steps just shows its count. How a model steps down and up is in the [builder notes](builder-notes.md).
- **Click to edit** *(proposed)*: every piece of a model carries the name its spec uses (see the [builder notes](builder-notes.md)), so a click on the model finds that piece's controls: the sizes that name it (`wheel diameter` belongs to `wheel`), the pick or switch of the same name, and its layout line.
- **What an export holds** *(proposed)*. An exported model is one setting of the generator (above), so it carries that setting with it.
  - **Format:** glTF binary, a `.glb` file. One file holds the mesh, its named parts, its materials and its textures, and Blender and the common game engines open it. glTF uses meters, Y up and +Z front, the same as map part 3, so nothing is turned on the way out. Other formats wait until a game needs one.
  - **In the file:** the model at its setting, every piece named as in the builder notes, one material (plus glass or see-through panels' own), and the three textures as PNG inside it. The setting is stored in the file too, in glTF's space for extra data: the object, its spec's draft, the variant, state, damage and look, and every size, pick, switch, tint, outline edit and the triangle step. That lets the browser open an exported model back at its setting, or rebuild it after the spec changes. The spec itself stays in the library and isn't copied.
  - **Names:** the object, variant, state, damage and look, in lower case, words joined by hyphens and parts by underscores, leaving out what is the default: `beer-bottle_longneck-12-oz_sealed_snapped_weathered.glb`. When sliders have moved off the variant's own sizes, a short code made from the setting is added, like `_c7f2`, so two different models never share a name. Once objects get ids, the id goes first.
  - **A set:** exporting every variant, state and damage of an object writes one folder named after the object, with the files named as above.
- **A thumbnail for each model** *(proposed)*. A small picture saved when a model is built, so the gallery shows pictures without loading any 3D model.
  - **Picture:** square, 512 by 512 pixels, a WebP file with a see-through background, so the gallery's own tile color shows behind it in light and dark. 512 stays sharp on the gallery's tiles at their usual sizes, and on sharp screens. One is about 20 to 40 KB, so 10,000 of them stay under half a gigabyte.
  - **View:** the object's hero angle, its spec's own where it stores one, with the shared studio light. The camera fits the whole outline with a small margin, so a can and a fridge both fill their tile; the picture shows shape, not size.
  - **Which models:** every model built gets one, at the same moment and from the same setting. The gallery shows the object's default version: its first variant, first state, whole, with its default look.
  - **Where and named:** beside its model, with the same name as its export and `.webp` in place of `.glb`: `beer-bottle_longneck-12-oz_sealed.webp`.
  - **Kept fresh:** a thumbnail older than its model is made again. Until an object has a model, the gallery shows what it shows today.
  - **Until model files exist:** the probes build each model in the page, and no model files are saved yet. Until they are, thumbnails are rendered from the probe's build, kept in `library/browser/thumbs/` under the same names, and made again when the probe's build or the spec changes. They move beside the models once model files exist.
- **Texture fields, first version** *(proposed)*. The least a spec says for the texture panel to show an object's look. The full look spec comes later. Every model has the same three textures: color, a normal map for small bumps, and one map for how shiny and how metal each spot is. Their size comes from the size class. The panel shows:
  - **Regions:** the spots of the texture sheet, named like the parts on them (as in the builder notes), from the recipe page's texture layout step. A spec writes nothing for these.
  - **Tints:** each zone in the spec's `tints`, with its colors to pick from.
  - **Label slots:** each label the spec names (see [Labels](shared-lists.md#labels)), with its print area worked out in mm from its band and degrees, so an image can be fitted.
  - **Finish:** the finish pick, where the spec has one.
  - **Wear:** one slider from new to ruined. How it looks comes from each material's and finish's "ages by" in the shared lists, and where it sits follows the wear rule in the builder notes.
  Looks, the named sets of these settings like rusty or faded, are still to write in the shared lists.
- **Outline editing.** Some points of a shape can be dragged on the model itself: a spun profile's rings and a tube frame's bends and ends *(proposed)*, and a panel box's row and column lines. Which points a recipe has, and how far the curve between two points can be dragged, are on its recipe page.
  - A point can move only where a size in the spec moves it. Dragging changes that size, or its share, and stops at the ends of its range, so an edited outline is always one the spec allows; a point that moves both ways, like a ring's width and height, changes two sizes. A point no size moves stays put. *(proposed)*
  - An edit never adds or removes a point: a new ring or bend is a spec change. Edits are settings, saved with the model like slider values; they change the spec only through a revision the owner agrees. *(proposed)*
- *(open)* What the browser needs that specs don't hold yet: a list of looks.

## How we keep it clean

**One home per fact.** Each fact is written in one doc, and others link to it. A spec holds only what is true of that one object.

**After each spec, move its lessons up** to the most general place where they are still true:

| A lesson that is... | Goes to |
|---|---|
| Only about this object | The spec, or its reference file |
| True because of material or size | [shared-lists.md](shared-lists.md) |
| True of every spec | The template, or part 3 of this map |
| About one recipe | That recipe's page in [recipes/](recipes/spun-profile.md) |
| Only for the model builder | [builder-notes.md](builder-notes.md) |
| Only for the browser | Part 6 of this map |
| About a word | [words.md](../../docs/words.md) |
| A change of direction | [goals.md](goals.md), What changed |
| Agreed by the owner | A row in [decisions.md](decisions.md), as well as its home |

The docs' layers, template changes and sessions are in [specs/manager.md](specs/manager.md#keeping-the-docs-in-order).

## Zoom levels

1. **Purpose and map:** done enough to work from
2. **Catalog and collections:** the catalog is drafted; collections are not started
3. **Specs:** routine since 2026-12-04, written in batches with the [spec playbook](specs/README.md). The [library README](../README.md) names the specs so far. Paused 2026-12-04 at 12 specs: the owner looks at their models in the browser, and the feedback refines the specs, recipes and shared lists before more are written
4. **Recipes** (here now, from 2026-12-04): each shared recipe written out on its page, starting with the spun profile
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
