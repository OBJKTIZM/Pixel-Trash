# Browser backlog

From the owner's review on 2026-12-05. The order is agreed; each item's design is still open until built and seen. Other lanes have their own lists: [specs](../docs/backlog.md), [probes](../../field-guide/probes/backlog.md).

Tick an item when it's built and the README says how it works.

## Reverses earlier decisions

The README's *Left out on purpose* list dropped a grid, export on the picture, and a view that turns by itself (2026-12-04). The owner now wants all three: a grid, export on the picture, and auto-rotate as a toggle (not a view of its own). All three landed on 2026-12-05.

## Phase 0: quick wins

Each is small and stands alone.

- [x] **Grid** under the model.
- [x] **Full wireframe** in the Surface toggle: edges only, with no gray fill. Today's *Wire* is gray with its triangles drawn.
- [x] **Auto-rotate** toggle in the picture's icon column.
- [x] **Dark mode** toggle, bottom left.
- [x] **Gallery picture size** toggle.

## Phase 1: foundations

Do these in this order. The panel system and the controls are built once and used everywhere after.

- [x] **Try slider and tool designs.** Make a few side by side, and let the owner pick one before more panels are built on today's.
  - A trial page (`trials/controls.html`, in commit 1141ad4) set four sliders (Line, today's; Stacked; Bar; Scrub) beside three layouts (All open, today's; Folding; One at a time). The owner picked **Bar** and **Folding** on 2026-12-05, and both are built into Shape and Export. The trial page was then removed.
- [x] **One panel system:** drag to resize, collapse and expand, panels that stack and open out. Built 2026-12-05 as `js/panels.js` (edges that drag, fold and reset) and `js/sections.js` (sections that fold). Then move these onto it:
  - [x] panel widths on the full page
  - [x] the peek: drag its width; drag the height of its details section; a lower section that folds away (it holds the versions, the owner's choice)
  - [x] the right panel's tools, as modules that open out: the sections fold, and move by dragging their heading, the order kept (2026-12-05). The owner chose moving and not sizing them.
- [x] **Info panel:** more facts and a better layout. Built 2026-12-05: a small panel beside the info icon, in three groups (version; the model's triangles, vertices, parts, materials, textures, measured size, size class and grid; where it comes from), each number against the size class where the spec gives one.

## Phase 2: features on the foundations

- [x] **All variations:** a toggle that shows every version of the object at once. Built 2026-12-05: *All versions* in the picture's tools, a lineup with a row for each variant and a column for each damage; point to name one, click to pick it. Only versions with a model show, and probes build one look, so looks aren't lined up.
- [x] **Triangle slider** in Shape's Triangles section: from the bottom of the size class's range to the top, starting in the middle, in whole steps, the model rebuilt at each step. The rules landed on 2026-12-05 as *Triangle steps* in `library/docs/shared-lists.md` (proposed, for the owner to agree). Built 2026-12-06 on the probes' ladders (eleven builds): it starts at the model as built rather than the middle (agreed the same day), and snaps to the steps the build can make, up to the range's top. Pieces moved into the texture are named under it and pick their part. Steps under the range's bottom are offered, marked under, as agreed 2026-12-06 (the fridge's, where its hinge covers move into the texture). Not yet: a step on a damaged version.
- [x] **Click to edit:** click a piece of the model and the Shape panel opens at its sliders. The naming rules landed on 2026-12-05 in `library/docs/map.md` part 3 (proposed): each piece carries its spec name, and finds its controls by the sizes that name it, the pick or switch of that name, and its layout line. *Waits on:* the probes naming their pieces (probes). *Built 2026-12-06,* on the probes' named parts (e11ef86): pointing at a piece lights and names it; a click opens Shape with that piece's controls brought forward and the rest faded, in the peek and on the full page. The outline tools, dragging points on the model, followed (e5b5c17). A part is lit against its own surface since 2026-12-06, dark over a light piece and light over a dark one, so a white fridge shows it by night too.
- [x] **Export, one system:** rework the Export tab, and add export to the picture, both using the same code. Built 2026-12-05 from the export rules in `library/docs/map.md` part 6 (proposed): one `.glb` per model with its setting inside, named by the rule, from the tab and from an icon on the picture (`js/export.js`).
  - [ ] Exporting a whole set (every variant, state and damage, a folder per object). Browsers can't write a folder without asking where; a `.zip` or the folder picker are the choices.
- [x] **Texture panel (first version):** look at an object's textures, built so editing can be added later. Basic for now. The texture fields landed on 2026-12-05 in `library/docs/map.md` part 6 (proposed): three textures (color, normal, shiny-and-metal) sized by the size class, and the panel shows regions, tints, label slots, the finish and one wear slider. What can show now: the model's own textures, the label slots, the finish pick, and the tints as the spec lists them today. *Waits on:* regions and wear in the models (probes), and tints as choices once the owner agrees format 7 (specs). *Built 2026-12-06:* a Texture tab on the full page and a fifth view in the peek: tints as choices with placeholder swatches, live where the build reads tints (the beer bottle so far, stand-ins elsewhere), kept per object and carried into exports and their names; the model's textures, drawn small with their sizes; label slots with the print area in mm; the finish pick; and a wear slider, shown but off. Since 2026-12-06 (b4627f6) every probe's build reads them but the bottle cap's. *Still waits on:* the bottle cap's build, regions (named parts), wear, and color values for the tint words (the swatches are placeholders).
- [x] **Shape outline tools:** edit a profile's curve directly on the model. The rules landed on 2026-12-05 in `library/docs/map.md` part 6 (proposed): a point drags only where a spec size moves it, within that size's range; a curve's middle drags between its recipe's limits; no points added or removed; edits saved as settings. *Waits on:* the probes saying which size moves each point (probes). *Built 2026-12-06,* on the probes' outline points (1486f62): an Outline icon on the picture shows a dot on each point; a drag changes the one or two ranged sizes that move it, stopped at their ranges, and the Shape sliders follow; a curve's middle drags from straight to about 0.8 round (agreed 2026-12-06), and up and down; points no ranged size moves are hollow. *Still to come:* points close together overlap (the range's door and drawer edges). Soft lumps and folded sheets (the bag, sandbag and box) have no points, as agreed 2026-12-06. Column lines (a side by side's line between its doors) drag like row lines, side to side, agreed the same day.
- [x] **Saved thumbnails** in the gallery. The rule landed on 2026-12-05 in `library/docs/map.md` part 6 (proposed). Built 2026-12-05: `thumbnails.mjs` renders each object's default version and saves it to `thumbs/` (the owner's choice until model files exist), and the gallery uses them. Remade 2026-12-06 after the probes' re-probe (ef7d662). Not yet: making them by itself when a probe or spec changes.

- [x] **Two refinements from the review of 2026-12-05**, the owner's picks on 2026-12-06 (the rest of that review's ideas were set aside): *6b*, a reset on a slider that has moved, a small arrow in place of its dot when the bar is pointed at; *9c*, all versions keep the places of versions with no model yet, as faint dashed outlines, so the grid shows what is still to build.

## Later, when the specs split

- [ ] **One file per spec.** At about 50 specs, the spec data splits into `specs/<object>.json`, loaded when an object opens, with a short line per spec in the catalog file (`library/docs/database.md`, *Files and loading*, proposed 2026-12-05). `js/specs.js` then changes with the specs' `build.py`, in step.

## Phase 3: mobile

Last, once the panel system has settled.

- [ ] **Phone layout**, in the style already built: the search across the top, and the gallery under it. Opening an object brings up a panel from the bottom that rises over the gallery (the peek, as a bottom panel), and it can be drawn up to the full page.
