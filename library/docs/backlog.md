# Specs backlog

From the owner's review on 2026-12-05. The order is agreed. What each item says is open until written, and is proposed until the owner agrees it. Other lanes have their own lists: [browser](../browser/backlog.md), [probes](../../field-guide/probes/backlog.md).

The browser and the probes wait on several of these, so they come first. Each item names who waits on it.

## Notes on the models

- [x] **Log the owner's bottle and cap notes** in [feedback.md](feedback.md), and sort each one into build, spec, recipe or shared:
  - the damaged cap's design needs rework
  - the bottle's label glitches against its surface
  - the bottle's inner walls look over-modeled (already being worked on)
  - the bottle's damage needs refining
  - cap variants wanted: cork, cap, wrap, wax

## Phase 1: specs that unblock others

- [x] **Labels:** how a label is modeled and placed on bottles, boxes, cans and so on. That covers how far it sits off the surface, how it wraps, and where its edges fall. It probably belongs on the recipe pages or in the shared lists, since it holds for many objects. *Unblocks:* the bottle's label fix (probes). **Written 2026-12-05,** proposed, in the [shared lists](shared-lists.md#labels).
- [x] **Triangle sliders that keep the design:** rules for lowering or raising an object's triangle count without losing what makes it that object. That covers what goes first, what never goes, and the steps between. *Unblocks:* a triangle slider in the Shape panel (browser). **Written 2026-12-05,** proposed, in the [shared lists](shared-lists.md#triangle-steps).
- [x] **Named parts in models:** each piece of a model carries the name its spec uses (a part or a fixed detail), so a click on the model can find its sliders. *Unblocks:* click to edit (browser). **Written 2026-12-05,** proposed, in [map part 3](map.md#3-specs), Named parts.
- [x] **Outline editing:** what of a shape's profile can be edited directly, such as the points of a spun profile, and how an edit stays inside the spec's ranges. *Unblocks:* the shape outline tools (browser) and the bottle's curve edits (probes). **Written 2026-12-05,** proposed, in [map part 6](map.md#6-presentation), with the curve limits on the [spun profile](recipes/spun-profile.md) page.
- [x] **Cap variants:** cork, cap, wrap and wax in the bottle cap and bottle specs. *Unblocks:* building them (probes). **Written 2026-12-05,** proposed: the beer bottle (draft 0.7) has a closure pick (crown cap, foil wrap, wax dip) and a Belgian 750 ml variant with a cork, since a cork needs a wider finish.
- [x] **Texture fields, first version:** the least a spec says about a look's textures for the texture panel to show them. The full texture spec comes later. *Unblocks:* the texture panel (browser) and the bottle's texture choices (probes). **Written 2026-12-05,** proposed, in [map part 6](map.md#6-presentation). Tints as picks needs the owner's go-ahead (format 7).
- [x] **What an export holds:** the formats, what goes in the file (model, textures, spec), and how files are named. *Unblocks:* the export system (browser). **Written 2026-12-05,** proposed, in [map part 6](map.md#6-presentation).

## Phase 2: storage and speed

- [x] **A thumbnail for each model:** a small saved picture made when a model is built, so the gallery loads fast. Settle its size, format, angle and where it's kept. *Unblocks:* saved thumbnails (browser). **Written 2026-12-05,** proposed, in [map part 6](map.md#6-presentation).
- [x] **Review how files are stored and loaded without a database:** how the library's files are laid out, and what loads only when needed. This fits in [database.md](database.md). **Written 2026-12-06,** proposed, in [database.md](database.md#files-and-loading).
