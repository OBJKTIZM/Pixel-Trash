# Scout

An experiment, kept apart from the library and the Field Guide. Planned and started 2026-12-07. It grew out of [spec-weight](../spec-weight/README.md).

**The question:** do quick bare-prompt models give a spec session useful shape and design ideas (a silhouette, what must show, the damage and variants a builder reaches for) before the spec is written?

## Why

In spec-weight the owner rated the 16 bare-prompt models "an A in most cases", and liked some better than the library's own: the office chair, and the drink can's upper curves. Each took 2 to 5 minutes and about 70,000 to 100,000 tokens. That suggests bare models are a cheap way to scout an object before its spec. The notes also flag what's hard (7 of 16 wanted a roughness map, 4 stretched their texture on the sides).

## What is run

- **The prompt is spec-weight's, word for word** ([prompt.md](prompt.md)), so a scout model is comparable to the 16. Only the builder's final answer changes: it adds a **scout sheet** (see [builder-brief.md](builder-brief.md)).
- **One fresh Sonnet session on high builds each object.** It gets only the brief. It never opens `library/`, `field-guide/`, `spec-weight/` or the pack.
- **First half: six objects** ([objects.md](objects.md)), picked for different kinds of shape. **Second half** (2026-12-07, the owner's go-ahead): six more objects, and second and third takes of the office chair and drink can, to see whether a good first take is luck.
- **Third batch** (2026-12-07, the owner's ask: smaller, bucket-sized objects, no more mattresses or bicycles): twelve more objects, picked for different kinds of shape (a spun cone, a soft bear, boxy cans and radios, thin fan wire, an organic gas mask). See [objects.md](objects.md).
- **Fourth batch, litter** (2026-12-07, the owner's ask): the sixteen unbuilt items of the library's Litter group, to see whether bare models are good enough to be the litter itself, with no spec. Same prompt and brief. See [objects.md](objects.md).
- **Fifth batch, food packaging** (2026-12-08, the owner's ask): eighteen objects of the library's Food category, each builder also given a line of real facts (a rough size), since most of the litter's fixes were wrong sizes. See [objects.md](objects.md).
- **Sixth batch, tableware** (2026-12-08, the owner's ask): the library's Tableware category less the cup lid, twelve objects. Tableware is a set found together, so every builder gets the whole group's sheet of sizes and how the pieces fit, and standard answers to what the food builders each settled alone. See [objects.md](objects.md) and [builder-brief.md](builder-brief.md).
- **Seventh batch, drinks** (2026-12-08, the owner's ask): the library's Drinks category less what has a model already (the drink can, beer bottle, milk carton, plastic drink bottle and the cup detail experiment's paper cup), nine objects, built as the tableware was, with two standard answers added. See [objects.md](objects.md).
- **Eighth and ninth batches, products** (2026-12-08, the owner's ask): the library's Products category less the aerosol can, twenty-two objects in two batches, household products then bathroom products, each with its own sheet. See [objects.md](objects.md).
- **Tenth batch, small appliances with shape notes** (2026-12-09, the owner's ask): the library's Small appliances less the toaster, fifteen objects, built as the products were, with a shape note for each object saying how its parts belong together as one form. It asks whether an object-specific steer fixes what experiments/prompt-variants found the bare prompt can't: character objects built as parts stuck together. See [objects.md](objects.md); each builder's exact brief is in `briefs/`. The owner's look: good enough for the site after four small changes (waffle iron, hand mixer, toaster, rust), made as second takes; all sixteen are picked.
- **Eleventh batch, cleaners with shape notes** (2026-12-09, the owner's ask): the library's Cleaners, all thirteen, built as the small appliances were, with what they taught added to the standard answers (rust, cord outside the size, never shrinking to fit an open part) and new answers for hoses and long handles. Accepted by the owner as built, all thirteen picked. The owner's order after it: Shipping, then Bags & wraps. See [objects.md](objects.md).
- **Twelfth batch, shipping with shape notes** (2026-12-09, the owner's ask): the library's Shipping without the cardboard box and wood pallet, which have specs, plus three the owner agreed to add (poly mailer, moulded pulp insert, tape gun), thirteen in all. New standard answers for thin board, bendy sheets and straps, and small repeated shapes painted rather than modelled. The tape gun got a second take (two plates over the hub). Accepted by the owner, all thirteen picked, the tape gun as its second take. Then the owner picked Containers: Crates, then Drums, before Bags & wraps.
- **Thirteenth batch, crates with shape notes** (2026-12-09, the owner's ask): the library's Crates, all twelve, the five-gallon bucket built again to fit the set and the storage bin as a three-drawer unit. New standard answers for see-through grids (cutout textures), the insides of open containers, and woven surfaces. The hamper and the parts bin got second takes. Accepted by the owner, all twelve picked, those two and the bucket as their second takes. Drums next. See [objects.md](objects.md).
- Fourteenth batch, drums with the wear bar (2026-12-09, the owner's ask): the library's Drums but the oil drum, thirteen. The owner found recent batches too clean, so the sheet sets spec-weight's rusty bare oil drum as the bar and adds answers for layered age and wear, each material's own ageing, and damage in the mesh; the rust answer no longer says to leave most of the surface clean. Each close-up was checked beside the drum, and eight first passes were repainted before the owner saw them. At the owner's look, the wood barrel's stave gaps were closed, and the bathtub water bladder and the water tank got second takes. Accepted by the owner, all thirteen picked, those two as their second takes. Bags & wraps next. See [objects.md](objects.md).
- Fifteenth batch, bathroom with the bare prompt alone (2026-12-10, the owner's ask): the library's Bathroom group, twelve and then the other sixteen, built the way spec-weight's bare level was, with none of the scout batches' additions (real facts, set sheet, standard answers, shape notes, wear bar, scout sheet). See [objects.md](objects.md).
- Sixteenth batch, scraps with the wear bar (2026-12-10, the owner's ask): the library's Scraps, all fifteen, to replace the imported pack's seven and fill the group. Built as Drums was, with answers for how food ages in place of paint and rust. The owner took the suggested answers on overlaps (fish bones, chicken bone), coffee grounds, fries, rotten fruit (a tomato) and age, and no additions. Five first passes were sent back before the owner's look. See [objects.md](objects.md).
- Seventeenth batch, bags & wraps as a test of cheap bags (2026-12-10, the owner's ask): twelve of the library's Bags & wraps (the plastic shopping bag has a spec), a snagged plastic shopping bag, and the produce bag built twice. Each object tests one or two of five ways to get the look without the triangles (crinkles in the normal map, flat-shaded crumples, smooth puff, cutouts, a wind mask and second shapes), with targets below the class ranges. `shoot.mjs` now also writes a wind strip and a mask picture for models that carry motion data.
- Eighteenth batch, trash cans (2026-12-10, the owner's pick): all twelve of the library's Trash cans, the metal trash can as take 2, with shape notes and the wear bar and lowered triangle targets (medium 300 to 800, large 500 to 1,500). Hinged lids are their own mesh named "lid" on the hinge line.
- Nineteenth batch, wheels (2026-12-11, the owner's go-ahead): all thirteen of the library's Wheels, with shape notes, the wear bar and what the three car tires taught (20 to 24 sides on a ring, lying flat, tread in the normal map, lettering tops toward the tread, wear that changes the shape). The car tire is built here so the set matches; the hubcap as take 2. Eight first passes were sent back. See [objects.md](objects.md).
- Twentieth batch, lab (2026-12-23, the owner's ask): all fourteen of the library's Lab, plus a graduated cylinder and a ring stand, with shape notes, the wear bar and new answers for clear glass and how it ages. The beaker was built first to test the glass answers. Four first passes were sent back, all clear glass. See [objects.md](objects.md).
- Every try is kept. Nobody fixes a model afterward.

## When to go further

Scout more (up to about 50) only if the owner finds something concrete for a spec in most of the models. If the bicycle or the couch fails, that is a result too: it shows where the method stops.

## Rules

- **Nothing here changes the library, the Field Guide or spec-weight.** Findings go to the owner; ideas move only with the owner's go-ahead.
- **The prompt stays word for word spec-weight's.** Date any change.
- **Real references stay the authority.** A scout model is a sketch to react to. A spec still anchors on real sizes and sources, so it doesn't drift toward the AI's average.
- **Models are made from code** (`<object>/model.js`, kept) and the GLB files and pictures are ignored by git.
- **Published 2026-12-07 on the owner's go-ahead.** The Pages workflow copies what the browser reads: `results/scout.json`, `picks.json`, and each folder's `model.js` and `notes.md`. The tools, GLB files, pictures and reference photos stay local.

## Tools

Copied from spec-weight's, bare level only, so the pictures match: the same three.js, seeded randomness, light, ground and views.

```
node experiments/scout/tools/shoot.mjs <object ...|all>
```

For each object it writes `models/<object>.glb` and four pictures (hero, back, top, near), and the measurements into `results/scout.json`. To turn one by hand, run `node experiments/scout/tools/serve.mjs` and open `http://localhost:4191/experiments/scout/tools/stage.html?object=couch`.

To judge a batch as a set (added 2026-12-08):

```
node experiments/scout/tools/lineup.mjs food "food can" "jam jar" ...
```

The first word names the lineup. It stands the objects side by side at true scale, in lines of seven, with a plain cylinder the size of a drink can (66 by 122 mm) first as a known size and a 10 cm grid on the ground. It writes `models/lineup-<name>-front.png` and `-top.png`, drawn flat (orthographic) with each object's name and measured size under it and a 10 cm bar, and `-hero.png`, a three-quarter view of them all. The front shows heights; the top shows flat things such as plates and cutlery. By hand: `lineup.html?objects=food can,jam jar&view=top`.

## In the browser

The library browser shows these as a fourth category, *Scout*, in its Experiments group (`library/browser/js/experiments.js`): the model is built in the page from each folder's `model.js`, and *About* shows the numbers and the builder's notes with its scout sheet. Locally it needs `node library/browser/serve.mjs`; online, the Pages workflow copies what it reads (since 2026-12-07). The owner's picks ([picks.json](picks.json)) also show in the library's own Litter category.

## Files

```
README.md        this page
prompt.md        the bare prompt (spec-weight's, unchanged)
builder-brief.md what each builder is given, and the scout sheet it adds
briefs/          each builder's exact brief, from the tenth batch on
objects.md       the objects, their size classes and budgets
tools/           the stage, the server, shoot.mjs, sources.json, and the lineup (lineup.mjs, .html, .js)
<object>/        a builder's model.js and notes.md (with its scout sheet)
results/         measurements (scout.json)
models/          GLB files and pictures, ignored by git
```
