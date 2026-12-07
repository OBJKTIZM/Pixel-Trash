# Probes

A probe tests one of the library's specs by building throwaway models from it. It reports what the spec doesn't say. Probes are tests, not the library's models: only the owner decides when real models get built.

## Rules

- Build only from the spec, the [shared lists](../../library/docs/shared-lists.md), the [builder notes](../../library/docs/builder-notes.md) (written for the model builder: triangle steps, naming and markers, texture layout, damage, measuring and checks) and part 6 of the [map](../../library/docs/map.md) (outline points). Also read what the spec names: its recipe page (the `recipe` line), and any other spec it points to, such as the bottle cap for a sealed bottle. A real builder would read them too (agreed with the owner 2026-12-04). No other sources: not the spec's `-reference.md` file, no outside knowledge of the object, and not even the Field Guide's own helpers, since those were made from other sources.
- The report lists every page read beyond the spec, shared lists, builder notes and map. A guess that one of them settles isn't a guess.
- Where the spec doesn't say enough, make the smallest guess and log it. Each guess is numbered in the report and marked in the code (`// guess 3`).
- Report spec gaps. Never edit the library: its sessions move the suggestions.
- Models are remade by the code. Only the code, the report, the measurements and a few screenshots are kept.

## Files

```
probes/
  tools/
    read-spec.mjs   reads a spec's facts block into <object>/spec.json, with its commit and the size class from the library's check
    probe.html      the page that builds, measures and draws an object's models
    probe.js        shared building and measuring code for that page
    run.mjs         opens the page in headless Chrome, saves results.json and the shots
  <object>/
    build.js        makes the models, only from spec.json
    spec.json       made by read-spec.mjs
    results.json    made by run.mjs: every measurement
    report.md       the probe report
    shots/          screenshots
```

## Running a probe

From the repo root:

```
node field-guide/probes/tools/read-spec.mjs drink-can
node field-guide/probes/tools/run.mjs drink-can
```

To look at the models, run `node field-guide/tools/serve.mjs` and open `http://localhost:4173/probes/tools/probe.html?object=drink-can`.

## Writing a build.js

Each object's `build.js` is a module the probe page loads. `drink-can/build.js` is a worked example. It exports:

| Export | What it is |
|---|---|
| `damages` | A list of the damage names this probe builds, usually one: `["crushed from the side"]` |
| `showcase` | Optional. The variants worth their own hero and top shots, when there are many. The sheets show every variant anyway. |
| `ladder` | Optional. The triangle steps this build can take, in the builder notes' order ("Triangle steps"): `{ down: [...], up: [...] }`, each step `{ rule, what, set }`. See [steps.md](steps.md). |
| `brokenSpot` | Optional. The texture layout's spot for broken edges, `[u0, v0, u1, v1]`. Damage may use it (builder notes, "Damage"), so the layout check counts it apart. |
| `build(spec, { variant, state, damage, sizes, picks, switches, curves, step, skip })` | Makes one model. `spec` is `spec.json`. The rest are optional and hold only what changed, as the library browser's Shape panel and the range tests send them: `sizes` in mm (shares too), `picks` as `{name: option}` in the spec's own words (`{"lid design": "teardrop opening"}`), `switches` as `{name: true or false}` with the name before the first comma (`{"tape": false}`), `curves` as `{point id: {out, up}}` for a spun profile's curve middles (see [points.md](points.md)), `step` as a whole number: 0 builds as the probe does, -1 one step down the ladder, +1 one up. `skip` lists the up steps passed over because they would pass the top of the range (1 for the first up step); `triangleSteps` gives each step its own. A build passes both straight to `detailAt`. |
| `measure(model)` | Measures the model back from its mesh: `{ "size name": { value, part } }` in mm, or `{ corners, flats }` for a diameter on a polygon. A hole is measured at its flats (builder notes, "Measuring"): add `at: "flats"`. |
| `fits(spec, sizes)` | Optional. Given some sizes (one corner of the ranges, or one size at one end), returns a list of problems in words, such as "no room for a neck". It is empty if the parts fit. |

`build` returns `{ group, canvas, texSize, material, sizes, named, frontUV, frontMesh }`:
- `group` is a three.js group of named meshes, in metres, with the base at y = 0 and the front facing +Z.
- `canvas` and `texSize` are the one texture and its size.
- `sizes` are the sizes the model should have, in mm, usually straight from `resolve`.
- `named` lists every place the code had to know a variant by its name rather than its facts. Each entry fails "variants from sizes alone".
- `frontUV` is the texture point that marks the front, and `frontMesh` is the mesh that holds it.

`resolve(facts, variant, sizes, { picks, switches })` from `probe.js` works out one variant from the object and the variant's own block (spec format 3 and later, where a variant can change anything), with the choices given on top:
- A size given replaces the variant's, and any share it had; shares of it follow it, so a smaller body diameter shrinks the foot with it.
- A pick given replaces the variant's pick.
- A switch given as false is taken off; as true, it is put on.

A variant that fixes a pick (template, Variants) offers no other choice: `resolve` keeps the variant's choice whatever is given, refuses a choice the variant drops with `without`, and lists the fixed ones in `fixedPicks`. `optionsFor(facts, variant, name)` gives the options a variant offers.

Pass the build's `sizes`, `picks` and `switches` straight to `resolve`, then read every choice from what it returns. A pick nobody set is missing from `picks`: the build falls back to its own default and logs that as a guess. `optionsOf(facts, name)` splits a pick's options at commas and "or". It returns:
- `sizes`, in mm, with ratios worked out;
- `material` and `era`;
- `loose`, `fixed` and `switches`: part names, with the variant's additions and its `without` taken out, and switches given applied;
- `states`: the variant's own list from `each variant`, or the object's;
- `picks`: plain words the variant sets, like `shoulder: rounded`, with any picks given;
- `defs`: each size's definition after the variant's changes.

Read a variant's differences from these, not from its name. Where the spec leaves a choice to the prose, the code may still need the name: add it to `named` and log the guess.

`probe.js` also has helpers for building:
- `spin`: a spun profile, for round things.
- `flat`: a flat shape, with optional walls.
- `finish`: welds and smooths the geometry.
- `canvasTexture`, `upright`: draw the texture and its text.
- `points`, `box`: for measuring.
- `point`, `pathPoints`, `curveMiddle`, `curveOf`, `curveAt`: mark the points a drag may move in `group.userData.points` (map part 6). `curveAt` places a curve's middle ring from a drag's setting or the build's own place, and stops a drag at about 0.8 out (`CURVE_OUT`). `pointSizes(build, spec, options)` finds which size moves each one. See [points.md](points.md).
- `detailAt`, `smoother`, `marker`, `triangleSteps`, `stepFor`: triangle steps. A build reads its settings for a step with `detailAt(ladder, step)`; a piece moved into the texture leaves a `marker(name, at, on)` with its name and the part it is printed over. `triangleSteps` builds every step and counts it, marking each under or over the range. Going up, it skips a step that would pass the top and still tries the smaller ones after it, giving each step the `skip` to build it with. `stepFor` picks the step nearest a triangle target, never one over the top. See [steps.md](steps.md).
- `nameParts(group, partOf)`: gives each mesh its spec name, `userData.part`, by the builder notes' "Naming and markers". Repeats are numbered from the front left, and the group's `userData.parts` lists the names. Each `build()` calls it last, with a small map from its mesh names to the spec's words. See [named-parts.md](named-parts.md).

Write a new helper into the object's own `build.js`. A tool change goes in the report as a suggestion.

## The checks

Each check gives **pass**, **fail**, or **can't tell** (the spec doesn't say enough to judge).

| Check | How it is measured |
|---|---|
| Triangles | Counted in every model, against the size class range. The range's bottom is a guide: a model under it passes, marked `under` (shared lists, 2026-12-06). Damaged models may use twice the top. A closure (a cap, cork, foil, wax, or a bag's tie or knot) counts apart, up to a tiny object's top (shared lists, 2026-12-06): the build marks its meshes with `userData.closure`. |
| Texture | The texture size the build asks for, against the class; one texture set. |
| Sizes within 1 mm | Each size measured from the mesh, against the spec's value for that variant. |
| Pivot and orientation | Base at y = 0, centered on x and z, front facing +Z. An object that overhangs its feet (map part 3, "At rest") sets `group.userData.pivot = "ground"`: it is centered on what touches the ground. |
| One material | Materials counted across the model. Glass may add one. |
| Readable | Drawn at the hero angle, at the judging distance and at 10 m. Judged by eye; the shots are kept. |
| Damage keeps the texture layout | The area each model covers on the texture, drawn at 128 by 128 and compared with what the whole model covers in any of its states, since a damage may show another state's parts, like a chipped bottle's open top. A spot the build names in `brokenSpot` is counted apart. |
| Picks | Each option of each pick, built on the variant that sets it (or the first variant that offers it), in each of its states, and checked like the variants. An option no variant offers is listed apart. `run.mjs` takes a hero shot of each, named by the option. |
| Slides | A part that slides in another, like a gas lift's tube in its column: the build lists each in `group.userData.slides` as `{ name, stroke, tube, keep }` in mm. Passes when the stroke and what must stay inside fit in the tube. Checked on every model and at the range ends. |
| Named parts | Each mesh's `userData.part`, against the words the spec gives the variant (builder notes, "Naming and markers"): the main shape, part phrases, layout lines. A name taken from a pick, switch or size passes, but is listed apart (`linkedOnly`). |
| Outline points | Each whole model's points (map part 6): every size the variant has is passed in, then each alone is nudged a tenth of a mm and the points compared. Passes when the build marks points, gives the same ones with every size passed in, loses none to a nudge, and puts each curve middle where `curves` asks, stopping at its `max` when asked all the way out. A soft lump or folded sheet has none: the rule names no points for them. |
| Triangle steps | Each whole model built at every step of its ladder, with its `skip`. Passes when no step goes the wrong way (down never adds triangles; a skipped step is left out), and every step keeps the part names, the sizes and the texture layout of the model as built. Each marker must name a part the model has as the one it is printed over. A step under the range still counts: the slider may go there, marked under. A step that changes nothing on a variant, like a shoulder's smoothing on a can with no shoulder, is marked `changes: false`. |
| Variants from sizes alone | Each variant built from its sizes. Fails where the code needs to know a variant by name. |
| Range corners | Every corner of the ranges given to `fits`: which combinations leave parts that clash. Not built. |
| Range ends | Each ranged size built at its low and high end, one at a time, the rest as the first variant has them. Each is measured like the variants and given to `fits`. A problem the first variant already has, with no size moved, is listed once as the anchor's, and each end lists only what it adds. `ends.png` shows them in pairs. |

## Camera

The shared lists give judging distances but no camera. Probes use a 60° vertical field of view on a 1920 by 1080 frame, and report how many pixels tall the object is. This is a probe guess, logged in every report.
