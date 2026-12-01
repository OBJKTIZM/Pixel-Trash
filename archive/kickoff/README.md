# Kickoff exploration (archived)

The first quick exploration of the library, kept as source material. Nothing here is locked, and it uses older words and numbers. Current work is in [library/](../../library/README.md).

A structured dataset of low-poly trash and loose objects for game environments: junkyards, trailer parks, post-apocalyptic towns, house interiors and yards.

The library is built from **families** (CRT console TV, paper cup, aerosol can…), each described by one YAML spec. Each family has a handful of **base models**, and those multiply through labels, colors and damage states into a very large item count. Planning estimates are about 6,000 base models and about 950,000 items. The full reasoning is in [docs/session-notes.md](docs/session-notes.md).

## Status (v0.1)

- Taxonomy: **14 groups, 83 categories** ([docs/library-taxonomy-v0.1.md](docs/library-taxonomy-v0.1.md))
- **14 sample families**, 2 fully specced (CRT console, paper cup), 5 base models
- Browser UI prototype with sample data embedded

## Layout

```
data/taxonomy.json          groups and categories (source of truth)
data/taxonomy.csv           same, flat
families/<group>/<category>/<family>.yaml   one spec per family
schema/family.schema.json   allowed fields; 9 core fields = fully specced
scripts/build_dataset.py    validate specs, build data/dataset.json
ui/dataset-browser.html     browse and edit specs (open in a browser)
docs/                       session notes, taxonomy, style guide, to-do
CLAUDE.md                   working rules for Claude Code
```

## Quick start

```
pip install pyyaml
python3 scripts/build_dataset.py      # validates and writes data/dataset.json
open ui/dataset-browser.html          # or serve the repo: python3 -m http.server
```

## A family spec

```yaml
family: paper_cup
name: Paper cup
group: Packaging
category: Drink containers
size_class: handheld
material: paper
tri_budget: 120
anatomy: tapered body, rolled rim lip, optional sleeve band
geometry: tapered body (8 sides), rolled rim lip, optional sleeve band
texture_only: seam line, label
drop: lid (its own family)
must_haves: taper reads at a glance, rim lip visible
models:
  - name: 12oz
    dimensions: H 11 · top Ø 9 · bottom Ø 6 cm
    status: spec
```

Next steps are in [docs/TODO.md](docs/TODO.md).
