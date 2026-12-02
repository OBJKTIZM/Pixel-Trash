# Build plan: the Field Guide as a platform

Agreed on 2026-12-01. Phases 1 to 3 are built: all 98 demos are converted. Dropped features are listed in `dropped.md`. On 2026-12-02 the owner accepted all nine layouts and kept everything dropped, and the old files were removed (phase 4).

## Goals
- A layout change means editing one file, plus a few custom demos, even at 200 demos.
- The gallery runs no 3D. Only the open demo does, and it rests when nothing moves.
- Minimal interface: section bar, tool panel, picture, X. Sliders instead of typing. Zoom everywhere. Spin off.
- Works as plain files on any web host. No framework and nothing to install.

## The pieces
| Piece | Job | Changes it makes everywhere |
|---|---|---|
| `strategies.js` | The list: title, line, group, layout | Names, order, sections |
| Frame (`shell.js`, `shell.css`, `rail.js`) | Section bar, tool panel, title, X | Where anything sits |
| Tools | Slider, choice, switch, action | How a tool looks and behaves |
| Viewer (`viewer.js`, `zoom.js`) | All 3D windows: zoom, turn, enlarge, rest | Anything about 3D windows |
| 9 layouts, one file each | What fills the middle | One kind of page |
| A demo file | Says what it has, never where it goes | One demo |

Each demo gets its own page and link, such as `/demos/decals/`, made by a script from one template. Changing the template rebuilds all of them in seconds. Each page carries its own title, description and picture, for sharing and search.

### What a demo file holds
Title, intro, about, tools, views, and optionally numbers, table, spec, maps or rows. `site/demos/trash-builder/demo.js` is a working example. If a demo needs something no layout has, it can supply its own middle part, and still gets the frame, tools and zoom.

## Where the 98 demos stand
| Layout | Total | Works already | Rebuilt | To convert |
|---|---|---|---|---|
| Views | 46 | 19 | 2 | 25 |
| Rows | 12 | | | 12 |
| Picker | 8 | | | 8 |
| Views and maps | 7 | | | 7 |
| View and spec | 7 | | 1 | 6 |
| Scene | 7 | | | 7 |
| Data | 5 | | | 5 |
| Page | 3 | | | 3 |
| Steps | 3 | | | 3 |
| **All** | **98** | **19** | **3** | **76** |

Until a demo is converted it keeps running its old insides in the new frame, as it does in the mock-up. So the site works at every step.

## Phases
Each ends with something to look at, and a stop for the owner.

### 1. Foundation
The mock-up becomes the real site: frame, section bar, tools, viewer, zoom, search, theme.
- Real pages per demo, made by `tools/build-pages.mjs`.
- `tools/make-pictures.mjs` draws card pictures, dark and light, only for demos that changed.
- "Got it" marks: dropped.
- The checker learns the new pages, and gains tests for zoom, shifting elements, resting CPU and typing boxes.
- The old site stays at its own address until phase 1 is accepted.

Done when: all 98 open in the new frame and pass the new check, the gallery runs no 3D, and 12 demos from different layouts measure near 0% CPU at rest, leaving out those that must move.

### 2. Layouts, one pilot each
Build the other seven layouts with one demo each, chosen to be the hardest fair example:

| Layout | Pilot | Why |
|---|---|---|
| Rows | Texel density standard | Two labeled rows, shared scale |
| Views and maps | Trim sheets and atlases | Picking links 3D and flat |
| Picker | Automated gates | Many items, details, a chart |
| Scene | Showcase scene | Walking around, not turning |
| Data | Cost tracking | 18 typing boxes to replace |
| Page | Catalog cards | Its own design on purpose |
| Steps | CI builds | Order and results |

Finish View and spec with Spec inheritance (10 typing boxes).

Done when: the owner has picked what to change in each layout, since a fix here costs one file.

### 3. Convert the rest, layout by layout
Order, by how many each one fixes: Views (25), Rows (11), Picker (7), Scene (6), Views and maps (6), View and spec (5), Data (4), Page (2), Steps (2). With the 8 pilots, that is all 76.

Agents do this in batches of 3 to 5 demos, at most 3 at a time, and I check screenshots before each batch is accepted. For every demo:
- Keep what it teaches. Anything dropped goes on a list for the owner, with the reason.
- Merge the ten or so helper kits into one set as they are touched.
- No typing.
- Delete the old version only after its layout is accepted.

### 4. Finish and publish
- Remove the old frame, old kits and old checker parts. **Done 2026-12-02**: the 98 old demo modules, `old.html`, the first version's `lesson.js`, `viewer.js` and `examples.js`, and the old-site checker are gone (still in git history). Card pictures drawn from the old modules are kept as files; `make-pictures` only draws missing ones or ones asked for.
- Phones, real trackpads, Safari and Firefox, keyboard and screen reader. Phone and tablet sizes checked in headless Chrome on 2026-12-02; a real phone, other browsers and assistive tech are still to do.
- Smaller downloads: one shared set of 3D code, compressed pictures, long-lived caching.
- Choose a home and put it online. **Done**: published on GitHub Pages; the custom domain is being switched.

### 5. Design pass (later)
The owner is happy with the site as it is. A later pass can refine the look. Notes so far:
- On phones the tools sheet covers about a third of the screen and can sit over the 3D.
- Card pictures are frozen files. Redrawing one by cropping its page gives a busier picture than the composed ones, so a card design that comes from the demo itself would help.
- `site/examples/lib/` holds shared code that new demos use; moving it under `site/app/` would finish the rename.
- `compat-lesson.js` now only holds `make()`, and `lesson.css` still styles some demos.

## Risks
- **Losing features while simplifying.** Two of the three rebuilt demos lost some. Handled by the dropped list and by keeping old versions until accepted.
- **The zoom shortcut.** The mock-up adds zoom by standing in for two shared files. Phase 1 makes that permanent.
- **Constant motion.** Wind mask and Turntable thumbnails use 32–59% CPU while open. They should pause when out of view, with a play switch.
- **Uneven layouts.** Seven windows of very different shapes still arrange badly (Triangle budgets).
- **Opening files directly.** The new gallery needs a server, so double-clicking the file no longer works.
- **The last full check was never finished** (74 passed, 1 failed under load). Phase 1's new check replaces it.

## Cost
Phases 1 and 2 are mostly my own work in this session. Phase 3 is the big one. As a guide, building 94 demos overnight used about 10% of a week's allowance; converting 76 is smaller per demo but includes review, so I'd expect something in that range. I'd report usage after the first batch and stop if it runs high.

## Decisions for the owner
1. **First commit.** The repository has none, so there is no way back from a mistake. I'd commit only the `pixeltrash` folder before phase 1.
2. **Title:** on top (my pick) or in the panel.
3. **"Got it" marks:** dropped. It is an index, not a course.
4. **Text at the bottom of the panel:** decided: it explains the concept, with method and limits under it.
5. **Name and mark:** the P is a placeholder.
