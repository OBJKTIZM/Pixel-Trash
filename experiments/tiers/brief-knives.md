# The knives pass: what a builder is given

The owner's ask, 2026-12-25: try the tiers way of building on one family of objects. Knives "all sort of follow some kind of similar rules, with differences based on the character and soul of that object."

Read [README.md](README.md) for the idea, [brief.md](brief.md) for how a builder works, and [learnings.md](learnings.md) for what three rounds found. This page changes the parts below. Your own message names your knives and your way of working.

**The question:** can one short set of rules build every knife at very few triangles, and does each knife still come out as itself, not as "a knife"?

## The thirteen knives

| Already in the library, with a model | Triangles now | Missing from the library |
|---|---|---|
| Plastic knife | 272 | Cleaver |
| Table knife | 130 | Bread knife |
| Kitchen knife | 146 | Steak knife |
| Putty knife | 214 | Paring knife |
| Utility knife | 250 | Pocket knife |
| | | Hunting knife |
| | | Machete |
| | | Snap-off cutter |

The old models are in `experiments/scout/<folder>/model.js`, with pictures in `experiments/scout/models/`. Their wear is good: rust that starts at the tip, filler dried on the putty knife, a label chipped at one end. Their colour has drifted grey.

## Two ways, on purpose

- **One session builds the family:** one generator and one family card, then the five library knives, each as a short description fed to the generator.
- **Two sessions build the eight missing knives by hand,** each knife from its own card, with no generator.

Afterwards the eight hand-built knives are put through the generator. If it can make them without being rewritten, the family rules hold. The hand-built ones are the bar it has to reach. So nobody needs to see the other sessions' work, and nobody should copy it.

## The family's starting rules

A first guess, written before anyone built a knife. Use them, and say where they are wrong.

**Words.** Every knife has a **blade** and a **handle**. The blade has a **spine** (the thick back), an **edge**, a **tip** and a **heel** (where the edge ends near the handle). The handle has a **butt** (its far end). Between them may be a **joint**: a bolster, a guard, a ferrule, or nothing. On the surface lie the **marks**: rivets, the grind line, serrations, a maker's stamp, a hang hole.

**How it lies.** Flat on the ground, as trash lies: handle toward -X, tip toward +X, edge toward +Z, the flat of the blade facing up. Metres, Y up, resting at y = 0.

1. **The profile is the knife.** Seen from above as it lies, the outline says which knife it is: a cleaver's tall rectangle, a bread knife's long bar with a round tip, a kitchen knife's triangle with a heel deeper than its handle. Put corners where the profile turns, and nowhere else.
2. **The blade is a wedge:** some thickness at the spine, none at the edge.
3. **The handle is its profile given thickness,** with its long edges cut off so it isn't a plank.
4. **Small marks are paint.** Rivets, stamps, the grind line, and teeth too small to see at the judging distance.
5. **Teeth, holes and guards are shape only when they change the outline** from the judging distance: about 2 mm there is a pixel.
6. **Proportion is free.** Length, depth, where the heel sits and how the spine curves cost no triangles. Get them from the real thing.

## What changes from brief.md

- **Two steps, not three:** `"lowest"` and `"one up"`. Add `export const steps = ["lowest", "one up"];` to each module. No far step and no two up: a knife is too small to need them.
- **The card** has the columns Feature, Tier, Sits, Lowest, One up. Add one line at the top: **Soul:** the one or two things that make this knife itself and not its neighbours.
- **Wear is designed for this knife.** The owner looked at generic damage patches in round three and turned them down: they looked like stickers. What the owner likes is wear in a specific place with a specific cause: where the hand held it, what it cut, how it was left. Paint it in the knife's own texture, in its own pass after the clean colours, heavy in a few places with at least half the surface clean. `make(step, { clean: true })` leaves it out. Do not import `damage/sheet.js`.
- **Colour at true strength.** Steel is bright where it is clean. A red handle is red.
- **Texture:** one, 512 px at the most. A knife is long and thin, so a strip (512 by 128) may be all it needs. Use the smallest that holds at the judging distance and say what you used.
- **No damage kinds.** A chipped edge or a snapped tip may be part of a knife's wear if it suits that knife.

## The checks

For each knife, the tool prints the pictures to use, in `models/check/`, under names that give nothing away.

1. **Naming.** A fresh subagent sees only the lowest step's picture: "What is this object? What kind exactly? Name each part of it you can see." It passes when the viewer names the kind of knife, not only "a knife". Do the same for one up.
2. **Black shadow.** A second fresh viewer sees only the lowest step's black shadow from above, with the same question. Record the answer. For a knife this is the real test: the profile has to do the work.

Near the edge, ask three viewers, not one.

## How to work

- At most 5 looks (runs of `shoot.mjs`) for each knife, the full run included. The command: `node experiments/tiers/tools/shoot.mjs "<knife>" --quick`, from the repo root.
- Real sizes: a missing knife has no old model, so look its size up if you need to. A range is enough.
- The limits in [brief.md](brief.md) hold: write only in your own folders, no git, no editing `sources.json`, the tools or these pages, "the owner" and never a personal name.
