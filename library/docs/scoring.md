# Scoring: which objects to add first

Draft 2026-12-04, for the owner to review. Everything here is proposed. Words are defined in [words.md](../../docs/words.md).

## How the list grows

1. **Places.** Research lists what each place in [places.md](places.md) holds.
2. **Gates.** Each candidate passes five yes-or-no checks, or it's dropped or merged.
3. **Score.** Four questions, 1 to 3 each, give a total from 4 to 12.
4. **Build list.** The highest scores go first, checked for balance.

The objects already in [objects.md](objects.md) get scored the same way. Most will turn up in the place research anyway.

## Gates

| Check | Passes when | Source |
|---|---|---|
| Prop | A scene places it whole. Not walls, floors, terrain or level pieces | [catalog.md](catalog.md), What's in the library |
| No weapons | Not a working weapon. Leftovers and tools are fine | catalog.md, sorting rule 6 |
| One lump | A pile only if it reads as one lump | catalog.md, sorting rule 5 |
| Gray test | Not only a variant, range, tint or label of a listed object. If it is, it becomes a variant of that object | [words.md](../../docs/words.md) |
| New name | Not a listed object under another name. If it is, the name goes under "also called" | — |

## Score

| Question | 1 | 2 | 3 | Why it matters |
|---|---|---|---|---|
| **Aftermath:** does it say "the world ended"? | Everyday thing that could be anywhere: stapler | Common trash that fits ruined scenes: food can | Says it on sight: oil drum, sandbag, burned car shell | The purpose: post-apocalyptic, not just junk |
| **Reach:** how many places is it found in? | One | Two to four | Five or more | Goal 4: every place covered, and one spec serves many scenes |
| **Scatter:** how many in one scene? | One piece: piano | A few: chairs | By the dozen: cans, tires, bricks | Players see it most, so its detail pays off (goal 3) |
| **Variants:** how many shape-different versions share its name? | One form: golf ball | Two to four: a drink can's sizes | Five or more: refrigerators with top, bottom and side freezers, minis, and more | One spec gives many models: the generator idea in the purpose |

**Variants counts shape only.** It asks how many models one spec can give, so it's a measure of what a spec is worth. Use the gray test: if the versions look the same painted gray, they count as one. Print, color and contents don't count.

**Damage and looks aren't scored.** They come from the shared lists through each object's materials, so nearly every object gets them. They don't tell objects apart.

All four questions weigh the same for now.

## Flags

Not scored. They keep the build list balanced.

- **Recipe:** an existing one from [map.md](map.md) part 5, or "new". A new recipe costs more but teaches more (goal 5), so each batch takes a few on purpose.
- **Size class:** from [shared-lists.md](shared-lists.md).
- **Group and category:** from [catalog.md](catalog.md).

## Build list

- **Rank by total.** Ties go to more places, then more scatter.
- **Pick in batches.** Before a batch is agreed, check that no place is left with nothing and that some objects need a new recipe.
- **The score is a guide.** The owner can move anything up or down.

## Who fills what

| Who | What |
|---|---|
| Research (Grok, see [the brief](../research/grok-places-brief.md)) | Objects per zone, scatter, variants seen, other places it's found in, a first guess at aftermath with a reason |
| Claude | Gates, merging names, recipe, size class, reach counted from the places it's found in, totals |
| Owner | Reviews aftermath and the top of each batch |

## Open

- Whether the four questions should weigh differently.
- How big a batch is.
