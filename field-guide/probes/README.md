# Probes

A probe tests one of the library's specs by building throwaway models from it. It reports what the spec doesn't say. Probes are tests, not the library's models: only the owner decides when real models get built.

## Rules

- Build only from the spec, the [shared lists](../../library/docs/shared-lists.md) and part 3 of the [map](../../library/docs/map.md). No other sources, and no outside knowledge of the object. Not even the Field Guide's own helpers, since those were made from other sources.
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

## The checks

Each check gives **pass**, **fail**, or **can't tell** (the spec doesn't say enough to judge).

| Check | How it is measured |
|---|---|
| Triangles | Counted in every model, against the size class range. Damaged models may use twice the top. |
| Texture | The texture size the build asks for, against the class; one texture set. |
| Sizes within 1 mm | Each size measured from the mesh, against the spec's value for that variant. |
| Pivot and orientation | Base at y = 0, centered on x and z, front facing +Z. |
| One material | Materials counted across the model. Glass may add one. |
| Readable | Drawn at the hero angle, at the judging distance and at 10 m. Judged by eye; the shots are kept. |
| Damage keeps the texture layout | The area each model covers on the texture, drawn at 128 by 128 and compared with the whole model's. |
| Variants from sizes alone | Each variant built from its sizes. Fails where the code needs to know a variant by name. |

## Camera

The shared lists give judging distances but no camera. Probes use a 60° vertical field of view on a 1920 by 1080 frame, and report how many pixels tall the object is. This is a probe guess, logged in every report.
