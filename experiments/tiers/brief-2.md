# Round two: what a builder is given

Round one built eight objects at three steps, and the owner liked them. Read [learnings.md](learnings.md) first: it holds what all eight builders found. [brief.md](brief.md) still holds for everything this page doesn't change.

Round two adds two things to the model you already built. Your own message says which apply to you.

1. **A far step,** for every object.
2. **Damage,** for the toaster, the stovetop kettle and the milk carton.

Leave your lowest, one up and two up steps as the owner saw them. Change one only where the new pictures show it plainly broken, and say what you changed.

## 1. The far step

In round one several of you found a model with fewer triangles that was still named, and kept a bigger one because the smaller looked wrong up close. That smaller one has a use: far away, and in piles of hundreds. It is now a step of its own.

- `make("far")` returns it. Add `export const steps = ["far", "lowest", "one up", "two up"];` to your module, or the tool won't draw it.
- **The far step is the fewest triangles at which the object is still named at ten times its judging distance:** 6 m for a tiny or small object, 20 m for a medium one, 30 m for a large one. A small object is about 50 pixels across there.
- It may look cheap up close. A brick, a painted box or a shed roof is fine if nobody can tell from that far.
- It is built from the same description and uses the same texture set as your other steps. No new texture.
- Flat cut-outs and crossed cards are allowed where a part is thin or full of holes.
- Tier 1 features may become paint here if they can't be seen as shape from that distance. Say which did.
- Find where it breaks. Try once below your far step, and write down what the viewer called it.

Add a "Far" column to your card, before "Lowest".

## 2. Damage

Wear is age: rust, grime, fading, all over years. Damage is one thing that happened: a dent, a tear, a crack, a lost part. The owner has seen damage double a model's triangles, and wants to learn how to add it well. This round measures what each kind costs.

- Add `export const damages = [...]` with the kinds you built, and make `make(step, { damage: kind })` return the step with that one damage. The tool draws each on the lowest step. It need only work there.
- Five kinds, cheapest first. Use these words:

| Kind | What it is | Example |
|---|---|---|
| `"paint"` | Damage drawn on the surface: a deep scratch, a scorch, a shallow dent drawn as shading | a burn mark up the toaster's side |
| `"bent"` | Corners that already exist, moved: a crush, a lean, a kink | a carton squashed flat on one side |
| `"missing"` | A part gone | the kettle without its lid |
| `"cut"` | The outline broken: a torn edge, a snapped-off corner, a bite out of a rim | a corner torn off the carton |
| `"open"` | Split or burst so the inside shows | the toaster's side panel peeled back |

- Build each kind alone, one damage per kind, the one that suits your object best. Where a kind makes no sense for your object, leave it out and say why.
- **The rule being tried:** damage that changes the outline must be shape. Damage that lies on the surface may be paint.
- Damage paint goes in its own pass, after wear, in the same texture set. `{ clean: true, damage: kind }` shows the damage without the wear.
- For each kind, write down: triangles added, whether it shows in the black shadow, and what else it needed (an inside face, thickness, a new patch of texture).
- Make each one count. A dent nobody can see from the judging distance is wasted.

Add a "Damage" table to your card: kind, what happened, shape or paint, triangles added.

## Looking at it

The command is the same, from the repo root:

```
node experiments/tiers/tools/shoot.mjs "{object}" --quick
```

The tool has changed. New in `experiments/tiers/models/`:

- `{folder}-far.png`: every step at ten times the judging distance, each pixel drawn eight times as big.
- `{folder}-clean.png`: each step with its wear, and without. Look at it once: nobody checked the no-wear versions in round one.
- `{folder}-damage.png`: the lowest step beside each kind of damage, with the triangles added.
- `{folder}-sheet.png` now ends with a row from below.
- `check/`: one model alone in each picture, under a name that gives nothing away. The tool prints which is which. The `-alone-` pictures are gone.

## The checks

Give a fresh subagent only the path of a picture from `check/`, and ask: "What is this object? Name each part of it you can see." One viewer per picture, each knowing nothing of your task or of the other pictures.

1. **Far:** the far picture. It should be named.
2. **Far and lowest as black shadows:** the two shadow pictures. Record the answers. This isn't pass or fail: it shows how much of the object lives in its outline.
3. **Damage:** each damage picture. Ask as well: "Is anything broken or damaged? What happened to it?"

## What you write

- Your card, changed in place: the Far column, and the Damage table if damage applies.
- `notes-2.md` in your folder. Under 300 words for your findings, then the viewers' answers word for word below that, with no limit:
  - Triangles by part for the far step, and for each kind of damage.
  - What the far step lost, and where it broke when you went lower.
  - For damage: which kind gave the most for its cost, and which the least.
  - Where the rules were unclear, wrong or missing, and what you did.

## How to work

- At most 5 looks (runs of `shoot.mjs`) for a far step alone, 8 with damage, the full run included.
- The limits in [brief.md](brief.md) hold: write only in your folder, no git, no editing the tools or these pages, "the owner" and never a personal name.
