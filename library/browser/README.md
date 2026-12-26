# The library browser

The main page for moving through groups, categories and objects. The layout is settled; details are still being refined. Its history is in `changelog.md`.

## Running it

It is a page (`index.html`), one stylesheet (`app.css`) and small scripts in `js/`, one per part of the page. So it needs a local server and does not open by double-click:

```bash
python3 -m http.server 8766 --bind 127.0.0.1 --directory library/browser
```

Then open `http://127.0.0.1:8766/`.

To see the probes' models and the experiments' models, serve it with `serve.mjs` instead. It also serves `field-guide/probes/` and `experiments/` read-only, sends every file with no-store, and serves the `.woff2` fonts with their type:

```bash
node library/browser/serve.mjs
```

Then open `http://localhost:8767/`.

After editing `objects.md`, a spec or the shared lists, run:

```bash
python3 library/browser/build.py
```

It writes the catalog to `js/catalog-data.js`, each spec that passes the check to `specs/<object id>.json`, and `js/specs-index.js`, which says which objects have one. `build.py` belongs to the specs lane.

## What it does

### The list and the gallery

- The groups are big words in a looping list on the left. The chosen group's word sits high and stays put; the full list fades in around it on hover. A fresh page starts with the full list showing, which rests once you leave it, pick a word, use the gallery or type.
- The chosen group's categories are links under its word. A line beside them fills as the gallery scrolls; the gallery has no scroll bar, browsing or searching. The link of the category in view is a little bigger and lit, one at a time: near a category's end it hands over to the next, which grows as the old one shrinks. The words make room for each other, and the line follows them.
- Each category's heading (name and count) sits above its pictures and scrolls away with them (the owner's pick, 2026-12-11; it stuck at the gallery's top until then). The first sits on the search's line, so nothing dark stands over the gallery. The results' *Found* heading does the same.
- The gallery runs on from group to group and loops like the list. Two groups are no further apart than two categories. The list glides on when the next group's first heading takes the top, so the list and gallery change together; its links slide out and in with the words. A group's last category counts as done when the next group's heading reaches the top.
- The chosen picture, everywhere, is a step brighter, with no line round it.
- An object with a model (a probe's, or a test model) shows a picture of its first version on its tile, in the gallery and the search results.
- **The blanks**, objects with no model yet and most of the library, are left out of the gallery and the category links (the owner's asking, 2026-12-23), and so are categories with nothing else in them. *Blanks*, at the top of the filters' panel, brings them in as plain tiles, until the page is loaded again. The search still finds every object, blank or not, and a link to a blank opens it.

### The page's settings

Two faint icons in the bottom left corner, lit on hover. Like the search, they give way when the list wakes. Both are kept for the next visit.

- **Day or night**, a circle half filled: each click switches. With no choice made, the page follows the system.
- **Picture size**, squares in a square: *Small* (9 squares), *Medium* (4), *Large* (1). The tiles glide to their new places and the gallery stays at the same category. The search results follow it.

### Search

- The search sits small in the top left corner, over the list. It fades when the list wakes, and comes back when the list rests, when you point at its corner, or as you type.
- Pointed at, the word *Search* lights to full white (black by day). Clicked, or holding a query, a faint box, rounded like a tile (12 px), sweeps in behind it from the left in a fifth of a second and back out a little quicker, uncovered rather than stretched so its corners stay round; the words never move. With a query, a small ✕ at the box's end clears it. With an object's tools open the search sits over the gallery, its box ending where the gallery's pictures end. Top-line text is 26 px.
- The results are one grid, best match first, titled "Found" with the count on the right.
- The left panel lists the matches by name, scrolls in step with the grid, fades out at its ends like the list, and brings a picture into view when you point at its name.
- **"probe"** finds every object with a probe model. It is a search word, not a category, since a probe says how a model is made so far, not what the object is. An object has one when the server serves its probe (`probes/index.json`) or it has a saved thumbnail (`thumbs/index.json`, so a plain server knows them too). It joins other words: *probe can*.

### Filters

`js/filters.js`.

- **A funnel** sits in the top right corner of the column, across from *Search* (the owner's ask, 2026-12-25; the word *Filter* in the bottom left corner before). It is faint like the search's word, and pointing at it lights it and drops the search's rounded box in behind it from the top. The search, box and words, stops short of the funnel, so the funnel shows whatever the search is doing. It gives way when the list wakes, unless filters are on.
- **Pointing at it drops the panel** from the top, over the column from under the top row to its foot; the group words and category links step aside. It stays while the pointer is on the funnel or the panel, and goes a quarter second after it leaves both. A click or tap opens and shuts it too; Esc shuts it.
- ***Blanks*** stands at the panel's top, with how many there are. It adds to the gallery where a filter takes away, so the funnel doesn't count it and *Clear* leaves it. The lists' counts leave the blanks out while they are hidden.
- **Four lists**, each choice with how many objects it would show: *Has* (Spec, Model), *Size* (the size class), *Model from* (Scout, Imported, Probe, Bare prompt, Cup detail) and *Material*. No list of groups: the column already browses them. Choices in one list widen it; the lists narrow each other. A choice that would show nothing is faded.
- **No scrolling.** The lists stand in two columns inside the left column's own width. Material, the long one, comes last and runs on into the second column, split so the two come out the same height; each column is as wide as its own longest choice. Each number sits just after its name, small and faint. Everything fits whole from a 1440 × 800 window up; a narrower window trims the longest names (Hard plastic, Woven plastic, ...) with an ellipsis, and a very short one scrolls the panel a little.
- Material and size come from `docs/tags.md`, which `build.py` reads into `js/catalog-data.js`. Only the Packaging group is tagged so far, so ticking one leaves out every object not tagged yet. A second tile of an object, like *Juice box (imported)*, takes its object's tags.
- *Model* counts a spec's object where a probe is served for it (or a test model stands in), read from the probes' list alone (`probes/index.json`; `modelSourceOf` in `js/models.js`), with no model built.
- **What they leave out goes** from the gallery, the category links and the search. An empty category goes; an emptied group sends the gallery to the first group with something left. With one group left, the gallery shows it again after itself. Changing a filter closes the peek.
- **With filters on**, the funnel stays lit in its box, with how many are on small at its foot. *Clear*, at the panel's top right under the funnel, takes them off. Nothing is kept for the next visit or held in the address.
- Pointing at the top row, the search or the funnel, puts an open list to rest (`js/group-list.js`). The list's strip runs to the column's foot again, now nothing sits there.
- On a phone they are in a sheet, opened by an icon (*On a phone*, below); the sheet's title is the word *Filter*, with the count and a ✕ that clears them.

### The peek

One object opens as a card in a panel on the right, running the full height, so you can compare it with the gallery.

- **Opening and closing.** The gallery narrows as the panel slides in, its rows parting into fewer columns. A tile that changes column fades out and back in at its new place. The chosen tile stays at its height. Closing is the same in reverse. The categories' counts don't glide: they fade out as the panel comes, and back in at their place once the tiles have settled after it goes.
- While the panel slides in, the picture shows the clicked tile's still; the 3D viewer starts once the panel has landed. A version, shape, paint or surface with no matching still shows an empty picture for that moment. The model shown before never shows there: when the viewer's canvas moves to another picture for another model, the old model is let go and the canvas wiped first (`js/viewer.js`, `show`). In the same picture the old model stays until the new one takes its place, so a slider or a new version swaps without an empty frame.
- Another tile changes the name on the card. The open tile again, Esc, back or a click on the group word closes it.
- **What it shows**, on one screen with no scrolling: a top row on the search's line with the ✕ and the name (a long one shrinks a little), and the picture, down to the peek's foot. At the right, a narrow column: a plus on the name's line, and under it an icon for each of the object's tools (Version, Shape, Texture, About, Export), named on hover.
- Nothing is under the picture: the sections are the tools, opened beside it. A part picked on the model opens them at Shape. A phone shows them in its sheet.
- **Sizing it** (`js/panels.js`). The peek's left edge drags its width, from 340 px to all but a column of the gallery, which reflows and keeps its place. A sizing handle is a short gray pill just inside the picture's edge (the owner's choice), shown only while the pointer is over the picture, with a soft halo; only the pill can be grabbed, so the rest still turns the model. A double-click puts a size back. Widths are kept for the next visit.
- The picture and the area beside it are 14 px apart (`--split`), the gallery's gap.

### The tools

The peek opens further (the owner's pick of `mockups/peek-deeper.html`, 2026-12-11: B). The plus, the name, an icon or Enter opens the object's tools beside its picture; the plus again (now a ✕, in the same place), the name, Esc or back closes them. The peek's own ✕ closes both. Until 2026-12-11 the tools were a page of their own over the whole window, with a small gallery; the address still ends in `/open`.

- **Opening** (`js/full-page.js`). The list of groups slides away to the left, and the search stays on its line, now over the gallery. The gallery moves over into the list's room and narrows by the panel's width, its tiles gliding as when the peek opens. The picture slides left at its own width, and the panel slides in where the icons were, once all its sections are drawn. The plus turns an eighth into the ✕ without moving. Nothing goes dark and nothing flies.
- **Closing** runs it back: the panel fades quickly, the picture slides right, the list comes back.
- **An icon** opens the tools with its section open and in view. With them open, the icons give way to the panel.
- **Another object**, from the gallery, the search or ← →, keeps the tools open: only the picture and the panel's sections change.
- **The panel's width** drags from a pill on the picture's right edge (`js/panels.js`), 280 to 640 px and never past 45% of the window; a double-click puts it back; it is kept. The peek's own width pill hides while the tools are open.

#### The picture

The model in 3D, to check a model made from a spec (shape, triangles, texture, size). It keeps its size as the tools open and close.

- **Click to edit.** Each piece of a probe's model carries its spec's name (`mesh.userData.part`). Pointing at a piece lights every mesh of that name and names it. The light goes against the piece's own surface, not the page: faint dark over a light piece, faint light over a dark one.
  - A click that doesn't turn the model picks the part: Shape opens (the tools at Shape; on a phone, the sheet at Shape), with a line naming the part and how many controls name it. Those controls open their sections; the others fade until pointed at. Empty ground, *Show all* or another object lets it go.
  - A part finds its controls by name: sizes that name it (*wheel diameter*), and a pick or switch of that name, dropping a repeat's number (*caster 2*) and matching plural to singular (*ears*). Failing that, its last word, then any of its words, but never a control named for another part. The body, where no size names it, is the whole shape.
  - The lit copy is drawn beside the model, never in it, so an export is untouched. Not yet: some repeats share one mesh under a plural name (the lawn chair's *front legs*), and light ink barely shows on a light model at night.
- **The outline** (`js/outline.js`; *outline editing*, map part 6, proposed). Its icon shows a dot on each point a drag may move, as the build marks them (`userData.points`): a spun profile's rings, a tube frame's bends and ends, a panel box's row lines.
  - Which sizes move a point comes from the probes' `pointSizes`, worked out again after each change. A drag changes the size that moves the point most on screen, and a second one where it also moves another way. Each stops at the variant's own range, in half-mm steps, so the outline is always one the spec allows. A row line moves only up and down, a column line only sideways.
  - A curve's middle, a small diamond, drags from straight to the curve's `max` (about 0.8 of the way out, or the build's own place where further; the probes' `curveAt`), and up and down between its rings, sent to the build as `curves`.
  - A ring's dot sits where the ring meets the model's right edge, so widening it moves the dot sideways. A size that hardly moved is left alone, so a share still follows its parent. A hollow dot is a point no ranged size moves: it follows its parent, or stays. While dragging, the camera holds still, a label says what the dot sets, and the Shape sliders follow. The change counts in *Back to standard* and goes in an export (the setting's `outline`). Damaged models, the lineup, and the bag, sandbag and box have no points.
- **The tools, one in each corner**: small icons named on hover, drawn from one isometric cube (but the info and the gear). Top left, the surface. Top right, the view. Bottom left, the info. Bottom right, a gear whose column opens upward: sizes, outline, all versions and turning by itself.
  - Pointing at the gear opens the column while the pointer stays; a click keeps it open from object to object, another lets it go. The gear is lit while kept open or while any of its tools is on.
  - A phone has no gear: turning by itself shows beside the view. There is no export icon; the Export section exports. With no model, the tools and the info hide.
  - *Surface*: pointing opens the four in a column to pick from. A click on the icon steps through them in the owner's order: *Textured*, *Textured wire* (triangles drawn faintly on the paint), *Wire* (gray shape with its triangles), *Wireframe* (triangles alone, see-through). Its icon is a square cut into two triangles: fill is paint, line is triangles. On a phone a tap only steps on.
  - *Sizes*, a corner gauge: width, height and depth in mm on lines beside the model, moving with the camera so they never cross it.
  - *The grid* always shows, with no icon: squares on the ground, fading out, each a round size (1, 2 or 5 times a power of ten mm), about an eighth of the footprint. It holds still while a slider changes the model.
  - *The shadow* is worked out from the model (the owner's pick, contact and soft): seen from above, each part darkens the ground as much as it is near it, fully where it touches, none from 40% of the model's height up. Legs leave soft spots, a sack a pad. Made once per model, so turning costs nothing; stills and saved thumbnails have it too. By night it barely shows.
  - *Measuring*: the ground, the sizes, the framing and the shadow all go by the model's own points (`boxOf` in `js/viewer.js`, 2026-12-24). Measuring each part's turned box instead made tilted models float and read too large.
  - *View*, the cube's three faces: each click goes to Front, Side, then Top. Drag to turn, wheel to come closer. The model opens at the specs' hero angle (turn 20, tilt 30); a double click goes back there.
  - *Turn by itself*: 18° a second. A drag pauses it; choosing a view stops it.
  - *All versions*: every version at once on one grid, a row per variant and a column per damage, in the look and state chosen, seen from the front at tilt 35, the first variant at the back. A version with no model is a faint dashed outline and can't be picked; a damage a variant can't take has no place. Each row stands far enough behind the next to clear its tallest model. Names sit beside the rows and under the columns, a long damage name wrapping. The pointer is a hand over a model; clicking one picks it and goes back to it alone. No sizes on a lineup.
- **The info**, a circled i. A click shows the model's numbers as a small stack on the picture, a click on them hides them: triangles, vertices, parts, materials and the texture's size, the number first. Triangles past the top of the size class's range (twice that for a damaged model) are bold and say *over*; pointing at a row says the range and sizes. A soft halo keeps them clear of the model. On the lineup it counts the versions with a model and their triangles and parts. Off at first; kept for the next visit. The version is in Version, the size with *Sizes*.
- **Left out on purpose:** lighting and backgrounds, material channels, fullscreen, axes, vertex counts, VR, and credits on the picture. One neutral light is enough when the spec decides the look.

#### Probe models

No library models are made from specs yet. The Field Guide's probes test a spec by building throwaway models from it in code (`field-guide/probes/README.md`). Served with `serve.mjs`, the picture runs a probe's own `build.js` for the chosen version, read-only: nothing is copied or written, so a probe rebuilt by its session shows on the next reload.

- A probe is found by its folder name (`drink-can` for `drink_can`). Variants and damage match by name, ignoring case, or one name inside the other (*Early stay tab* is the probe's *stay tab*). A probe builds every variant but only one or two damages, and paints one placeholder look.
- Where the probe doesn't build the version, a test model fills in if there is one; otherwise the picture says so. If a probe's code fails, the picture says that, and the page goes on working.
- From a plain server there are no probes, only test models.
- **Test models.** The drink can borrows the owner's test models from the Field Guide's shared set (`field-guide/docs/test-assets.md`), copied unchanged into `test-models/`: the whole can, and the crushed one for *Crushed end-on*.
- **three.js** is the Field Guide's copy, in `vendor/`, loaded when the first object opens. The import map in `index.html` gives the probes the same copy, so only one is loaded.

#### Stills

Where no saved thumbnail stands in, a tile's picture is a still of the same model, at the hero angle, textured, on a see-through ground, drawn by a second small renderer at 512 px (sharp on a Large tile). None is made while a panel moves, and then one a frame (`js/tile-pictures.js`, `holdStills`).

#### Saved thumbnails

- A gallery tile shows its object's saved thumbnail when there is one, so the gallery builds no 3D model. Version tiles and objects with none saved are drawn on the fly. Only a tile that could get a still is watched for nearing the screen, and a gallery's scrolling box is looked for once for all its tiles.
- A thumbnail is the default version's still as a 512 px WebP in `thumbs/`, under the export's name (`beer-bottle_longneck-12-oz.webp`); `thumbs/index.json` says which is whose and what it was made from. A 256 px copy sits in `thumbs/256/`, made from the 512 px one and marked in the index. Until model files exist they are drawn from the probes' builds, and move beside the models once there are some. The experiments' models have them too, each from its own file, named for the object (`drink-can-bare-prompt.webp`).
- Make them with `node library/browser/thumbnails.mjs`. It starts the server on a spare port, opens the browser in a headless Chrome, and makes only those missing or out of date (a probe's folder, the probes' shared code or the spec changed). `--all` makes every one again, as after a change to how stills are drawn; `--check` only says which are due. It needs a Chrome (`CHROME=...` picks one).
- The published site makes its own: `.github/workflows/pages.yml` runs `thumbnails.mjs` before copying the browser, so a probe, spec or model pushed without its new thumbnail still shows its own picture there. Those aren't saved back, so here the gallery shows the old picture until it is run here and `thumbs/` committed.

#### The panel

Four sections in one stack, *Version*, *Shape*, *Texture* and *Export* (the owner's pick), with no tabs. The stack starts level with the picture's top and scrolls.

- Each section sits on its own panel and folds (`js/sections.js`): its name row has a chevron, and a click folds or opens it. All start folded; one opened or folded stays so from object to object, shared with the peek. Sections say nothing in sentences: a note is on its control's hover.
- **They arrive together.** Shape and Texture wait for their facts, so nothing goes in until every section is drawn; then all go in within one frame, and sections the object doesn't have leave in that frame. Until then the panel keeps what it showed and takes no clicks. As the tools open, the panel slides in as one.
- **Moving a section**: drag its heading (a grip shows on pointing), or Alt with an arrow on a focused heading. The order is kept for the next visit. Each section is drawn in a hidden box of its own, then moved into the stack, so any order works (Texture can sit above Shape); a section never moved keeps its place after the one drawn before it. Sections don't size by hand: the owner chose moving, not sizing.
- A part picked on the model opens the sections of its controls and scrolls the panel to Shape, fading only Shape's other controls.
- **A change redraws only what it changes**: textures repaint in place, the triangles' bar redraws only when its steps change, and Export changes only its lines, so a click on a color moves nothing in the panel.
- An experiment's model has About and Export (and Version for a pack model with looks, Shape for the cup). An object with no spec yet has Version, Shape and Export.
- On a phone, the sheet has the same sections as tabs, with no headings (`sectionHtml`, `js/sections.js`).

**Version.** A strip each for the variant, damage and look, a small name over each, their pictures side by side (64 px), scrolling sideways, named on hover (10 px). Under them, *State*: a button per state of the variant (`fillState`, `js/shape.js`); states go to the build. Each picture is a still of the version it would pick. A version with no model stays plain, so the gaps show what isn't built.

**Shape** is built from the spec's facts, so each object's panel fits it (`js/shape.js`; map part 6, proposed). In order: a slider per size with a range, in mm (a range's end may be another size); the shares and fixed sizes behind one line, *4 more sizes*, which stays open from object to object; the picks and switches (a pick starts at the variant's own or the first listed, a switch starts on); and *Triangles*. The finish is chosen in Texture. A variant is picked in Version, not from presets. *Back to standard* puts every size, pick, switch and step back.

- **A slider** is a bar the panel's width, filled to the value, with its name and value on it: drag anywhere, double-click for the standard (a thin tick). A dot before the value marks one off the standard; pointing turns it into an arrow that puts that slider back. Pointing names the range.
- **Triangles**: the count against the range's top (*514 of 1500*), a slider through the steps the probe's build offers on its ladder (*Triangle steps* in `library/docs/shared-lists.md`; the probes' `triangleSteps`). It starts at the model as built (the tick). The bar runs over the version's range (the size class's, times the glass factor for glass, or the spec's exception), or wider where a step falls under it.
  - Dragging aims at a count; the nearest offered step is built. Offered steps change something and stay under the top; the bottom is a guide, marked *under*. Going up, a step past the top is skipped and smaller ones still tried; each step is built with its list of skipped steps (`skip`, beside `step`), which the export carries (`triangleSkip`).
  - Each step is a dot along the bar's foot. A step taken says what it changes under the bar (*Step −1: the inside drops its shoulder middle ring…*), with *under* or *over* where the count falls outside the range. Double-click goes back to as built. The shopping cart can only go down. A closure (cap, cork, foil, wax) is counted apart.
  - Pieces a step moved into the texture (a truck's valves) are named under the slider; a click picks one and lights the part it is printed over, named by its marker's `userData.on`.
  - A build with no ladder (the cardboard box), or a damaged version, shows the count read only.
- **What moves the model.** A variant, a state or a slider rebuilds it at once through its probe: every probe's `build()` takes `sizes` ({name: mm}). Each step builds a fresh model, and the camera holds still. Picks and switches go too, holding only what changed: `picks` ({pick: option}) and `switches` ({switch: true/false}). A few options change nothing yet where the probe never modeled them. Where no probe builds the object, the sliders are faint and off.
- A variant can fix one of its object's picks to one choice (the template; the probes keep it whatever is sent): the others are faint and not clickable, and pointing says *Fixed by the Belgian 750 ml variant*. A pick chosen on another variant is kept and comes back there. A choice or switch the variant drops with `without` isn't shown. Texture's finish does the same.
- **Where the facts come from.** Each spec's file in `specs/` carries its facts block (format 7). A spec without one falls back to its probe's `spec.json`, and pointing at Shape's heading says so. The probes build from their own copies, so a size or variant only the spec has shows but doesn't change the model.
- **What a variant goes without** (format 7): `without` can name a damage it can't take or one choice of a pick. That damage is hidden in Version and the lineup, and choosing the variant on it goes back to *Whole*. That choice isn't offered in Shape, and the next is the default.

**Texture** (`js/texture.js`) shows the object's look from the texture fields in map part 6 (proposed).

- *Tints*: each zone with a choice of colors as a row of dots, default first, the chosen one ringed and named. Zones with one color are one line of facts (*Trim chrome · Knobs black*). A color with no swatch yet stays as words; the swatches are placeholders. A variant may set its own colors for some zones (`tints` inside the variant). A tint chosen is kept per object, so it holds from variant to variant and on the version pictures, while the variant shown offers it; otherwise that variant's default shows. *Back to default colors* puts them back.
- A choice recolors the model where the probe's build reads the spec's tints (`facts.tints` named in its code); elsewhere the row is faint and off. Tints go to the build as `tints` ({zone: color word}), only those changed, with the variant's own defaults where they differ, and also among the `picks`, except for a zone named like a pick (the range's cooktop). The export carries the same.
- *Finish*: the finish pick, chosen here only. *Wear*: one bar, off, reading *Not built yet*.
- *Textures*: the model's texture images in a row (40 px), each named with its size, and the size class's where it differs.
- *Label slots*: each label or decal the spec places, with its print area in mm at the sizes shown. Regions wait for named parts in the builds.

**Export** is one card with a row per thing to take, each one button with a line on what it gives and an icon where *Saved* or *Copied* shows. The downloads come first: *Model* (the file's name, and the version and sizes it holds), *Spec file* (the `.md`), *Spec for AI* (copies it) and *Preview spec* (opens it as text in the card). There is no link to edit the spec: the site won't let anyone edit one (the owner's rule); `editor.html` stays a local tool. An experiment's model has only its Model row, with where it comes from under the card.

- **The model's file** (`js/export.js`; *what an export holds*, map part 6, proposed): the model shown as one `.glb`, its parts by name, materials and PNG textures, made with three.js's glTF exporter (`vendor/.../addons/exporters/`, unchanged).
- The scene's `extras.setting` holds the object, the spec's draft, variant, state, damage and look, every size in mm, each pick, switch and tint, the dragged curves, what moved off the variant's own, and `triangleStep` (0 as built, always 0 when damaged).
- The name is `object_variant_state_damage_look` in lower case, leaving out a state not chosen and a first damage or look, plus a four-digit code when anything was moved: `beer-bottle_longneck-12-oz_snapped_572d.glb`. Other formats, and a whole set as a folder, wait until needed.
- The spec comes with the choices made here at the top.

**Text sizes.** Five, named at the top of `app.css`: the title, the tabs (16, the phone sheet's), a heading in a panel (16), anything you read or press (14) and small text (12). The exception is a name on a Version picture (10).

### On a phone

- **One app, two layouts.** Under 700 px wide, on a touch screen taller than wide, or a touch screen under 500 px high, `index.html` also loads `phone.css`, which only overrides `app.css`. `js/phone.js` holds the phone's script; the query is `phone` in `js/state.js` and in `index.html`'s `<link>`. `?phone` in the address forces the phone's layout. Steps still to come are in `backlog.md`.
- **A tablet held upright** gets the phone's layout (the owner's call): from 600 px wide, six, four and three pictures across. On its side it gets the computer's; the open object and its tab stay. On any window a picture is never wider than the gallery (`app.css`, `.tile-grid`).
- **A phone on its side** gets the phone's layout, six across. An open object's picture takes the left half, full height, and stays put, its tools beside it; the name and ✕ sit over the tabs on the right, which scroll under them. Turning the phone keeps the open object, its tab and its place.
- **The place**, at the top, says where you are: the group as a big word, the category in view under it in grey. New names slide in as the gallery scrolls. A tap opens the panel.
- **The panel of every group** is the computer's list and category links, moved by `js/phone.js` into a drawer from the left, 84% of the screen and at most 300 px. Turning the words moves the gallery live; a category glides there and closes the panel. It opens by a swipe right anywhere on the gallery (the edge swipe is the browser's back) or a tap on the place, and closes by a swipe left, a tap on the dimmed gallery, Esc or back (it adds a history step). No swipe while an object is open or while searching.
- **The search** is a magnifier at the place's right. A tap turns the top bar into the computer's search, on the group word's line, its ✕ in the magnifier's place; the ✕ or leaving it empty closes it. The matches by name stay hidden.
- **The filters** are an icon beside the magnifier (the owner's pick of `mockups/phone-filter.html`, B, 2026-12-23). It raises the computer's own word and lists, moved by `js/phone.js`, in a sheet over the lower 62% of the screen, so the gallery changes in sight as they are ticked; on its side the sheet takes the right half. Rows are 38 px high, for a finger, so the lists scroll. How many are on shows beside the icon. The icon again, a tap on the gallery, a pull down on the sheet or the phone's back closes it. Not while searching: the search has the top bar.
- **No headings in the gallery** while browsing: the place is its heading, and a small gap parts categories. Search results keep theirs.
- **Picture size by a pinch** on the gallery, a step at a time: three, two and one across, the same choice kept on a computer. The page never zooms.
- **Hidden for now:** day or night (it follows the phone) and the picture-size icon.
- **The model by touch** (anywhere touched): one finger turns, two pinch, a double tap goes back to the start. A single tap waits a moment before it picks a part.
- **The peek** is the whole screen. A phone has no tools beside the picture: no plus or icon column, the name doesn't open them, and `openFull` (`js/full-page.js`) does nothing, even from a link ending in `/open`.
- **Held upright, the model fills the screen and the sections sit in a sheet over it** (the owner's pick, after Apple Maps). The sheet is the page's colour, rounded with a handle bar and a faint shadow; its top row is the name, then the tab names and the tab.
  - It rests low, middle (where an object opens) or high (a quarter of the screen left for the model). A drag moves it; at its highest a drag scrolls the tab, and pulling down from the tab's top brings it down. It settles at the nearest height, a flick taking it on. A part picked brings a low sheet to the middle.
  - As it rises the model shrinks to stay in sight, and the tools ride above it. `js/phone.js` sets the picture's box for the sheet at its lowest and, as the sheet moves, only transforms: nothing is laid out or drawn again. Sizes and part names hide while it moves. An object rises from the bottom as it opens and goes back down as it closes.
  - The class that stops text being selected is only for a mouse and only on the peek, and whether the tab scrolls changes once the sheet has arrived, so the sheet stays under the finger.
  - As on a computer, the picture shows the tile's still while the sheet rises; the viewer starts once it has landed.
- **The picture's tools**: the info at the top left, its numbers opening down; a second ✕ at the top right, shown only here; riding the sheet, the surface at the left (a tap steps on) and the view and turning at the right. Sizes, outline and all versions are hidden. The texture row reads "texture 512 px" here, "512 px texture" on a computer.
- **Back and next**: arrows either side of the name in the sheet's top row step through the gallery's order, round within the group, as ← and → do on a computer; a swipe sideways on the name does the same. The tab names follow the object (a pack model has *About* and *Export* only) and are 16 px. A long name shrinks to three quarters at most, then is cut. On its side the peek has no arrows.
- **To close:** the ✕, or pull or flick the sheet down past its lowest height: the object goes down through its ✕, so the history agrees. On its side, swipe down on the name or at the tabs' top (on the picture a drag turns the model); the peek follows the finger, and past a quarter of the screen, or a flick, it closes, else it springs back.

### Experiment models

The experiments' models show beside the library's objects so the owner can review them: spec-weight (`experiments/spec-weight/`), scout (`experiments/scout/`), cup detail (`experiments/cup-detail/`) and the owner's Trailer Park Simulator pack (`pack/`).

- **Where they show** (`js/catalog.js`): in their object's own category, with no group of their own (the owner's choice). An object shows the owner's pick: a scout model, the cup's ladder, a pack file, or the pack's code where nothing else shows. An object no pick ruled on shows its scout model all the same, the latest take where it has several (2026-12-26, the owner's ask: every model is taken as approved, and the picks only choose between takes); About calls it *the library's model*, not the owner's pick. Every other model, an older take among them, is a tile just after it, named for its level: *Drink can (bare prompt)*, *Office chair take 2 (scout)*, *Juice box (imported)*, *Traffic cone (imported 2)*. A model its object already shows has no tile, nor has a built-to-spec model, since the object shows its probe.
- **Levels**: *Bare prompt*, *Scout*, *Cup detail*, *Built to spec* (the probes' models from the full specs) and *Imported*, every model from the Trailer Park Simulator however it came (the pack's card, files and code). About says how each came.
- **Review**, a last group, shows only while it holds something: *No object yet*, the models whose object the library's list doesn't have. Until 2026-12-26 it also held *Duplicates* and *Not picked yet*, 427 of the 819 models; they now sit in their categories.
- The scout's *claw hammer*, *work glove*, *TV remote* and *table fan* go to the library's hammer, glove, remote control and desk fan. Its *snagged plastic shopping bag* is a state, not an object, so it is a tile beside the plastic shopping bag.
- **The pack's files** (CC0) are copied unchanged into `pack/`, named by the library's objects; `pack/index.json` lists them, their measurements and sources, and picks which show on library objects that show nothing else (a scout pick comes first). Pieces already among the card's models are left out. A model with several files has them as looks, and only then shows Version. Export hands over the chosen file as it is. Over-budget models show as they are.
- **The pack's code**: `pack/trailer-park/` holds the game's asset export, unchanged: 88 models as three.js code (`code/`), `manifest.json`, `README.md` and `WEATHERING.md` (not used here). `pack/trailer-park/objects.json` names each one's library object; those already here as files are left out. Each is its object's model where nothing else shows, or else a tile just after it, so a new scout pick moves it beside the pick on its own. Each is built in the page (`js/models.js`, laid down where the piece says `side`). Export hands over the build shown.
- **Copies of the pack's code.** Most pieces pick their shape, colors or damage by chance as they build (the toy dinosaur's four bodies and three colors, the chicken bone with or without meat). So each builds with `Math.random` giving a seed's numbers, and comes out the same every time: in its saved thumbnail, the peek, its tools and Export (`packBuild` in `js/models.js`). `objects.json` gives each piece its `copies`, up to eight seeds that came out different when seeds 1 to 300 were built and compared (2026-12-09); a piece whose builds differ only by speckles or small wobbles has one. The first copy is the thumbnail. With more than one, Version shows them as *Copies*, a still each, built when the section opens, and Export names the copy (`toy-dinosaur_copy-3.glb`). About counts them.
  - Nothing is built ahead of time: a copy builds when it is shown, as before. Pieces build one at a time; the pieces' shared code (`props/wear.js`, `props/common.js`), which rolls too as it is read in, is read first on its own seed, and each piece's file on a seed from its name, so a copy comes out the same whichever piece opened first. Each build's three.js names are made new after it, from the browser's own numbers, since three.js keeps some shadow materials by name.
  - The thumbnails are named for the first copy (`toy-dinosaur_copy-1.webp`), and `thumbnails.mjs` makes one again when its seed changes.
- **Cup detail**: one generator, `model.js`, whose `build(rung)` makes the paper cup at four rungs (76, 116, 212 and 284 triangles), sharing one 512 px texture set. It shows as the library's *Paper cup* at rung 3, with Shape holding only *Triangles*: a probe's ladder slider, a step per rung, judged against the small class's 100 to 300. About and Export follow the rung (`paper-cup_rung-2.glb`). Read from `results/cup.json` and `model.js` (`js/experiments.js`, `cupLadder`; `js/models.js`, `rungSteps`). A slider draws into the copy of its section in view, since a phone's sheet and the tools' panel can each hold one.
- **Baselines** (2026-12-24, the owner's ask): `experiments/baseline/` holds a lowest-triangle version of 101 models that still looks as detailed. Where an object has both, *Detailed* and *Baseline* stand at the foot of its picture with their triangles, and a click swaps them with the camera still (`js/baseline.js`). The detailed model shows first on every visit; the choice then stays from object to object. Info, About and Export follow the one shown (`lawn-chair_classic_baseline.glb`); tiles and the lineup stay detailed.
  - A scout model carries its own. A spec's object has one for a single version, whole, at the standard sizes and colors; on any other, *Baseline* is faint and says which version it is for.
  - The eight built low from the start have no detailed model, so the baseline is their object's model, with no switch. The milk carton has none: its probe is already the baseline.
  - The list is `experiments/baseline/results/baselines.json`, written by `node experiments/baseline/tools/list.mjs` after a baseline is accepted. Online since 2026-12-24 (the owner's go-ahead): the Pages workflow copies it and each listed model's code; without it no switch shows.
- **Where each model comes from** (the owner's choice, to keep the site light on a phone): *Bare prompt* is built in the page from `bare/<object>/model.js`, whose `make()` returns the model with a canvas-drawn texture, loaded the first time it is needed; *Scout* the same, from `experiments/scout/<object>/model.js`. The card's imported models are files, `models/card/<object>.glb`; the experiment's rules keep the pack's code for them out of this repo. *Built to spec* is the probe's own model, at the variant and state in `results/full.json`, whole.
- **Read-only.** `js/experiments.js` reads the experiments' results, `sheets/ratings.json` and the scout's `picks.json`; `js/models.js` reads the model code, GLBs or probe. Nothing in the experiments, `docs/objects.md` or the catalog data is written. Locally `serve.mjs` serves `experiments/` as it is, so a rerun shows on the next reload. Online, the Pages workflow copies only the files the page needs into `library/experiments/` (spec-weight's card GLBs are the only experiment models in git, on the owner's go-ahead; `.gitignore` keeps the rest local). From a plain server on this folder alone, the experiment models don't show.
- **Pictures.** The gallery shows their saved thumbnails, so it builds and fetches none of them; a model is built when its object opens, lit and framed like any other. Where none is saved (a new scout model, locally), a tile's model is built only within half a screen of view (`js/tile-pictures.js`), two at a time, as a "once" model in the viewer: built for its still, freed, built again when opened.
- **Panels**: *About* (level, triangles, size, textures, the owner's ratings, the builder's notes for bare models, and links to the same object at other levels) and *Export*, a GLB of the model shown with which model it is inside, or an imported file as it is.
- **Code.** `js/experiments.js` (loading, and the stand-in spec), `js/about.js`, `js/models.js` (`experimentModel`), `js/viewer.js` (the "once" models), `js/tile-pictures.js`, and short hooks in `catalog.js` (placing models and the Review group, after a top-level `await`), `specs.js`, `export.js`, `object.js` and `full-page.js`.

### Objects with and without a spec

- An object with a spec file shows that spec, read from the file by `build.py`, and has a dot on its picture.
- The other objects show a template of every part of a spec, in faint words saying what each part will hold. Copy and download are off for them.

### Loading and moving

Measure with `measure.mjs`, the same way each time, so a change can be compared with what was there before:

```bash
node library/browser/measure.mjs
```

- It needs the site served (`serve.mjs`) and a Chrome. In a headless Chrome it prints, for loading, the files by kind, the first draw, the long tasks and any tile whose picture was built from a model; for the peek and its tools opening and closing on a computer four times slower, the late frames, what the browser spent its time on, and when each came after the click (late mid-move is a skip; after landing, a short wait).
- `--load` or `--moving` runs half. An address after it measures another copy, such as the published site, `https://objk.dev/Pixel-Trash/library/`.
- Numbers vary a little between runs, and tiles change as experiments add models: compare runs made on the same files.
- Check movement with `measure.mjs` or a headless Chrome, never the app's Browser pane, which pauses animations while hidden.
- A late frame about 1.1 s after an address change, whose trace shows `AIPageContentAgent`, is Chrome's own reading of the page, not the site.

What the site does to load light and move smoothly:

- **The gallery loads no 3D code.** three.js and a probe's files load when the first object opens. The Filter panel's *Model* count comes from `probes/index.json`, not from building models.
- **Tiles with no possible model are not watched** for nearing the screen.
- **Saved thumbnails, sized to the tile.** A gallery tile shows its saved thumbnail (`thumbs/`, made by `thumbnails.mjs`). The smallest tiles (gallery and search results at Small) show the 256 px copy in `thumbs/256/`, which `thumbnails.mjs` makes from the 512 px one and marks in `thumbs/index.json`. Medium and Large show the 512 px one; changing the size swaps them (`js/tile-pictures.js`).
- **Categories drawn only near the screen** (`content-visibility` in `app.css`). One out of sight is an empty box of the height `js/gallery.js` works out for it (`sizeSections`) from its tile count and a drawn category's columns and row height, again at every change of width or picture size and when the fonts arrive. While tiles glide, categories near the screen are drawn in full (class `drawn`) so nothing gliding is cut off.
- **Nothing heavy mid-move.** The peek's picture shows the clicked tile's still while the panel slides in; the 3D viewer starts once it has landed. Stills wait for moves to end.
- **The site's own fonts**, in `fonts/`: Inter, Inter Tight and JetBrains Mono, one variable file per alphabet (latin, latin-ext), their SIL Open Font License files beside them, declared at the top of `app.css`. `index.html` preloads the two latin files. No font service is reached.
- **Modules preloaded.** `index.html` lists every module the page starts with as `<link rel="modulepreload">`: all that `js/main.js` imports, not `js/viewer.js`. A new module must be added there too, or it loads later.
- **Small three.js files**: `vendor/three-0.187.0/three.core.min.js` and `three.module.min.js`, made once from the originals beside them with esbuild (`esbuild <file> --minify --format=esm --legal-comments=inline`, then the module's import of `./three.core.js` pointed at `./three.core.min.js`). The import map sends every way of asking for three.js to them, so there is one copy. Upgrading three.js means making them again.
- **Specs read when needed.** The page starts with `js/specs-index.js` (which objects have a spec, their other names, a short hash) and reads each spec from `specs/<object id>.json` when its object is about to open (`js/specs.js`, `loadSpec`). Opening waits for it; a tile pointed at and the next and previous objects are read ahead. `build.py` (the specs lane's) writes both.
- **Caching.** The page's own reads don't ask the browser to skip its cache. `serve.mjs` sends no-store itself, so a rebuilt probe shows on reload; online, the published site lets the browser keep files for ten minutes.

`review-2026-12-09.md` has the measurements, piece by piece.
