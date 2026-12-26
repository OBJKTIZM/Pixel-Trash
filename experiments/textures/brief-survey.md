# Survey brief

Two surveys, each by its own session, before anything is built. Both read; neither changes a model.

## Where the models are

- `experiments/scout/<folder>/model.js`: about 665 models, each a three.js module that draws its own texture on a canvas. `experiments/scout/picks.json` names the one the owner picked for each object. `experiments/scout/objects.md` holds the briefs they were built from, batch by batch, with dates.
- `experiments/spec-weight/bare/`: sixteen earlier models. Its `oil-drum` is the owner's bar for wear, and its `office-chair` is another the owner likes.
- `experiments/tiers/`: eight objects from rounds one and two, and thirteen knives. Eight knives were painted by hand (`cleaver`, `bread-knife`, `steak-knife`, `paring-knife`, `pocket-knife`, `hunting-knife`, `machete`, `snap-off-cutter`) and again by a generator (`<knife>-family`, painted by `knives/family.js`). The hand-painted ones are better, and the difference is all in the paint.
- `experiments/baseline/`: lighter versions of 100 picked models.

Read [README.md](README.md) first for what the owner has said about wear.

## Survey one: wear

**The question:** what does good wear in this library do, written down so it could be reused?

Read the wear code of about thirty models, and look at their pictures where they exist. Take the oil drum and office chair, the eight hand-painted knives, and about twenty picked scout models spread over materials: painted metal, bare metal, wood, hard plastic, soft plastic, card and paper, rubber, cloth, glass and ceramic, food.

Write `survey-wear.md`, under 900 words plus tables:

1. **The causes.** One row each: the cause (water sat here, a hand held it, it was dragged), what shape it draws, what part of the object it follows (an edge, a hole, the side that faced up, where it touched the ground, a seam), which materials it happens to, how many of the thirty use it, and the best example as a file and function. Aim for the fewest causes that cover what you read.
2. **What a cause needs to know about the object.** The list of things the wear code asks for: distance to an edge, which way is up, where a hole is, and so on. This is what a shared kit would have to be handed.
3. **Designed against generic.** Take the eight knives painted both ways. For three of them, say exactly what the hand-painted code does that the generator's `spread` does not, in terms a kit could copy.
4. **What can't be shared.** The wear that only makes sense on one object.
5. **How much is plain.** For ten of the models, roughly what share of the surface has no wear, and where the wear gathers.

## Survey two: colour

**The question:** how far has colour drifted, and what would one family look like?

Measure, don't judge by eye alone. The tiers experiment has a headless stage that loads a model module and can reach its textures: see `experiments/tiers/tools/stage.js` and `shoot.mjs`. Write your own small script in `experiments/textures/tools/` that loads a model, reads the pixels of its texture and reports how strong and how light its colours are. Run it over every picked scout model and the spec-weight ones.

Write `survey-colour.md`, under 700 words plus tables:

1. **Drift over time.** Colour strength by batch date, from the dates in `objects.md` or git. Did models get greyer, and when?
2. **The same material in different models.** For steel, rust, wood, white plastic, coloured plastic, card, rubber and glass: the range of colours the models use for it, with examples. How far apart are two "steels"?
3. **What the liked models do.** The colours of the oil drum, the office chair, the eight tiers objects and the hand-painted knives.
4. **A proposed family.** For about twelve materials: one clean colour and how it ages (what it turns toward, and how far), as hex values, taken from the models the owner liked. Say which choices are yours.
5. **A picture.** One sheet of swatches, `models/colour-family.png`: each material clean, half aged and fully aged.

## For both

- Write only in `experiments/textures/`. No git. Don't change any model, tool or page outside it.
- Plain words. The owner is new to 3D. Write "the owner", never a personal name.
- Say what you measured and what you only read. Where you are guessing, say so.
- End with a short report: the main findings and what the kit should do because of them.
