# Pixel Trash — Claude Code guide

One repo, two related projects. Read the `CLAUDE.md` of the one you are working in.

- `library/` — the library of specs.
- `field-guide/` — live demos and index of low-poly modeling strategies. Its lessons inform the library's specs.
- `experiments/` — tests that question how the projects work, kept apart from both. Each folder has a README with its question and rules. Nothing in them changes either project without the owner's go-ahead.
- `docs/` — only what both share. `docs/words.md` holds the agreed words: use one word for one thing.
- `archive/` — old material, reference only. Don't follow its rules.

## Rules
- Keep each project's files in its own folder. Don't edit one project while working on the other.
- "Pixel Trash" is just a name. It doesn't mean pixel art, voxels or low-res textures.
- This repo may become public. Write "the owner", never a personal name, email or computer path. Commits use the repo's own git identity.
- Publishing needs the owner's go-ahead.

## Sessions working at once
Several sessions often run at the same time in this one folder, and they share one git staging area. Each session works in its own lane:

| Lane | Session | Owns |
|---|---|---|
| browser | the library's browser site | `library/browser/` |
| specs | the spec manager | `library/docs/`, `library/tools/`, `library/research/`, and the browser data the build writes |
| probes | the model builder | `field-guide/probes/` |
| field-guide | the field guide's demos | the rest of `field-guide/` |
| experiments | an experiment's session | `experiments/` |

- Edit only your own lane. Files in no lane (`docs/`, READMEs, `CLAUDE.md` files, `.claude/`) are shared. Change them only when no other session is working on them.
- Commit in one command and name your folders: `git commit -m "..." -- library/browser`. Never run `git add` on its own first: another session's commit would take whatever you staged. New files need `git add` in the same command: `git add library/browser && git commit -m "..." -- library/browser`.
- A check refuses commits that mix lanes. `.githooks/lanes` lists the lanes. If a clone hasn't turned the check on, run `git config core.hooksPath .githooks`. To make a mixed commit on purpose, run `ALLOW_MIXED=1 git commit ...`.
