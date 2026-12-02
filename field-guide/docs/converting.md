# Converting a demo

All demos were converted by 2026-12-02 and the old files removed; this records how it was done. It turned an old demo, `site/examples/<id>.js`, into a declaration, `site/demos/<id>/demo.js`, that says what it has and never where it goes. Read `building-examples.md` first, then the top comments of `site/app/declared.js`, `tools.js`, `windows.js`, `viewer.js` and the layout file, then the pilot for that layout (listed in `building-examples.md`). Compare the pilot's `demo.js` with its old file in `site/examples/`: that difference is the job.

## Rules
1. **Same subject, same claims, same numbers.** Keep the old title exactly. Keep intro (two sentences at most) and turn `look` into `about` (see `building-examples.md`). Method and limits go in `notes`. Anything made up must stay labeled, in `sample`.
2. **Every tool goes in the panel** (`tools`): slider, choice, switch, action. Ten or fewer. No typing boxes, menus or number fields: use sliders and choices. Buttons inside the picture are only for picking a thing in the picture or a list the layout draws.
3. **No page layout in the demo**: no grids, no heights, no fonts, no `pt-` classes, no styles for text. The layout does it. Only the Page layout, or a thing drawn as a picture (a mock card, a browser window), may have CSS, with every selector starting with a class of its own.
4. **Windows fill the space.** Give windows `draw(canvas, look)` (booth) or models (`views`). Delete `renderStill`, `mountCard`, card pictures, spin, wireframe, turning, zoom, resize watching and captions: the frame has them. Spin and motion start off, unless the motion is the subject.
   A window drawn in 2D (a chart, a texture) leaves its background clear, so the tile color shows, and takes its text and line colors from the page (`getComputedStyle(canvas).color`, or light-dark pairs), so it works in light and dark.
5. **Tables and long facts**: up to about eight short lines in `numbers`, a bigger table in `table` (it sits behind a Numbers switch).
6. **Nothing runs at rest.** No timers or loops unless something is moving, and stop when the page is hidden.
7. Import shared code from `../../app/` (`engine.js` for loading models and renderers, `booth.js`, `windows.js`) and `../../examples/lib/`. (The old `examples/<id>.js`, `viewer.js` and `lesson.js` in `site/` were removed on 2026-12-02.)
8. Copy helper functions you need from the old file as they are. Don't rewrite geometry, paint, measuring or baking code.
9. Write only `site/demos/<id>/demo.js` for your demos. Don't edit anything in `site/app/`, `site/examples/`, `tools/`, `docs/` or another demo. If a layout or tool can't do what a demo needs, do the closest thing it can, and say so in your report.
10. No commits, downloads, web searches or other online services. Don't delete files.

## Picking the layout
The layout is set in `site/app/layouts.js`. If another fits clearly better, put `layout: "rows"` (or the other) in the demo, and say why; it is moved into `layouts.js` after review, so there is one list. With `views` and models, use `views(state)`. With windows the demo draws, use `start`.

## Checking
```
node tools/build-pages.mjs
node tools/check.mjs --parts 1 --shots <your folder> <id> ...
```
All must pass, with no typing boxes, nothing drawn at rest and no scrolling where the layout allows it. Then look at your screenshots: `<id>.png`, `<id>-used.png` (after every tool) and `<id>-phone.png`. Compare with the old one: is the thing the demo is about at least as easy to see? Is anything cut off, tiny, empty, overlapping or garbled? Fix and repeat. Report honestly.

## Report
For each demo: layout used, what you dropped or changed and why (one line each), what you couldn't do, and what you checked. Under 250 words in all.
