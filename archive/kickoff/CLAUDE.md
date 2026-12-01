# Kickoff exploration — notes for Claude Code

**Archived.** Reference only. Don't build on it or apply its rules to the library; current work is in `../../library/`. The notes below describe it as it was.

A dataset of low-poly trash and loose objects for game environments (junkyard, trailer park, post-apocalyptic, house interior, yard). We are building the **dataset of specs** first; 3D assets and renders come later.

## Source of truth

- `data/taxonomy.json`: 14 groups → 83 categories. Change it only when a taxonomy decision is made, and bump `version`.
- `families/<group_id>/<category_id>/<family_id>.yaml`: one file per family. `family` must equal the file name. The generator will read these files directly.
- `schema/family.schema.json`: allowed fields. `x-core-fields` lists the 9 fields that make a family "fully specced".
- `data/dataset.json` is **generated**. Never edit it by hand; run `python3 scripts/build_dataset.py`.

## Rules

- **Category = what an object is.** Era, style, condition, setting and material are fields or tags, never new categories.
- **Size ceiling:** if one or two people can't move it, it belongs in the separate Large and landmark library, not here.
- **Fold rule:** a category that can't reach 5 families folds into a neighbor.
- **Packaging vs. containers:** thrown away once empty = packaging; reused = container.
- **Brands are always fictional.**
- Real dimensions in cm. Triangle budgets follow the size classes in `docs/style-guide.md`.

## Before committing

Run `python3 scripts/build_dataset.py --check`. It must pass.

## Where things are

- `docs/session-notes.md`: the full design discussion (weathering layer, archetype model, estimates, pipeline, spec templates).
- `docs/library-taxonomy-v0.1.md`: the taxonomy as a readable table.
- `docs/style-guide.md`: global style guide included in every generation prompt.
- `docs/TODO.md`: prioritized next steps. Start there.
- `ui/dataset-browser.html`: browser UI for the dataset (black and white, one page per family). Not yet wired to the files; see TODO item 1.
