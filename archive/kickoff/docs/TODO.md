# To do

Ordered by what unblocks the most. Items 1–3 are small, well-defined Claude Code tasks.

## 1. Connect the UI to the repo files

The UI (`ui/dataset-browser.html`) currently runs on sample data embedded in the page and saves edits to browser localStorage only. Make the YAML files the single source of truth:

- [ ] Load `data/dataset.json` on start (built by `scripts/build_dataset.py`). Fall back to the embedded sample only when the fetch fails.
- [ ] Add a tiny local dev server (e.g. `scripts/serve.py`) that serves the repo and accepts a `PUT /families/<group>/<category>/<family>.yaml` from the UI. Edits in the UI then write real files that git can track.
- [ ] Drop localStorage as storage. At most, keep it for UI conveniences like the last opened family.
- [ ] Rebuild `data/dataset.json` after each save, or have the UI build it in memory from the YAML files.

## 2. Validation in CI

- [ ] Add a GitHub Action that runs `python3 scripts/build_dataset.py --check` on every push.
- [ ] Optional: validate the YAML against `schema/family.schema.json` with a real JSON Schema validator.

## 3. Settle the open taxonomy questions

- [ ] Sheds and small structures: does it reach 5 families, or fold into Yard?
- [ ] Home has 11 categories: split it (e.g. a Kitchen and pantry group) or keep it?
- [ ] Bump `data/taxonomy.json` to version 0.2 once decided.

## 4. Draft families for every category

- [ ] Have Claude propose family names for all 83 categories. Aim for 5+ per category; fewer means the category should fold.
- [ ] Fully spec 5–10 families by hand from the test assets (egg carton, chip bag, aerosol can), then have Claude draft the rest from those examples for correction.

## 5. Lock the global style guide

- [ ] Tune the triangle budgets in `docs/style-guide.md` against the test assets.
- [ ] Decide texel density, atlas size, palette, export format and naming.

## 6. Generation pipeline (after specs exist)

- [ ] Generator skill: reads a family YAML and writes one parametric generator per family.
- [ ] Automated checks: triangle count, scale vs. `dimensions`, pivot at the base, normals, texture assigned.
- [ ] Review tool: 4-view sheet (three-quarter, from above, clay, clay from behind) in grids of about 50, with approve / reject / regenerate-with-note. Reject notes append to `known_failures`.
- [ ] Label generator: SVG labels with fictional brands.

## 7. Later

- [ ] Weathering shader (vertex-color mask plus shared materials, per-instance age).
- [ ] Public presentation of the library. Object-first options from the session notes: clay contact sheet, specimen cards, true-scale lineup.
- [ ] Sibling libraries: Large and landmark, Natural environment.
