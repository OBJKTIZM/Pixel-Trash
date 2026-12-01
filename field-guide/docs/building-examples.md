# Building Field Guide demos

Each card in `site/strategies.js` gets one live example. The card says what it should show: the last entry in its row. The cards inform users and modelers, and what the owner learns from them informs the catalog's specs.

## What makes a good example
- **One idea.** It shows exactly what the card's one-line description claims, by comparing things or letting you change one thing.
- **You can see it.** If the difference can't be seen in the screenshot, the example has failed. Change the angle, scale, lighting, material or values until it can.
- **It informs.** This is a live index of low-poly modeling strategies for users and modelers, not a course. `intro` says what is on screen in one or two sentences. `about` explains the concept in two to four sentences: what it is, why it matters, and what the demo shows. State only what is generally true or shown in the demo. No questions, tasks or instructions to try things, and nothing to type. How it is measured, limits and made-up parts go in `notes` and `sample`.
- **Real numbers only.** Anything shown as a measurement is computed from what is on screen. Anything made up carries a visible "Sample data" label (`<span class="pt-sample">Sample data</span>`). Never imply that something ran which didn't (an engine import, a CI build, a photo, a person's answer).
- **Limits are stated** on the card when they affect what you see.
- Style: realistic, game-ready low poly. Not pixel art, voxels or toy-like blocks. Brands are always invented, never a real or near-real name.
- Plain, short, sentence-case wording. No exclamation marks, no filler, no em dashes.

## Two kinds of demo
- **Converted** (the way forward): `site/demos/<id>/demo.js` declares what the demo has. The frame decides where it goes. A page uses `demo.js` as soon as it exists and `build-pages` has run.
- **Old**: `site/examples/<id>.js`, with shared code in `site/examples/lib/`. Runs its old insides in the frame until it is converted. See `docs/build-plan.md`.

## A converted demo
`site/app/declared.js` lists everything a demo can declare, `site/app/tools.js` the four kinds of tool, and `site/app/viewer.js` what a window can have. Start from `site/demos/trash-builder/demo.js` (tools and numbers), `generators-not-one-offs` (a table) or `spec-is-the-source-of-truth` (a spec).

```js
export default {
  title: "Card title", intro: "What is on screen.", about: "What the concept is, why it matters, and what the demo shows.",
  tools: [{ key: "crush", label: "Crush", type: "slider", min: 0, max: 1, step: 0.05, value: 0.3 }],
  views: (s) => [{ label: "The can", object: build(s) }],
  numbers: (s, [v]) => [["Triangles", "..."]],
};
```

For any other layout, or for windows the demo draws itself, give `start` instead of `views`. It returns parts for its layout:

```js
async start(state, kit) {
  return { groups: [{ title: "Before", windows: [{ label: "Can", draw: (canvas, look) => view.draw(canvas, look) }] }], look: { yaw: 0.5, pitch: 0.3 }, update(key) { /* a tool changed */ } };
}
```

| Layout | File | Pilot to copy |
|---|---|---|
| Views, drawn | `layouts/views.js` | (rows, with one group) |
| Rows | `layouts/rows.js` | `texel-density-standard` |
| Views and maps | `layouts/maps.js` | `trim-sheets-and-atlases` |
| View and spec | `declared.js` (`spec`) | `spec-inheritance` |
| Picker | `layouts/picker.js` | `automated-gates` |
| Scene | `layouts/scene.js` | `showcase-scene` |
| Data | `layouts/data.js` | `cost-tracking` |
| Page | `layouts/page.js` | `catalog-cards` |
| Steps | `layouts/steps.js` | `ci-builds` |

Each layout's first lines say what it takes. `site/app/windows.js` explains windows. Which layout a demo uses is set in `site/app/layouts.js`.

- Anything you leave out goes in `docs/dropped.md`.
- Say what the demo has, never where it goes: no page styles, no fixed sizes.
- Build fresh objects on every call. The viewer disposes them.
- Tools are sliders, choices, switches and actions. No typing. Keep to ten or fewer.
- Wireframe, Spin, zoom, turning and enlarging come with the viewer. Spin starts off.
- Motion goes in a window's `setup().animate`. The viewer adds a Motion switch, and stops it when the page is hidden.
- No fonts, downloads, web searches or online services. Other three.js add-ons are copied unchanged from the `three` 0.187.0 npm package (`examples/jsm/`) into `site/vendor/three-0.187.0/addons/`.

## The look
The owner chose this on 2026-12-01. Image first, then a plain title, then a little quiet text.
- Nothing is bold. Use `--ink` for what matters and `--faint` for the rest. No pills: text buttons are plain and the active one is underlined (`lesson.css` does this). Pass and fail are colored words.
- Pictures are rounded tiles with the caption under them, not inside a box. Groups of text (`.pt-card`) get a thin line on top, not a box.
- Make windows tall. Where rows are compared, all rows should fit on one screen. Tools belong in the panel, where they are always visible.
- The exceptions are things a demo is about: collector cards, posters, the phone in Phone triage, the pipeline steps.

## Models
- `assets/test/` (shared set, see `docs/test-assets.md`): `loadTestModel("a-drinks-can")` and so on. Prefer these.
- `assets/extra/` for subjects not in the set: `loadModel(new URL("../../assets/extra/tyre.glb", import.meta.url).href)`.
- Otherwise build the shape in code at real size in metres, Y up, base at the bottom. `site/shapes.js` has a can and a box.
- Finished helpers you may import but not edit: `lib/pilota-can.js` (believable drinks cans, fish tins and food tins from parameters, with seeded dents and crush), `lib/pilotb-booth.js` (studio lighting, backdrops, shadows, noise, draggable tiles with one shared renderer), `lib/b04-items.js` and `lib/b04-parts.js` (bottle, sandwich pack, carrier bag, sprayer, caps and other parts), `lib/b09-kit.js` (ground patches and small shared pieces), `lib/b09-newspaper.js`, `lib/b07-*.js` (ray-cast baking in workers, paint and prop builders), `lib/b05-*.js` (spec and bottle generators), `lib/b08-*.js` (trim sheet props such as pallet, crate and bench, bucket, label art), `lib/b10-*.js` (shards, chip bag, damage), `lib/b11-*.js` (era cans, ground materials, litter, LODs), `lib/b06-*.js`. Read their exports first.
- There are no normal maps or high poly sources: make what you need in code and say so on the card.

## Checking your work
1. `node tools/build-pages.mjs` if the demo is new.
2. `node tools/make-pictures.mjs` draws the card pictures of demos that changed. Look at them.
3. `node tools/check.mjs --shots <folder> <id>` opens the page, uses every tool, zooms, toggles the panels, and looks for errors, shifting, drawing at rest and typing boxes, on a desktop and a phone. Look at its screenshots too: `<id>`, `<id>-used` (after every tool) and `<id>-phone`.

`tools/check-example.mjs` tested the first version of the site, and no longer works.
