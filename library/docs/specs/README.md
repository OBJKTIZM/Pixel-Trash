# Writing a spec

Proposed, 2026-12-04. How to write one object's spec, from picking it to committing it. Any session should be able to follow this page alone. The drink can, beer bottle, cardboard box and filled trash bag were written this way.

The rules themselves live elsewhere, and this page links to them: the [template](template.md) for the format, the [shared lists](../shared-lists.md) for values, the [map](../map.md) for rules every object follows and what is decided. If this page and one of those disagree, that doc wins and this page needs fixing.

To start in Claude Code, type `/write-spec <object>`. With no object named, take the one in the Next step of [goals.md](../goals.md).

If the session that started you says to use manager mode, follow [Manager mode](#manager-mode) below as well. It changes steps 5 to 9.

## Before you start

Read, in this order:

1. [goals.md](../goals.md): the purpose, and the Next step.
2. [map.md](../map.md): Decisions so far, part 3 (specs), part 5 (recipes), and How we keep it clean.
3. [words.md](../../../docs/words.md): use one word for one thing.
4. [catalog.md](../catalog.md): what's in the library and the sorting rules, which can decide whether something is one object.
5. The [template](template.md), including its rules, and the [shared lists](../shared-lists.md).
6. The existing spec closest to the new object, and its reference file. For a complexity with no spec yet, read the one closest in material or recipe.

Then run `git status`. "The docs" are `library/docs/` and `docs/words.md`. Uncommitted changes there are fine if they are finished work, like this playbook before its first commit. If another session is still working on a file you need to edit, ask the owner first: one session edits the docs at a time. In manager mode, other spec sessions may be writing their own specs at the same time: leave their files alone.

## The steps

1. **Place the object.** It must be in [objects.md](../objects.md); its group and category come from there. Use the gray test in [words.md](../../../docs/words.md): if it would only be a variant, range, tint or label of an existing spec, say so and stop. Name its complexity from the shared lists. Name its recipe, reusing one from map part 5 if it fits. Needing a new recipe is a lesson, not a failure. For ideas, [card-sort.md](../card-sort.md) lists the Field Guide cards that inform specs.

2. **Find real sizes.** Anchors are real sizes from products or standards, rounded to 1 mm. Ranges are where the generator may go. A few good sources are enough: stop once the main sizes have anchors. A size nobody publishes can be an estimate, marked unchecked in the spec's Open list and in the reference file. Record where each size is measured (outside, inside, at the widest point). A size read only from a search summary, or whose measuring point is unclear, is unchecked (agreed 2026-12-04). If a good source can't be opened, like a PDF, a page too large to fetch, or a site that refuses or times out, name it in the reference file as the best next source and move on. Don't open a refusing site another way, like in a browser. A maker's own size name with a vague measuring point counts as proposed, with how you read it written in the reference file. Source the default variant fully; one source each is enough for the others. If the outline itself has no published size, as with a soft bag, anchor what is published and give the outline as ratios of it, as the template's rules say.

3. **Write the spec.** Copy the block from the [template](template.md) into `<object>.md`. Facts go in the block once; the prose explains them and never repeats a number. Write only what is true of this object: what follows from its material or size class comes from the shared lists, and what its recipe page already says isn't repeated (agreed 2026-12-04, from the spun profile recipe). Variants write only what differs from the object. Status is `draft 0.1, <date>`. Put every guess and undecided point in Open.

4. **Write the reference file**, `<object>-reference.md`: why this object, a sizes table (value, where measured, status, source), the sources, and **What writing this taught us**.

5. **Run the check:** `python3 library/tools/check.py`, until it reports 0 problems. If it rejects something the object really needs, like a missing material or damage shape, don't work around it: that is a lesson for step 6. If the check itself has a bug, fix it in `tools/check.py`, keep the fix small, and name it in the report.

6. **Move the lessons up.** Each lesson goes to the most general place where it is still true. The table of where each kind goes is in the map, under How we keep it clean. Mark each addition **proposed**, with the date and the spec it came from. Only the owner agrees things. When the owner does, record it where it lives and add a line to the map's Decisions so far. A change of direction is only suggested to the owner for [goals.md](../goals.md).

7. **Rebuild the browser:** `python3 library/browser/build.py`. It should print no warnings and count every spec.

8. **Update the lists:** the spec rows in [library/README.md](../../README.md), and the examples named in map part 3. If the goals' Next step is now done, suggest a one-line edit to the owner; don't make it.

9. **Report, then commit when asked.** Tell the owner what was written, what is unchecked, which lessons moved up and what is open. Commit only when the owner asks, in one command that names only this session's files, as the root [CLAUDE.md](../../../CLAUDE.md) says: `git add <files> && git commit -m "..." -- <files>`. Never stage on its own first, since other sessions share the staging area.

## Revising a spec

Proposed, 2026-12-04, from the drink can, beer bottle and cardboard box. A spec is revised when a probe report or a new rule shows what it is missing. Follow the steps above, with these changes:

- Start from the probe report in `field-guide/probes/<object>/report.md` (read it, never edit it) and the fixes the owner approved.
- Raise the draft number in the status by 0.1, with the new date.
- A probe's guess the spec takes on becomes an estimate, marked unchecked.
- A probe failure that a shared doc now settles leaves the spec's Open list; don't repeat the rule in the spec.
- Before merging an old variant into a new one, check whether its standard sizes changed by era.
- In the reference file, add a dated section for the revision, and keep the lesson numbers running.
- Don't restate what the recipe page says a state carries, like where a box's tape goes; say only what is the spec's own, so the two can't drift (proposed 2026-12-06, from the second revision of the six older specs, from the cardboard box).

## Done when

- [ ] The check reports 0 problems.
- [ ] Once probed, the probe's range test passes: every size at either end of its range still fits (agreed 2026-12-05).
- [ ] Each must-have shows from the hero angle at the judging distance, or the spec stores a hero angle that shows it (agreed 2026-12-05). Check it at the ends of the ranges too: the beer bottle's lip nearly vanished at one end while every size fit. *Proposed 2026-12-05.*
- [ ] The facts block is about 80 lines at most (about 100 for many variants or doors), with no line written twice, and the prose is a short page.
- [ ] Every size has a source or is marked unchecked, and says where it is measured.
- [ ] The reference file has What writing this taught us.
- [ ] Each lesson is moved up and marked proposed.
- [ ] The browser build is clean and shows the spec.
- [ ] README and map part 3 name the spec.

## Manager mode

Agreed 2026-12-04. Lets several spec sessions run at once without editing the same files. A manager session picks the objects, starts one spec session for each, and is the only session that edits the shared docs. A spec session is in manager mode when the session that started it says so.

**A spec session in manager mode writes two files:** `<object>.md` and `<object>-reference.md`. It doesn't edit the shared docs (shared lists, template, map, words, catalog, objects, the library README, this playbook or `tools/check.py`), doesn't run the browser build and doesn't commit. When the manager sends fixes, it changes only its own two files. It may read another session's new spec, but shouldn't build on it as settled.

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

## Keep in mind

- Specs and data only: no 3D models are built in this project.
- The repo may become public. Write "the owner", never a personal name, email or computer path. Use only free-to-use images and sources; from a proprietary drawing, record only rounded facts.
- Write plainly, in short sentences, with the words in [words.md](../../../docs/words.md).
- The owner is new to 3D. Explain choices and give a recommendation, rather than a list of options.
- Real sizes anchor the spec, but don't chase precision past 1 mm.

## What comes next

The Next step in [goals.md](../goals.md) names the next objects. As of 2026-12-04, every complexity has a spec: single shape (drink can, beer bottle, cardboard box), irregular (filled trash bag), body with details (refrigerator) and assembly (shopping cart). The next batch comes from the goals check. Proposed: the bottle cap, so a sealed bottle stops guessing its cap, and three objects from groups with no spec yet on existing recipes (a paint can, a lawn chair and a filing cabinet).
