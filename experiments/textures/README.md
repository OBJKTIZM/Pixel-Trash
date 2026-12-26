# Textures

An experiment, started 2026-12-25. The owner asked for a way to texture models that is one family across the library and can be adjusted, and handed this session the lead on finding it.

## The question

Can a model's colour and wear come from a small shared kit, and still look designed for that one object?

## Why now

- **Colour has drifted.** Every model invents its own steel, wood and rust, and recent ones came out grey and muted.
- **Shared pictures failed.** The [tiers experiment](../tiers/README.md) tried one sheet of ready-made damage patches. The owner turned it down: it looked like stickers, and was a step down from the wear the models already have.
- **Shared blots fell short.** The knife generator spreads one ragged blot in different colours. The same knives painted by hand were better, because each wear had a shape that came from its cause.

So the idea under test is neither of those. What is shared is how a material looks and how a cause behaves. The picture is drawn fresh into each object's own texture, following that object's edges, holes and the way it lay.

## The idea, in three layers

1. **Materials, shared.** Steel, wood, plastic, card, rubber and the rest are defined once, in one colour family.
2. **Marks, per object.** What the factory put there: rivets, labels, stamps.
3. **Wear, by cause.** A small set of causes that each know how they behave. The object's story says which hit it and where.

Because it is computed, one number for age should give a clean, a used and an abandoned version of the same model.

## What the owner has said about wear

These are the bar. They come from earlier rounds and are not up for change here.

- The wear to match is the bare rusty oil drum, `experiments/spec-weight/bare/oil-drum`.
- Heavy age gathered in a few places, about half the surface left plain. Wear spread evenly over a small object looks busy.
- Not a grey wash. An object keeps its own colour, readable at a glance.
- Wear and damage are designed for the object: a specific place and a specific effect.

## Stages

1. **Survey.** Read the wear and measure the colour of the models the library already has. [brief-survey.md](brief-survey.md).
2. **Kit.** Shared materials, wear by cause and an age dial, built from what the survey found: [kit/kit.md](kit/kit.md).
3. **Test.** The kit against hand-painted models: the knives first ([brief-kit.md](brief-kit.md)), then objects that are not knives, by a second builder ([brief-strangers.md](brief-strangers.md)), then one round of fixes ([brief-kit-2.md](brief-kit-2.md)).

## Where it stands

Run on 2026-12-25: both surveys, the kit, a test on four knives, a second builder's test on an oil drum, a toaster and a milk carton, and one round of fixes. The kit's wear is as good as hand-painted on three of the seven models and close on the other four, by the builders' eye. Shown all seven, the owner said the kit's wear passes and to keep going. See [learnings.md](learnings.md).

To redraw a model: `node experiments/tiers/tools/shoot.mjs "oil drum" --root=textures`. [sources.json](sources.json) lists each object and the original it is drawn beside.

## Rules

- **Nothing here changes the library, the Field Guide or another experiment.** Findings go to the owner; ideas move only with the owner's go-ahead.
- **No ready-made pictures.** Nothing is pasted onto an object. Everything is drawn into its own texture.
- **A session writes only in the files its brief names.** It doesn't commit.
- Models are made from code. Pictures and GLB files go in `models/`, which git ignores.
