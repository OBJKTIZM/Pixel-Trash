# Writing a spec

Agreed unless marked *proposed* or *open*. How to write one object's spec, from picking it to committing it. Any session should be able to follow this page alone.

The rules themselves live elsewhere, and this page links to them: the [template](template.md) for the format, the [shared lists](../shared-lists.md) for values, the [recipe pages](../recipes/spun-profile.md) for what each recipe needs, and the [map](../map.md) for rules every object follows. If this page and one of those disagree, that doc wins and this page needs fixing.

To start in Claude Code, type `/write-spec <object>`. With no object named, take the one in the Next step of [goals.md](../goals.md).

If the session that started you says to use manager mode, follow [manager.md](manager.md) as well. It changes steps 5 to 9.

## Before you start

Read, in this order:

1. [goals.md](../goals.md): the purpose, and the Next step.
2. [map.md](../map.md), part 3 only: the rules for every object.
3. [words.md](../../../docs/words.md): use one word for one thing.
4. [catalog.md](../catalog.md), the [sorting rules](../catalog.md#sorting-rules) only: they can decide whether something is one object.
5. The [template](template.md), including its rules.
6. The [shared lists](../shared-lists.md).
7. The object's recipe page in [recipes/](../recipes/spun-profile.md).
8. The existing spec closest to the new object, and its reference file. For a complexity with no spec yet, read the one closest in material or recipe.

[manager.md](manager.md) is for the manager and [builder-notes.md](../builder-notes.md) for the model builder, not for spec writers. What the owner has agreed, and when, is in [decisions.md](../decisions.md); you don't need to read it.

Then run `git status`. "The docs" are `library/docs/` and `docs/words.md`. Uncommitted changes there are fine if they are finished work. If another session is still working on a file you need to edit, ask the owner first: one session edits the docs at a time. In manager mode, other spec sessions may be writing their own specs at the same time: leave their files alone.

## The steps

1. **Place the object.** It must be in [objects.md](../objects.md); its group and category come from there. Use the gray test in [words.md](../../../docs/words.md): if it would only be a variant, range, tint or label of an existing spec, say so and stop. Name its complexity from the shared lists. Name its recipe, reusing one of the recipe pages in map part 5 if it fits. Needing a new recipe is a lesson, not a failure: draft its page in the reference file, in the five parts the recipe pages use, and the manager moves it. For ideas, [card-sort.md](../card-sort.md) lists the Field Guide cards that inform specs.

2. **Find real sizes.** Anchors and ranges follow the template's Sizes rule. A few good sources are enough: stop once the main sizes have anchors, and don't chase precision past 1 mm. A size nobody publishes can be an estimate, marked unchecked in the spec's Open list and in the reference file. Record where each size is measured (outside, inside, at the widest point). A size read only from a search summary, or whose measuring point is unclear, is unchecked. If a good source can't be opened, like a PDF, a page too large to fetch, or a site that refuses or times out, name it in the reference file as the best next source and move on. Don't open a refusing site another way, like in a browser. A maker's own size name with a vague measuring point counts as proposed, with how you read it written in the reference file. Source the default variant fully; one source each is enough for the others. If the outline itself has no published size, as with a soft bag, follow the template's rule for sizes that aren't the outline.

3. **Write the spec.** Copy the block from the [template](template.md) into `<object>.md` and follow its rules. What its recipe page already says isn't repeated, including what a state carries, like where a box's tape goes *(proposed)*. Place words come from [places.md](../places.md). Status is `draft 0.1, <date>`. Put every guess and undecided point in Open.

4. **Write the reference file**, `<object>-reference.md`: why this object, a sizes table (value, where measured, status, source), the sources, and **What writing this taught us**.

5. **Run the check:** `python3 library/tools/check.py`, until it reports 0 problems. If it rejects something the object really needs, like a missing material or damage shape, don't work around it: that is a lesson for step 6. If the check itself has a bug, fix it in `tools/check.py`, keep the fix small, and name it in the report.

6. **Move the lessons up.** Each lesson goes to the most general place where it is still true. The table of where each kind goes is in the map, under How we keep it clean. Mark each addition *(proposed)*. Only the owner agrees things. When the owner does, take the mark off where it lives and add a row to [decisions.md](../decisions.md). A change of direction is only suggested to the owner for [goals.md](../goals.md).

7. **Rebuild the browser:** `python3 library/browser/build.py`. It should print no warnings and count every spec.

8. **Update the list:** the spec rows in [library/README.md](../../README.md). If the goals' Next step is now done, suggest a one-line edit to the owner; don't make it.

9. **Report, then commit when asked.** Tell the owner what was written, what is unchecked, which lessons moved up and what is open. Commit only when the owner asks, as the root [CLAUDE.md](../../../CLAUDE.md) says.

## Revising a spec

A spec is revised when a probe report or a new rule shows what it is missing. Follow the steps above, with these changes:

- Start from the probe report in `field-guide/probes/<object>/report.md` (read it, never edit it) and the fixes the owner approved.
- Raise the draft number in the status by 0.1, with the new date.
- A probe's guess the spec takes on becomes an estimate, marked unchecked.
- A probe failure that a shared doc now settles leaves the spec's Open list; don't repeat the rule in the spec.
- Before merging an old variant into a new one, check whether its standard sizes changed by era.
- In the reference file, add a dated section for the revision, and keep the lesson numbers running.

## Done when

- [ ] The check reports 0 problems.
- [ ] Once probed, the probe's range test passes (the template's Sizes rule).
- [ ] Each must-have shows as the template's prose rules say.
- [ ] The facts block keeps to the template's length, with no line written twice, and the prose is a short page.
- [ ] Every size has a source or is marked unchecked, and says where it is measured.
- [ ] The reference file has What writing this taught us.
- [ ] Each lesson is moved up and marked proposed.
- [ ] The browser build is clean and shows the spec.
- [ ] The library README names the spec.

## Keep in mind

- Specs and data only: no 3D models are built in this project.
- The repo may become public. Write "the owner", never a personal name, email or computer path. Use only free-to-use images and sources; from a proprietary drawing, record only rounded facts.
- Write plainly, in short sentences, with the words in [words.md](../../../docs/words.md).
- The owner is new to 3D. Explain choices and give a recommendation, rather than a list of options.
