# Pixel Trash Field Guide

A live demo and index of low-poly modeling strategies, for users and modelers: 100 strategies, one card each. 98 have a live example; the other two are concepts.

The library project, in [../library/](../library/README.md), is separate. What is learned here informs how models are specced there.

- Run `node tools/serve.mjs` and open http://localhost:4173. It needs the server; opening the file directly doesn't work.
- Edit strategies in `site/strategies.js`, then run `node tools/build-docs.mjs` and `node tools/build-pages.mjs`.
- `node tools/make-pictures.mjs` draws missing card pictures and redraws those of demos with views that changed; `node tools/make-pictures.mjs <id>` redraws one. `node tools/check.mjs` checks everything.
- Every demo, built and still to build: `docs/demos.md`.
- The plan: `docs/build-plan.md`.
- Project context: `docs/project-brief.md`. Claude Code instructions: `CLAUDE.md`.
- Test models are in `assets/test/` (see `docs/test-assets.md`), with extras in `assets/extra/`.
- Adding or changing a demo: `docs/building-examples.md`. Status and limits: `docs/demo-notes.md`.
