# Manager mode

Agreed unless marked *proposed* or *open*. Moved from the [spec playbook](README.md) on 2026-12-07. Spec writers outside manager mode don't need this page.

Lets several spec sessions run at once without editing the same files. A manager session picks the objects, starts one spec session for each, and is the only session that edits the shared docs. A spec session is in manager mode when the session that started it says so.

**A spec session in manager mode writes two files:** `<object>.md` and `<object>-reference.md`. It doesn't edit the shared docs (shared lists, template, map, decisions, words, catalog, objects, recipe pages, builder notes, the library README, the playbook, this page or `tools/check.py`), doesn't run the browser build and doesn't commit. When the manager sends fixes, it changes only its own two files. It may read another session's new spec, but shouldn't build on it as settled.

| Step | In manager mode |
|---|---|
| 1 to 4 | As written. If the object isn't in objects.md, say so in the report instead of adding it. |
| 5. Run the check | Run it until the only problems left are ones a shared doc would have to fix, like a material missing from the shared lists. Keep the value the object really needs, and name each such problem in the report. A bug in the check goes in the report, not in `check.py`. Problems in another session's spec aren't yours: name them in one line. |
| 6. Move the lessons up | Write each lesson in the reference file, under What writing this taught us, and in the report with the place it should go. A proposal for a shared doc, like a budget for a size class that has none, goes there too. The manager moves it. |
| 7 and 8 | The manager does them. |
| 9. Report | Use the report below. Don't commit. |

**The report**, in this order:

1. Files written.
2. Check: 0 problems, or each problem left and which shared doc would fix it.
3. Sizes marked unchecked, and other guesses.
4. Lessons, one line each, with where each should go (the table under How we keep it clean in the [map](../map.md)).
5. Playbook gaps: any step that was unclear, missing or wrong.
6. Open questions for the owner.

**Then the manager** runs the check and the browser build, reads the spec against Done when, and sends fixes back to the spec session. It moves each lesson up as step 6 says, settles lessons from different specs that clash, fixes playbook gaps, and does steps 7 and 8. In manager mode, the Done when boxes for lessons, the browser and the README are the manager's.

## Keeping the docs in order

Moved from the map's How we keep it clean on 2026-12-07.

**Layers.** Each layer feeds the one below, and nothing below changes anything above.

| Layer | Docs | Its job |
|---|---|---|
| 1. Direction | [goals.md](../goals.md), the [map](../map.md), [decisions.md](../decisions.md) | Why, and what is decided |
| 2. Rules | [words.md](../../../docs/words.md), [catalog.md](../catalog.md), [shared-lists.md](../shared-lists.md), the [template](template.md), the [recipe pages](../recipes/spun-profile.md), [builder-notes.md](../builder-notes.md) | What every spec draws on, and how a model is built from it |
| 3. Content | [objects.md](../objects.md), `specs/*.md` and their reference files | The objects themselves |
| 4. Views and tools | `tools/check.py`, `browser/build.py`, the browser | Made from layers 2 and 3, never a source |

Research, [card-sort.md](../card-sort.md), the archive and the Field Guide's probe reports (`field-guide/probes/`) sit to the side. Nothing in them counts until it moves into a layer. A probe builds throwaway models from a spec and reports what the spec doesn't say; the spec manager moves its lessons, like a spec session's.

**Tools read the shared lists.** `tools/check.py` reads the headings Materials, Complexity, Damage shapes, Size classes and Recipes, one table each, by their column headers and first-column words. `browser/build.py` reads the Materials and Size classes tables and copies the Size classes bullets into every spec's export. The probes' `read-spec.mjs` reads the size class table, the default hero angle, the damaged allowance (twice the top) and the glass allowance (1.75). Keep these where they are, or tell the session that owns the tool before moving them.

**Changing the template.** Raise `format` in the template and in `tools/check.py` when the fields change. The check then flags every spec still on the old format. No new field until a third spec needs one.

**Sessions.** One session edits the shared docs at a time. A browser session reads specs and docs and doesn't write them. In manager mode, several spec sessions run at once; each writes only its own spec and reference file, and the manager is the one session editing the shared docs. Commits follow the lanes in the root [CLAUDE.md](../../../CLAUDE.md), and the manager commits the batch only when the owner asks.
