# Research: tools for the data and the build

Research only, 2026-12-03. Nothing here is agreed, and nothing here changes a spec, a shared list or the map. It is kept apart on purpose: take ideas from it into the docs one at a time, when the owner agrees. Words follow [words.md](../../docs/words.md).

Web research, checked against what the library has today: the [drink can spec](../docs/specs/drink-can.md), the [template](../docs/specs/template.md), the [shared lists](../docs/shared-lists.md), [database.md](../docs/database.md) and the browser's `build.py`. Things that could not be checked on a primary page are marked *unverified*. Tools and licenses are moving fast this year, so recheck anything before relying on it.

## The short version

1. **Specs stay tool-neutral.** No tool found is safe to tie the library to. Two of them changed license in 2026, and the research models that wrote modeling code have already been retired. Specs should hold numbers, ranges and rules that any tool can read, never code for one tool.
2. **Move the facts in each spec into a structured block, and keep the prose.** YAML at the top of each spec file, checked by a script against the shared lists. This is the biggest step that is cheap now and expensive at 1K objects. *Adopted 2026-12-03: see the [map](../docs/map.md), part 3. The check is plain Python with Pydantic; the shared lists are still Markdown tables.*
3. **The hardest open problem is the texture layout.** "Every damage keeps the whole object's texture layout" is not something any tool does by itself. The recipe has to own the layout, and damage has to only move points.
4. **Blender is the likely builder; forma is worth watching, not adopting.** Blender is the only tool that covers every step (shape, UVs, baking, decimation, export). forma is fast and well suited to spun shapes, but it is one day old.
5. **Borrow outside words and lists for checking, not as the source.** The EU litter list, the EU waste codes, Wikidata for "also called", and the USD and glTF way of splitting shape from surface.

## forma

[github.com/wrong-nebula/forma](https://github.com/wrong-nebula/forma). A small headless modeling engine written for AI agents: a short pipe language (`box | bevel | shell`), a 4-view preview renderer, GLB export and an MCP server. Created 2026-12-02, GPL-3.0, version 0.4.4.

**What fits the library**

- `revolve` (a profile spun around an axis) is the library's first recipe. A drink can is a list of (radius, height) points.
- Parameters are plain variables, and `def` makes reusable pieces. That is close to "spec gives the numbers, recipe gives the steps".
- `decimate`, `unwrap`, `deform` (bend, twist, taper, lattice) and an `assert` checker on the roadmap. Lattice deform is one way to make damage that only moves points.
- The 4-view PNG render in a few milliseconds suits a "look at it and fix it" loop and a gallery for the browser.
- Placing parts relative to each other (`on(base)`, `align`) suits assemblies. Research below found this works better for AI than raw coordinates.

**What does not fit, or not yet**

- It is built for mechanical parts: watertight solids, booleans, threads, gears. Game props don't need to be watertight, and its benchmarks are flanges, nuts and mugs, not 150-triangle props.
- UVs are automatic (LSCM or triplanar). Nothing shows a way to place UV regions by hand, which the shared texture layout needs.
- Its own issue #94 says bevels write faces in a different order on each run, so the unwrap changes between runs. Fixed in a pull request, but it shows the risk.
- Z up in the engine. The library's rule is Y up; its GLB export converts, so this is only a note.
- **Hype check.** 4,000 stars in about a day, and the benchmark table is the author's own (Pass@3 on 6 tasks they chose). An independent audit the same day ([anchapin/plan-coder#204](https://github.com/anchapin/plan-coder/issues/204)) found the tasks did pass and the output was the same on every run, but the size and memory figures did not match the README, `export` can write files anywhere, and the npm WebAssembly file is not built from the source by CI. The license moved from MIT to GPL-3.0 after launch.
- GPL-3.0 does not reach models it outputs, but it would matter if forma's WebAssembly were bundled into a page the library ships.

**What a can recipe could look like in it** (written from its docs, not run; sizes are the drink can's anchors in mm)

```
units("mm")
r = 33
h = 122
neck = 18
top_r = 26
lid = 6
foot_r = r * 0.73
can = revolve([(0, 0), (foot_r, 0), (r, 6), (r, h - neck),
               (top_r, h - 1), (top_r, h), (top_r - 1.5, h),
               (top_r - 1.5, h - lid), (0, h - lid)], segs=12)
```

The spec already holds every number this needs. That is a good sign for the spec format, whichever tool is used.

**Suggestion:** don't install it yet. Its install runs code straight from npm, and the project is a day old. Look again in a few months, and if it is still active, try the drink can in it as a test of the recipe idea, inside a throwaway folder.

## 1. Turning specs into models

Ranked by fit for small low-poly props with damage and shared texture layouts.

| # | Tool | What it is | License | Fit |
|---|---|---|---|---|
| 1 | Blender, driven by script and an MCP server | The full 3D suite, run without a screen. An official Blender Lab MCP server (1.0, 2026, *unverified*) and the community [blender-mcp](https://github.com/ahujasid/blender-mcp) (about 37K stars) | GPL | Best. Spun profiles, modifiers, hand-placed UVs, baking, decimation, GLB. The community server runs any Python with no password; treat it with care |
| 2 | [Infinigen](https://github.com/princeton-vl/infinigen) | Princeton's procedural generators for indoor objects, with seeded random parameters | BSD-3 | The closest existing example of "spec plus recipe is a generator". Worth reading as a pattern. Built for photoreal, high-poly scenes, so not for direct use |
| 3 | [forma](https://github.com/wrong-nebula/forma) | See above | GPL-3.0 | Watch |
| 4 | [build123d](https://github.com/gumyr/build123d), CadQuery, [manifold](https://github.com/elalish/manifold) | Code-based CAD | Apache-2.0 | Good for exact mechanical shapes and AI benchmarks use them a lot. No UVs, not made for games |
| 5 | TRELLIS.2, Hunyuan3D, Meshy, Tripo | Text or image to 3D | Mixed. Hunyuan's license excludes the EU, UK and South Korea | Only for the irregular level, and weak there: output is around a million faces, and none reliably reaches 100 to 300 triangles with a fixed texture layout. Useful as a shape reference that a recipe rebuilds |

**Tools for the checking script** the map already plans ("triangles within budget, size within 1 mm, texture layout matches"). All mature and free:

- [trimesh](https://github.com/mikedh/trimesh) (MIT, Python): sizes, loose pieces, watertight.
- [glTF-Transform](https://gltf-transform.dev) (MIT): `inspect` gives triangle counts and texture sizes.
- [glTF-Validator](https://github.com/KhronosGroup/glTF-Validator) (Apache-2.0): checks a GLB is valid.
- [meshoptimizer / gltfpack](https://github.com/zeux/meshoptimizer) (MIT): reduces triangles while keeping UV seams.

**Agent skills.** [EL4CTEO/blender-skills](https://github.com/EL4CTEO/blender-skills) has a game-prop recipe and checks for loose parts, flipped faces and bad UVs (*unverified*, not opened). Many other SKILL.md lists are aggregators. Read any skill and its scripts before installing it.

**What research on AI writing modeling code found** (2025 to 2026)

- Writing code, rendering it, looking and fixing works better than one try (LL3M, 3DCodeBench, a Hugging Face CAD benchmark).
- Parts placed by relation ("on top of, centred") are more reliable than coordinates (aDSL, 2026).
- A small procedural graph with named parameters makes later edits hundreds of times faster than starting again (Proc3D, 2026, no code released).
- Code that runs is common; a shape that matches the intent is rare. Floating parts are a common fault.

## 2. Keeping the data

Today: Markdown specs written by hand, and a small Python script that reads `objects.md` with patterns and writes `data.js`. That holds for the object list, but not for 1K specs with sizes, ranges, variants and overrides.

**Suggested path: facts in a YAML block at the top of each spec, a Python check, static output**

- **Specs.** One Markdown file per object stays. The facts move into a YAML block at the top: identity, also called, tags, sizes with anchor and range, variants, controls, damage and look names. Must-haves, reasons, references, exceptions and open questions stay as prose below. A person and an AI still read one page.
- **Shared lists.** Move from Markdown tables to `data/*.yaml`, each entry with an id, a name, other names and a parent. The Markdown page is then made from the data.
- **The check.** [Pydantic](https://docs.pydantic.dev) (MIT) in Python, which the repo already uses. It checks every value is in its shared list, that each range holds its anchor, that a variant's override still makes sense, and works out derived tags (size class, burnable) so nobody types them. It also writes a JSON Schema file, the format-neutral contract an AI can read, and that editors use to flag mistakes while typing.
- **Output.** One `build.py` writes the browser's data and an SQLite file ([sqlite-utils](https://sqlite-utils.datasette.io), Apache-2.0). [Datasette Lite](https://lite.datasette.io) opens that file in the browser for filters, facets and the "grid that shows gaps" with no server. Search on the browser page with [MiniSearch](https://github.com/lucaong/minisearch) or [Orama](https://github.com/oramasearch/orama); 1K objects is a few hundred KB.
- **CI later.** A GitHub Action runs the check and a link checker ([lychee](https://github.com/lycheeverse/lychee)) on every push.

**Alternative:** an [Astro](https://docs.astro.build/en/guides/content-collections/) site, where each spec is a page and the schema is written in TypeScript. Good if the browser becomes a public website; heavier to keep up.

**Looked at and not suggested:** LinkML (closest in idea, but verbose; an upgrade path if the schema outgrows Pydantic), Pkl (best at "variant overrides object", but a niche language), CUE (can't override a set value, which variants need), Contentlayer (abandoned), DuckDB in the browser (too much for 1K rows), Obsidian Bases (can't read nested values).

**The drink can's Shape and Variants as data** (a sketch, using the spec's own numbers)

```yaml
shape:
  complexity: single shape
  recipe: spun profile
  sizes:                       # mm; anchor is real, min and max are where the generator may go
    body_diameter: {anchor: 66, min: 50, max: 70}
    height:        {anchor: 122, min: 85, max: 160}
    neck_height:   {anchor: 18, min: 0, max: 20}
    lid_below_rim: {anchor: 6, min: 3, max: 7}
variants:                      # each one changes only what differs from the object; years rounded from the spec's "about" dates
  - {id: standard-12oz}
  - {id: sleek-12oz, sizes: {body_diameter: 57, height: 155}, era: {from: 2000}}
  - {id: pull-ring, material: steel, era: {from: 1965, to: 1979}, parts: [pull ring]}
  - {id: flat-top, material: steel, sizes: {neck_height: 0}, era: {from: 1935, to: 1963}}
damage: [dented, crushed from the side, crushed end-on, flattened, torn, shot]
```

**Rules this would need, written once:** how a variant overrides its object (lists replace, a blank removes), a version number on every spec so 1K files can be updated by script, and "facts live only in the block; the prose explains them", so a size is never written twice.

## 3. Outside standards and lists

| Source | What to take | License |
|---|---|---|
| [EU Joint List of Litter Categories](https://publications.jrc.ec.europa.eu/repository/handle/JRC121708) and the [OSPAR beach litter list](https://www.ospar.org/ospar-data/10-02e_beachlitter%20guideline_english%20only.pdf) | The agreed list of what litter is, sorted material, then use, then item. A check on the object list, and an optional code per object | Probably reusable with credit (*unverified*) |
| [EU List of Waste](https://eur-lex.europa.eu/eli/dec/2000/532/2023-12-06) and the [WEEE](https://eur-lex.europa.eu/eli/dir/2012/19/2024-04-08) categories | A short official value list for the waste stream tag: packaging, vehicles, electronics, and six kinds of e-waste | EU law, free to reuse |
| [Wikidata](https://www.wikidata.org/wiki/Q1121690) | "Also called" and names in other languages, one ID per object. Sizes and dates on general objects are almost always missing | CC0 |
| [OpenUSD asset guidelines](https://lf-aswf.atlassian.net/wiki/spaces/WGUSD/pages/11273723/Guidelines+for+Structuring+USD+Assets) | Two separate sets of choices: geometry and materials. The same split as variant and damage (shape) against look (surface) | Ideas only |
| [glTF material variants](https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_materials_variants) | One file can switch materials but not shapes. That is exactly "variant × damage = models, models × looks = visible versions": one file per model, looks inside it | Open |
| [Poly Haven API](https://polyhaven.com/our-api) | A field list for models later: sizes, polycount, LODs, texel density, authors, a separate condition field | Assets CC0; the API asks for credit |
| [NOAA shoreline survey](https://marinedebris.noaa.gov/protocol/noaa-marine-debris-monitoring-and-assessment-project-shoreline-survey-guide) | Its rule: record an item by its main surface material. Settles mixed-material arguments | US government, probably public domain |
| LVIS categories, TACO | About 1,200 and 60 everyday object names with synonyms and a one-line definition. A coverage check | Probably CC BY 4.0 (*unverified*) |
| [BLM Historic Artifact ID Guide](https://www.ntc.blm.gov/krc/uploads/904/HistoricArtifactIDGuide.pdf), [SHA bottle site](https://sha.org/bottle) | How to date cans and bottles. No structured era database exists. Sources disagree on can tab dates, so eras need a range and a source | BLM probably public domain; SHA reference only |

**Reference only, never copy data into this repo:** Amazon Berkeley Objects (real sizes, but non-commercial), ShapeNet and PartNet (gated, non-commercial), Open Food Facts (share-alike), Fab and Megascans, Sketchfab and Objaverse (license per model). Borrowing words and structure is fine; copying measurements or lists in bulk is where licenses matter.

## What this suggests for specs

Proposals for the owner to accept, change or drop. Most fit what the docs already lean toward.

1. **Keep specs tool-neutral.** mm, the axis and pivot rule written once (already in the map), no tool code in a spec.
2. **Write shape as recipe inputs.** A spun object gets its profile points; an assembly gets parts placed by relation ("lid on top of body, centred"); every number a generator may change gets a range. The drink can already does most of this.
3. **The recipe owns the texture layout; damage only moves points.** For a can: side strip, top disc, bottom disc, at fixed places in the 512 texture. Any damage keeps them. This is the one rule no tool handles for us.
4. **Make each spec checkable.** Size with its tolerance, triangle range, one material and texture, UVs inside the texture, no loose pieces, pivot. Each maps to trimesh or glTF-Transform. The map's planned check script becomes a short list of these.
5. **Name the views a reviewer compares.** Front, side, top per variant. Every working AI pipeline found relies on rendering and looking.
6. **Describe irregular objects as a simple shape that is deformed** (size, outline, how crumpled or sagging), not as a job for text-to-3D.
7. **Eras as a range with a source.**

## Risks

- **Two places for one fact.** If sizes sit in both the YAML and a prose table, they will drift.
- **Changing the format at 1K specs** needs scripts; a version number from the start keeps that cheap.
- **Supply chain.** MCP servers that run any code, `npx -y` installs, unread skills. Try new tools in a throwaway folder, never on the repo.
- **Benchmarks are self-reported and mechanical.** None test 150-triangle props or crumpled shapes.
- **GPL tools** are fine for making models, but not for bundling into something the library ships.

## Next steps, if wanted

1. Convert only the drink can to a YAML block plus prose, with the check script, and see if it still reads as one page. Small, and it tests ideas 2 to 4 of "What this suggests".
2. Write the texture layout for the spun profile recipe (where each region sits), since every later tool depends on it.
3. Check the object list against the EU litter list once, to see what is missing.
4. Look at forma again in a few months.
