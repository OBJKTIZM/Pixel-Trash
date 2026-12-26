# Round three

The owner looked at the seven models and said the kit's wear passes. This round widens it, in two jobs done by two sessions at once.

## Job one: the whole knife family, by the kit's builder

Thirteen knives exist as shapes in the knife generator. Four are painted with the kit. Paint the other nine, so every knife is a shape description plus a story.

- **First, one change to the kit:** light ageing by default is too high for small things kept indoors. After round two the knives have 14 to 23% lightly aged surface, against 5 to 10% by hand, and the owner has earlier picked wear in a few places with about half left plain. Let a story say where the object lived (indoors, or outdoors) and how big it is settle the rest, so a knife from a drawer gets little and a drum from a yard gets a lot. Run the seven again and check that the drum keeps its look. Do this before the nine knives, and say in `kit/kit.md` what changed: the other session is using the card at the same time.
- **The nine:** plastic knife, table knife, kitchen knife, putty knife, utility knife (shape from `experiments/tiers/<knife>/model.js`), and bread knife, steak knife, pocket knife, snap-off cutter (shape from `experiments/tiers/<knife>-family/model.js`). Keep the shape lines unchanged. Each goes in `experiments/textures/<knife>/model.js` with `export const ages = [0, 0.5, 1]`.
- **Stories** come from what each knife's card, notes or old wear list says happened to it.
- **Looking:** `node experiments/tiers/tools/shoot.mjs "bread knife" --quick --root=textures`. Each is drawn beside what exists: the hand-painted or the scout model, and the old generator's. At most 4 looks a knife, then one full run.
- **One picture of the family:** `models/knife-family.png`, all thirteen from above at age 1, and `models/knife-family-ages.png`, all thirteen at the three ages.
- **Report** in `kit/notes-3.md`, under 400 words: a table of the thirteen (lines of shape, lines of story, hand-written marks, measured plain / slight / covered), which knives needed something the kit lacks, and by your eye which are as good as their hand-painted or scout version and which are not.

## Job two: four materials nobody has judged, by the second builder

From the card alone, as before.

| Object | Original | Material |
|---|---|---|
| Car tire | `experiments/spec-weight/bare/car-tire/model.js` | Rubber |
| Teddy bear | `experiments/tiers/teddy-bear/model.js`, its lowest step | Cloth and fur |
| Wine bottle | `experiments/scout/wine-bottle/model.js` | Glass, with a paper label |
| Wood crate | `experiments/scout/wood-crate/model.js` | Wood, with iron nails |

- Same method as [brief-strangers.md](brief-strangers.md): read only `kit/kit.md`; copy the shape, keep triangles and layout, replace how the colours are worked out; the story comes from what the original's wear code says happened. Read the card again first: it changed in round two and may change once more early in this round. Say in each story where the object lived, and set light ageing yourself so a change to the default doesn't move your result.
- `export const ages = [0, 0.5, 1]`. At most 6 looks an object, then one full run.
- **Checks:** measured plain / slight / covered, original and kit; a viewer ordering the three ages of each; your own eye. No votes on looks.
- **Report** in `strangers-2.md`, under 400 words: a verdict for each object, where the card fell short, what the kit can't do for these materials (see-through glass, pile and fur, tread), and how many lines each story took.

## For both

- Write only in `experiments/textures/`. Job one owns `kit/` and the knife folders; job two owns its four object folders, `tools/` and `strangers-2.md`. Neither touches the other's files. No git.
- Nothing outside the folder changes. No ready-made pictures.
- Plain words; "the owner", never a personal name.
- End with a short report.
