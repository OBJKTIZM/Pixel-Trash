# Writing a spec

Proposed, 2026-12-04. How to write one object's spec, from picking it to committing it. Any session should be able to follow this page alone. The drink can, beer bottle and cardboard box were written this way.

The rules themselves live elsewhere, and this page links to them: the [template](template.md) for the format, the [shared lists](../shared-lists.md) for values, the [map](../map.md) for rules every object follows and what is decided. If this page and one of those disagree, that doc wins and this page needs fixing.

To start in Claude Code, type `/write-spec <object>`. With no object named, take the one in the Next step of [goals.md](../goals.md).

## Before you start

Read, in this order:

1. [goals.md](../goals.md): the purpose, and the Next step.
2. [map.md](../map.md): Decisions so far, part 3 (specs), part 5 (recipes), and How we keep it clean.
3. [words.md](../../../docs/words.md): use one word for one thing.
4. [catalog.md](../catalog.md): what's in the library and the sorting rules, which can decide whether something is one object.
5. The [template](template.md), including its rules, and the [shared lists](../shared-lists.md).
6. The existing spec closest to the new object, and its reference file. For a complexity with no spec yet, read the one closest in material or recipe.

Then run `git status`. "The docs" are `library/docs/` and `docs/words.md`. Uncommitted changes there are fine if they are finished work, like this playbook before its first commit. If another session is still working on a file you need to edit, ask the owner first: one session edits the docs at a time.

## The steps

1. **Place the object.** It must be in [objects.md](../objects.md); its group and category come from there. Use the gray test in [words.md](../../../docs/words.md): if it would only be a variant, range, tint or label of an existing spec, say so and stop. Name its complexity from the shared lists. Name its recipe, reusing one from map part 5 if it fits. Needing a new recipe is a lesson, not a failure. For ideas, [card-sort.md](../card-sort.md) lists the Field Guide cards that inform specs.

2. **Find real sizes.** Anchors are real sizes from products or standards, rounded to 1 mm. Ranges are where the generator may go. A few good sources are enough: stop once the main sizes have anchors. A size nobody publishes can be an estimate, marked unchecked in the spec's Open list and in the reference file. Record where each size is measured (outside, inside, at the widest point). If the outline itself has no published size, as with a soft bag, anchor what is published and give the outline as ratios of it, as the template's rules say.

3. **Write the spec.** Copy the block from the [template](template.md) into `<object>.md`. Facts go in the block once; the prose explains them and never repeats a number. Write only what is true of this object: what follows from its material or size class comes from the shared lists. Variants write only what differs from the object. Status is `draft 0.1, <date>`. Put every guess and undecided point in Open.

4. **Write the reference file**, `<object>-reference.md`: why this object, a sizes table (value, where measured, status, source), the sources, and **What writing this taught us**.

5. **Run the check:** `python3 library/tools/check.py`, until it reports 0 problems. If it rejects something the object really needs, like a missing material or damage shape, don't work around it: that is a lesson for step 6. If the check itself has a bug, fix it in `tools/check.py`, keep the fix small, and name it in the report.

6. **Move the lessons up.** Each lesson goes to the most general place where it is still true. The table of where each kind goes is in the map, under How we keep it clean. Mark each addition **proposed**, with the date and the spec it came from. Only the owner agrees things. When the owner does, record it where it lives and add a line to the map's Decisions so far. A change of direction is only suggested to the owner for [goals.md](../goals.md).

7. **Rebuild the browser:** `python3 library/browser/build.py`. It should print no warnings and count every spec.

8. **Update the lists:** the spec rows in [library/README.md](../../README.md), and the examples named in map part 3. If the goals' Next step is now done, suggest a one-line edit to the owner; don't make it.

9. **Report, then commit when asked.** Tell the owner what was written, what is unchecked, which lessons moved up and what is open. Commit only when the owner asks, and stage only the files this session changed.

## Done when

- [ ] The check reports 0 problems.
- [ ] The spec fits one screen of facts and a short page of prose.
- [ ] Every size has a source or is marked unchecked, and says where it is measured.
- [ ] The reference file has What writing this taught us.
- [ ] Each lesson is moved up and marked proposed.
- [ ] The browser build is clean and shows the spec.
- [ ] README and map part 3 name the spec.

## Keep in mind

- Specs and data only: no 3D models are built in this project.
- The repo may become public. Write "the owner", never a personal name, email or computer path. Use only free-to-use images and sources; from a proprietary drawing, record only rounded facts.
- Write plainly, in short sentences, with the words in [words.md](../../../docs/words.md).
- The owner is new to 3D. Explain choices and give a recommendation, rather than a list of options.
- Real sizes anchor the spec, but don't chase precision past 1 mm.

## What comes next

The Next step in [goals.md](../goals.md) names the next objects. As of 2026-12-04: a filled trash bag (irregular), a fridge (body with details) and a shopping cart (assembly), so the template is tried on every complexity.
