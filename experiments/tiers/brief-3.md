# Round three: damage without a texture of its own

Round two built five kinds of damage on the toaster, the stovetop kettle and the milk carton. Triangles turned out cheap: the most any damage added was 14. The cost was texture. Every damaged copy drew its own copy of the object's texture, half a million pixels at a time on the toaster. In a heap of hundreds, each with its own damage, that is what would run out.

Read [learnings.md](learnings.md) for what all the builders found in round two. [brief.md](brief.md) and [brief-2.md](brief-2.md) still hold for everything this page doesn't change.

**The question:** can the same damage be built with no new texture at all, and does it still read?

## What you build

Each kind of damage you built in round two, built a second time. Keep the round two version as it is: the tool draws both, one above the other.

- Add `export const shared = [...]` with the kinds you rebuilt.
- `make("lowest", { damage: kind, shared: true })` returns the new version. It need only work on the lowest step.
- **The rule:** the damaged model uses the object's own texture and material exactly as the undamaged lowest step does. Nothing is repainted. Everything the damage adds comes from one of these:

| Means | What it is | Costs |
|---|---|---|
| Moved corners | the crush, the lean, the kink | nothing |
| Parts left out | the lever, the lid | nothing, or fewer triangles |
| The shared damage sheet | one texture of damage that every object can use | triangles, and one or two draws |
| Corner colours | darkening painted on the corners, multiplied into the object's own texture | nothing in texture; it needs corners where the dark should be |
| The object's own texture, moved | new faces that borrow a piece of the object's texture already there | triangles |

Where a kind can't be done this way, don't force it. Say what stopped it. That is a finding.

## The shared damage sheet

`experiments/tiers/damage/sheet.js`, made by the manager. Look at its picture first: `experiments/tiers/models/damage-sheet.png`. It is the only import allowed beside three.js:

```js
import { PATCHES, material, patch, uvOf } from "/experiments/tiers/damage/sheet.js";
```

- Sixteen patches, 256 px each, on one 1024 px sheet. `PATCHES` names them and says what each is for.
- Soft marks that lie over a surface (scorch, cracks, scratch, dent, shatter) use `material("blend")`.
- Hard-edged patches (torn metal, torn card, snapped, hole, stuffing) and solid surfaces for new faces (bare metal, charred, raw card, hollow, innards, bare plastic) use `material("cut")`.
- `patch(name, w, h)` gives a flat two-triangle piece showing one patch. Set a piece that lies over a surface 1 mm off it. `patch(name, w, h, 3)` repeats a torn edge three times along its width.
- `uvOf(name)` gives a patch's place in the sheet, for your own triangles.
- Every call returns the same texture and the same two materials. Don't clone them, tint them or change them: every damaged object in a scene must share them.

Don't edit the sheet. It is a first try, drawn before anyone had used it. Where a patch is wrong for your object or one is missing, use the nearest and write down what you needed. Those notes decide the next sheet.

## What the tool now tells you

The command is the same. For every kind of damage, both ways, it prints the triangles added, the draws added and **the new textures**: any texture the damaged model carries that the lowest step and the shared sheet don't already hold. A shared version should print "new textures: none".

New pictures in `experiments/tiers/models/`:

- `{folder}-versus.png`: each kind both ways, one above the other, from the front and the back.
- `{folder}-shared.png`: the shared versions as `-damage.png` shows the others: textured, wireframe, two black shadows, back and top.
- `check/` gains a picture for each shared version.

## The checks

One fresh viewer for each shared version, given only its picture from `check/`: "What is this object? Name each part of it you can see. Is anything broken or damaged? What happened to it?" You have round two's answers for the other way, so the two can be compared.

Then look at `-versus.png` yourself and say, for each kind, which way reads better and what the shared way lost.

## What you write

- Your card's Damage table gains two columns: how the shared version is made, and its cost (triangles and draws added).
- `notes-3.md`, under 300 words, then the viewers' answers word for word:
  - For each kind: triangles, draws and new textures, both ways.
  - Which kinds lose nothing by sharing, which lose a little, and which can't be done.
  - Which patches you used, which were wrong, and which were missing.
  - Whether a piece set 1 mm off the surface flickered or showed its edge from any view.
  - What you would change in the sheet, this brief or the tool.

## How to work

- At most 6 looks, the full run included.
- The limits hold: write only in your folder, no git, no editing the tools, the sheet or these pages, "the owner" and never a personal name.
