# The library browser

The main page for moving through groups, categories and objects. The layout is settled; details are still being refined.

## Running it

It is a page (`index.html`), one stylesheet (`app.css`) and small scripts in `js/`, one per part of the page. So it needs a local server and does not open by double-click:

```bash
python3 -m http.server 8766 --bind 127.0.0.1 --directory library/browser
```

Then open `http://127.0.0.1:8766/`.

To see the models the Field Guide's probes build, serve it with `serve.mjs` instead, which also serves `field-guide/probes/` read-only (see *Probe models* below):

```bash
node library/browser/serve.mjs
```

Then open `http://localhost:8767/`.

After editing `objects.md`, a spec or the shared lists, run:

```bash
python3 library/browser/build.py
```

It writes the catalog to `js/catalog-data.js` and every spec that passes the check to `js/specs-data.js`.

## What it does

### The list and the gallery

- The groups are big words in a looping list on the left. The chosen group's word sits high and stays put, and the full list fades in around it on hover. A fresh page (first load or a refresh) starts with the full list showing; it goes to rest once you leave it, pick a word, use the gallery or type.
- The chosen group's categories are links under its word. A line beside them fills as the gallery scrolls. The gallery shows no scroll bar, browsing or searching, with the peek open or not (2026-12-05): the line shows where you are.
- The link of the category in view is a little bigger and lit. One link at a time: near the end of a category it hands over to the next, which grows as the old one shrinks. The words make room for each other, and the line follows them.
- Each category's heading, its name and count, stays at the top of the gallery while its pictures scroll under it, until the next category's heading comes up and pushes it out, so you always know which category you're in (the owner's test, 2026-12-05). The heading's ground hides the pictures going under it, with a clean edge and no fade or line, and its category's last row is fully under it by the time it is pushed. As it is pushed out its words fade, timed by the scrolling itself (CSS scroll-driven animation; a browser without it only pushes). Three other handovers were tried side by side and set aside (2026-12-05): leaving with its last row, the next heading covering the old one, and a slim bar in place of the big heading. The owner kept the push. The results' *Found* heading does the same.
- The gallery runs on from group to group and loops like the list. Two groups are no further apart than two categories (2026-12-05; a gap of a sixth of the window between groups read as lost room). The list glides on when the next group's first heading takes the top of the gallery, half pushing the last group's heading out, so the list and the gallery change together (2026-12-05); its links slide out and in with the words. A group's last category counts as done when the next group's heading reaches the top, the same as any other category.
- The chosen picture, everywhere, is lit: a step brighter, with no line round it.
- An object with a model (a probe's, or a test model) shows a still of its first version on its tile, in the gallery, the search results and the full page's small gallery. The rest stay plain. See *Stills* under the full page.

### The page's settings

Two faint icons in the bottom left corner, lit on hover. Like the search, they give way when the list wakes, and come back when you point at their corner. Both are kept for the next visit. Added 2026-12-05 (backlog phase 0).

- **Day or night**, a circle half filled: each click switches. With no choice made, the page follows the system.
- **Picture size**, squares in a square: each click goes on from *Small* (9 squares) to *Medium* (4, the size before) to *Large* (1). The tiles glide to their new places, as when the peek opens, and the gallery stays at the same category. The search results follow it; the full page's small gallery keeps its own size.

### Search

- The search sits in the top left corner, small, over the list. The list runs the full height under it. When the list wakes the search fades so the words can fill the column; it comes back when the list rests, when you point at its corner, or as you type.
- The results are one grid, best match first, titled “Found” with the count on the right.
- The left panel lists the matches by name. It scrolls in step with the grid, fades out at its ends like the list, and brings a picture into view when you point at its name.

### The peek

One object opens as a card in a panel on the right, running the full height, so you can compare it with the gallery.

- **Opening and closing.** The gallery narrows beside the panel as it slides in, its rows parting to make fewer columns. A tile that changes column fades out and back in at its new place, so no two cross. The chosen tile stays at its height. Closing is the same in reverse.
- **Another object.** Another tile changes the name on the card, which itself stays still.
- **Closing it.** The open tile again, Esc, the browser's back or a click on the group word.
- **What it shows.** One screen with no scrolling and no fill of its own:
  - a top row like the full page's, on the search's line: the name alone (a long one shrinks a little to fit), and at the far right a plus. A click on either opens the full page;
  - the picture, as big as the rest leaves room for, the same picture as the full page's: the model in 3D, with the same tools (see the full page's middle). How you look at it carries between the two: the surface, the sizes and the view stay as you left them when the full page opens or closes. In the peek the info is under the picture, beside the versions.

  - under the picture, an area with four views, picked by quiet words at its top, *Info*, *Versions*, *Shape* and *Export*, the one shown in ink and the choice kept (the owner's asking, 2026-12-05). Only the view shown is drawn:
    - *Info* (shown first): the picture's info, which in the peek lives here rather than on the picture: the version, the model's numbers and where it comes from, in as many columns as fit.
    - *Versions*: variant, damage and look, a row of small pictures each, as on the full page's Versions tab. A click picks one, and pointing at one names it in the info.
    - *Shape* and *Export*: the same as the full page's tabs of those names (see the full page's right), each scrolling in the area's height. A slider moved here builds the peek's model again, as it does there.
    - The picture's info icon opens and closes the area, and is lit while it is open. The pill on the picture's bottom edge only sizes it, like the other pills (it no longer folds on a click or bends into an arrow).
- **Sizing it** (`js/panels.js`, 2026-12-05). The peek's left edge drags its width, from 340 px to all but a column of the gallery, which reflows beside it and keeps its place. The lower area's top edge drags its height; dragged right down, it folds away, and opens again at the height it had. Every panel that sizes touches the picture, so its handle is a short gray pill just inside the picture's edge (the owner's choice, 2026-12-05): the peek's width on its left edge, the lower area's height on its bottom edge. The pills show only while the pointer is over the picture, brighten on the pill and while dragged, and carry a soft halo so a model behind them doesn't hide them; a double-click puts a size back. Only the pill and a little around it can be grabbed, so the rest of the picture still turns the model. The pills wait while the picture flies to or from the full page. With the handles on the picture, the picture and the area beside it are 14 px apart (`--split`), here and on the full page: the gap between the gallery's pictures. Folded, the lower area leaves the picture running down to the peek's foot, the same 14 px from the bottom. The sizes are kept for the next visit.

Everything else is on the full page.

### The full page

The plus, the name (or Enter) opens the object over the whole window. The ✕, the name here, Esc or back return to the peek.

- **Opening and closing.** The peek's picture grows into the full page's, and the name travels along the top line with it. The page behind goes dark first, then the two side columns rise gently from the bottom, block after block: the small gallery, and a moment later the right panel. The search stays where it is, and the peek's plus turns an eighth to become the ✕ in the same corner. Closing is quicker: the columns fade, the picture shrinks back onto the peek, and the ✕ turns back into the plus. The model rides in the picture as it flies, drawn again at each size.
- **The top row.** The search in the same top left corner (it works here too, its matches filling the small gallery), the name over the picture, then the right panel's tabs on the title's line and the ✕ at the far right, where the plus is on the peek.
- **Column widths.** The edges the picture shares with the side columns drag their widths (`js/panels.js`, 2026-12-05): the small gallery from 160 to 420 px, the right panel from 280 to 640 px, and neither past about a third of the window. As on the peek, the pills are on the picture, halfway down its left and right edges (the right one kept clear of the tools on a short picture), a double-click puts a width back, and the widths are kept for the next visit.
- **Left.** A small scrolling gallery that looks like the main one (names on the picture on hover), to jump to any object without leaving. It holds the whole library, group after group, under category names only; it starts at the open object's group, and scrolling goes on into the others. It keeps its place and lights the open one. Once scrolled, its top edge fades a little under the search, without dimming the first name or row. While searching it holds only what was found.
- **Middle.** The picture, as big as it gets: the model in 3D, to check a model made from a spec (is the shape right, is it low-poly enough, is the texture right, is it the right size). A few tools on the picture, the same in the peek. Agreed 2026-12-04:
  - **Top right, how you look at it:** a column of small icons, each named on hover.
    - The icons are all drawn from one isometric cube, in two groups with a gap between (2026-12-05): how it looks (surface, view), then what's shown (sizes, grid, turn by itself, all versions).
    - *Surface*: pointing at it opens the four surfaces in a small row to its left, the one on lit, to pick one with a click (2026-12-05). A click on the icon itself still goes on from *Textured* (a cube with checkered sides) to *Gray* (a shaded cube: the gray test, the shape with no paint) to *Wire* (the cube's bare edges: gray, with its triangles drawn) to *Wireframe* (the bare edges with the hidden ones dashed: the triangles alone, see-through, in the page's ink), and the icon shows the one on.
    - *Sizes*, a corner gauge (three measured arms), lit when on: the width, height and depth in mm on lines beside the model. They move with the camera so they never cross it, and a line seen end-on hides.
    - *Grid*, the cube's top face laid flat in squares, on at first: squares on the ground under the model, fading toward the edges. A square is a round size (1, 2 or 5 times a power of ten mm), about an eighth of the model's footprint, and the info names it, so the grid reads as a scale. It holds still while a slider changes the model. Added 2026-12-05.
    - *View*, the cube's three faces with no edges, filled lightly: each click goes on to Front, Side, then Top, and that face fills in solid. Drag to turn, which leaves no face lit; wheel to come closer. The model opens at the specs' hero angle (turn 20, tilt 30), and a double click goes back there.
    - *Turn by itself*, a small cube on its orbit, lit when on: the model turns slowly (18° a second). A drag pauses it; choosing a view stops it. (A Hero view that turned by itself was dropped on 2026-12-04; the owner asked for turning back on 2026-12-05, as a toggle rather than a view.)
    - *All versions*, four small cubes, lit when on: the picture shows every version that has a model at once, on one grid, a row for each variant and a column for each damage, in the look and state chosen. It opens seen from the front and a little above (tilt 35), the first variant at the back, so the rows read top to bottom in the list's order; each row stands far enough behind the next to clear its tallest model. The variants' names are written beside the rows on the left and the damages' under the columns (2026-12-05). Pointing at one names it in the info (the pointer becomes a hand); clicking one picks it, as its tiles would, and goes back to it alone, at the view it had before. The info then counts the versions with a model and the triangles and parts of them all. Sizes aren't drawn on a lineup. Added 2026-12-05 (backlog phase 2).
    - *Export*, a small cube over a down arrow, last in the column: the model shown, as a `.glb` file, the same as the Export tab's *Export model* (see the full page's right). Off on the lineup of all versions, since a file holds one version; lit for a moment once the file is made, and its name says which file. Added 2026-12-05.
    - With no model, the column hides.
  - **Bottom left, what you're looking at:** an info icon in the corner (moved from the bottom right, 2026-12-05), lit while the info is open. The info is under the picture, not on it (the owner's asking, 2026-12-05): the icon opens and closes that area, a pill on the picture's bottom edge sizes it, and dragged right down it folds away. In the peek it shares the area with the versions (see the peek); on the full page it is folded at first, so the picture is as big as it gets. Its size and whether it is open are kept, the peek's and the full page's apart. Three groups, side by side as far as they fit (backlog phase 1):
    - *Version*: the variant, the damage and the look, and the state once one is chosen; pointing at a version's picture names it here for a moment.
    - *Model*: its triangles against the size class's budget (bold, and *over*, past the top; twice the top for a damaged model), vertices as drawn, parts (meshes), materials, its textures' sizes against the class's, its width × height × depth in mm as measured, the size class, and the grid's square while the grid shows.
    - *From*: where the model comes from (a probe model: the spec draft it was built from, the state it shows, and the spec's draft now if it has moved on; or *Test model*).
  - **Left out on purpose:** lighting and backgrounds, material channels, fullscreen, axes, vertex counts, VR, and credits on the picture. (The grid and export on the picture were on this list until 2026-12-05.) One neutral light is enough when the spec decides the look, and the rest lives in the tabs.
  - **Probe models.** No library models are made from specs yet. The Field Guide's probes test a spec by building throwaway models from it, in code (`field-guide/probes/README.md`). Served with `serve.mjs`, the picture runs a probe's own `build.js` for the chosen version, read-only: nothing is copied, so a probe rebuilt by its session shows on the next reload, and nothing is written in the Field Guide. Added 2026-12-04, to inform the design of the versions and Shape panels.
    - A probe is found by its folder name (`drink-can` for `drink_can`). Its variants and damage are matched by name, ignoring case, or one name inside the other (*Early stay tab* is the probe's *stay tab*). A probe builds every variant but only one or two damages. Looks aren't built: probes paint one placeholder look.
    - States (sealed or opened, taped shut or flaps open) are in the specs but not in the versions panel yet, so the picture shows the probe's first state and the info names it.
    - Where the probe doesn't build the version, a test model fills in if there is one; otherwise the picture says so. If a probe's code fails, the picture says that instead, and the page goes on working.
    - From a plain server, there are no probes, only test models.
  - **Stills.** The tiles' pictures are stills of the same models, drawn at the start angle (the hero angle), always textured, on a see-through ground, by a second small renderer at 512 px (sharp on a Large tile). Added 2026-12-04.
  - **Saved thumbnails** (2026-12-05, from the thumbnail rule in `library/docs/map.md` part 6, proposed). A gallery tile shows its object's saved thumbnail when there is one, so the gallery builds no 3D model at all; version tiles, and objects with none saved, are still drawn on the fly. A thumbnail is the default version's still as a 512 px WebP, kept in `thumbs/` under the export's name (`beer-bottle_longneck-12-oz.webp`), with `thumbs/index.json` saying which is whose and what it was made from. Until model files exist they are drawn from the probes' builds, and move beside the models once there are some. Make them with `node library/browser/thumbnails.mjs`: it starts the server on a spare port, opens the browser in a headless Chrome, and makes only those missing or out of date (a probe's folder, the probes' shared code or the spec changed); `--all` makes every one again, as after a change to how stills are drawn. It needs a Chrome (`CHROME=...` picks one). Nothing makes them by itself yet, so run it after a probe or spec changes.
  - **Test models.** The drink can also borrows the owner's test models from the Field Guide's shared set (`field-guide/docs/test-assets.md`), copied unchanged into `test-models/`: the whole can, and the crushed one for *Crushed end-on*. three.js is a copy of the Field Guide's, in `vendor/`, loaded only when a model shows; the probes' code is given this copy too (by the import map in `index.html`), so only one is loaded.
- **Right.** Versions, Shape and Export, one at a time. Their names are tabs in the top row beside the ✕: the open one dark, the others faint, with no line under it. The open tab starts level with the picture's top and scrolls. In Shape and Export each section sits on its own panel, on the ground a picture has, and folds (picked 2026-12-05, `js/sections.js`): its name is a row on the panel with a chevron at the right, and a click folds or opens it in place. Folded, the row says on one line what the section holds (*Longneck 12 oz*, *1 changed*, *Rounded · neck label on*, *492 of 300, over*), so the panel stays short and any section can be open beside another. Shape opens with only the sizes open; Export with both open. What you fold stays folded from object to object while the page is open. A section also moves by its heading: drag it up or down past the others (a grip shows in the heading's margin on pointing), or press Alt with an arrow on a heading that has the keyboard. The order is kept for the next visit (2026-12-05). Sections don't size by hand: the owner chose moving and not sizing.
  - **Versions** (shown first): three columns side by side, variant, damage and look, each a column of pictures under its name, which stays as the column scrolls, with names on the pictures on hover. Each picture is a still of the version it would pick: the open version with that one choice changed. A version with no model stays plain, so the gaps show what isn't built yet.
  - **Shape** is built from the spec's facts, with nothing set by hand, so each object's panel fits it (`js/shape.js`; map part 6, proposed 2026-12-04). In order: *Preset*, the variants, each moving every size to its own (the same choice as the variant column in Versions); *State*, a button each (sealed, opened); *Sizes, mm*, a slider for each size with a range, from its anchor (a range's end may be another size, and moves with it), then the shares, following their parents, and the fixed sizes; *Picks and switches*, choices and on/off (a pick starts at the variant's own, or the first listed; a switch starts on, as the probes build it); *Triangles*, the model's count against the size class's budget, set by the class, not here. A slider is a bar the panel's width, filled to the value, with the name and the value on it (the Bar, picked 2026-12-05): drag anywhere on it, and double-click it for the standard, which is a thin tick on the bar. A dot before the value marks one that isn't the standard, and pointing at the bar names its range. *Back to standard* puts every size back.
    - **What moves the model.** A preset or a state rebuilds it at once, through its probe. A slider does too: every probe's `build()` takes `sizes` ({name: mm}), which replace the variant's own (`field-guide/probes/README.md`). Each step builds a fresh model, which isn't kept, and the camera holds still so the change shows. Where no probe builds the object, the sliders are stand-ins: faint, and off. Picks and switches go to the build too, holding only what was changed: `picks` ({pick name: option}, in the spec's words) and `switches` ({switch name: true or false}; one left out keeps the probe's choice). Every probe reads them (2026-12-04), though a few options change nothing yet, where the probe never modeled them (a finish, the fridge's shelves). *Back to standard* also puts the picks and switches back.
    - **Where the facts come from.** The spec data (`js/specs-data.js`) carries each spec's facts block since 2026-12-05 (format 7), and the panel reads it there. A spec without one falls back to its probe's copy (its `spec.json`), and the panel says so at the bottom. The probes still build from their own copies, so a size or variant only the spec has yet shows but doesn't change the model.
    - **What a variant goes without** (format 7): its block's `without` can name a damage it can't take or one choice of a pick. That damage's tile is hidden in Versions, in the peek and on the full page, and left out of the lineup of all versions; choosing that variant while on that damage goes back to *Whole*. That pick choice isn't offered in Shape, and the next one is the default (a contractor bag is *knotted*, not drawstring).
    - **Tints** (format 7) aren't picked yet: an export carries each zone's default, the first of its colors.
  - **Export** has two parts. The model: the version and shape chosen, the format and the file's name, and *Export model* (`js/export.js`, 2026-12-05, from *what an export holds* in `library/docs/map.md` part 6, proposed). It writes the model the picture shows as one glTF binary file (`.glb`): its parts by their names, their materials, and its textures as PNG inside, made with three.js's glTF exporter (`vendor/.../addons/exporters/`, copied unchanged from the same version). The setting it was made at goes in the file's extra data (the scene's `extras.setting`): the object, the spec's draft, the variant, state, damage and look, every size in mm, each pick and switch, and what was moved off the variant's own; tints, outline edits and the triangle step are there, empty, until they exist. The name is `object_variant_state_damage_look` in lower case, leaving out a state not chosen and a damage or look that is the first (*Whole*, *New*), with a four-digit code added when sizes, picks or switches were moved: `beer-bottle_longneck-12-oz_snapped_572d.glb`. Other formats, and exporting a whole set as a folder, wait until they're needed. The spec, which has no tab of its own since it is mostly for the generator: Copy for AI or Download (.md) give the spec with the choices made here at the top, a folded preview shows it, and a link opens the spec file to edit.

- **Text sizes.** Five on the peek and the full page, named at the top of `app.css`: the title, the tabs (22), a heading inside a panel (16), anything you read or press (14) and small text (12). The one exception is a name on a small gallery tile (10), which would not fit at 12.

### Objects with and without a spec

- An object with a spec file shows that spec, read from the file by `build.py`, and has a dot on its picture (so far only the drink can).
- The other objects show a template of every part of a spec, in faint words that say what each part will hold, for reviewing the layout. Copy and download are off for them.
