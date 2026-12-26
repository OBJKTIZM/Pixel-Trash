# What the textures experiment has found

Kept by the session that manages the experiment. Each builder's own notes are in `survey-wear.md`, `survey-colour.md`, `kit/notes.md`, `kit/notes-2.md` and `strangers.md`.

## Where it stands (2026-12-25)

A kit exists: `kit/materials.js`, `kit/wear.js` and its card, [kit/kit.md](kit/kit.md). A model tells it what each part is made of, where its features are and what happened to it. The kit works out the colour at every point of the object's own texture, at any age from clean to abandoned. Seven models are painted with it. The owner judged them the same day: see the verdict below.

| Model | Against the hand-painted original | Story |
|---|---|---|
| Cleaver | As good | 7 lines |
| Hunting knife | As good | 8 lines, one mark its own |
| Toaster | As good | 8 lines |
| Machete | Close | 7 lines |
| Paring knife | Close | 5 lines |
| Oil drum | Close: looks old now, its thick rust still a little like camouflage | 19 lines |
| Milk carton | Close after round two; it lost 4 to 0 in round one | 11 lines |

These verdicts are the builders' and the manager's, by eye. Pictures: `models/kit-before-after.png`, `models/kit-ages.png`, `models/kit-strangers.png` (not kept by git; the tool redraws them).

## The owner's verdict (2026-12-25): yes

Shown the seven models, original beside the kit's first and second try, the owner said the kit's wear passes and to keep going. So the kit is the way wear is done inside this experiment. It is not yet the way models are built anywhere else: that still needs the owner's go-ahead.

Round three follows from it: all thirteen knives as a shape description plus a story, and four objects in materials not yet judged ([brief-3.md](brief-3.md)).

## Round three (2026-12-25)

**The whole knife family is shape plus story.** All thirteen knives are painted by the kit: 13 to 16 lines of shape and 3 to 8 lines of story each, one hand-written mark in all (the hunting knife's). Every one draws without errors at the generator's triangle counts. By the builder's eye:

| | Knives |
|---|---|
| As good as by hand | Machete, cleaver, paring knife, steak knife |
| Better than the scout version | Kitchen, table, plastic, utility and putty knife |
| Not yet as good as by hand | Hunting knife (rust too thin), bread knife (plaster looks stuck on), pocket knife (no bone pattern), snap-off cutter (weak paint drips) |

The kit beats the scout versions mostly on colour, because theirs had gone grey. Pictures: `models/knife-family-beside.png`, `models/knife-family-ages.png`.

**Where an object lived now sets its light ageing.** A story says `lived: "indoors"` or `"outdoors"`. A knife from a drawer gets about 5%, a drum from a yard about 35%. The first four knives fell from 14 to 23% lightly aged to 8 to 14%, and the drum kept its look.

**Four materials nobody had judged,** painted by the second builder from the card alone (`strangers-2.md`, `models/kit-materials.png`):

| Object | Material | Verdict, one pair of eyes |
|---|---|---|
| Wine bottle | Glass, paper label | As good; the damp label beats the original's |
| Car tire | Rubber | Close; its rust and bald patch are louder |
| Teddy bear | Cloth and fur | Not as good; the dirt works, the burst seam is a thin slit, the patches are missing |
| Wood crate | Wood | Not as good; the grain is blotchy and the whole surface changes |

What these showed:

- **Wood over a large surface is the kit's weakest material.** The crate measures 4% plain and 94% lightly changed, and its halfway age looks like camouflage.
- **The kit covers a surface, it doesn't make one.** The bear's fur and the tire's tread are the originals' own drawing handed through. The kit can dirty fur and cover tread, not wear tread down or make pile.
- **See-through glass:** not tried; the original bottle is solid too.
- **Round shapes cost code.** Working out "low" and "paw" on the bear took about 15 lines the card doesn't help with.
- **Faults found:** `split` draws nothing when given a feature's name, and comes out at half its width; outdoor ageing leaves near-white streaks on glass; several default colours are too loud; the crate takes 13 seconds to paint.
- **Still missing:** paint drips and splashes with a crisp edge, thick plaster with strokes in it, a bone material.

## Round four (2026-12-25)

One round on the weak spots of round three, no new objects ([brief-4.md](brief-4.md), `kit/notes-4.md`, `models/round-4-before-after.png`). All twenty models draw without errors at unchanged triangle counts.

- **Large wood is fixed.** The crate's boards are quiet and grey with long thin grain, close to the original, and the camouflage at half age is gone. It paints in 0.9 seconds, down from 13.
- **The faults are fixed:** `split` runs to a named feature at the width asked for, outdoor streaks on glass follow `colour`, ageing joins up at the back of a wrapped side, and the loud default colours are calmer.
- **The knives gained** crisp paint drips, plaster with strokes, a bone material and heavier rust on the hunting knife.
- **A new `height` setting** tells the kit where "low" is on a shape that isn't flat. It was tried on a test shape only, not on the bear.
- The kit grew by 22 lines, to 563 in all, and the card to 118.

Still not right:

- **The crate has no wear at its board edges or nails.** All its boards are cut from one shared sheet, so the kit can't tell where a board ends. That needs a different texture layout: a limit of painting onto a shape the kit didn't lay out.
- **Small things:** the putty knife's plaster strokes are too regular, the bread knife's plaster is thinner than by hand, the pocket knife's bone has fewer cuts.
- **The teddy bear was not redone.**

## Colour

- **The models did get greyer.** Measured over 697 models, average colour strength fell from 5.3 (built 12-07 to 12-08) to 2.6 (12-24 to 12-25). Models with a strong colour on a tenth of their surface fell from 44% to 1%. Red against red halved.
- **The briefs asked for it.** From Hand tools on, they listed dull tones, said to paint a step darker and banned anything bright.
- **The same material differs between models.** Two steels are typically 11 apart on a scale where 2 is just visible.
- **A family is proposed:** thirteen materials, each with a clean, an aged and a worst colour, taken from the models the owner liked (`results/family.json`, `models/colour-family.png`). Several aged colours are the surveyor's guess. The kit's builder found the aged paint too close to clean to see and darkened it.

## Wear

- **Ten causes cover the wear of thirty liked models:** ran down, stood in wet, crevice, rubbed or held, knocked, dragged, split, dried on, heat, outdoors.
- **Why the knife generator's wear looked weak:** it had as much wear as by hand, but it measured every mark from the middle of an oval and its fade grew with the mark. Wear by hand starts at a real edge or hole and keeps its borders a few millimetres wide.
- **So in the kit a cause starts from a feature,** borders are in millimetres, causes are applied in a fixed order, and at most 40% of the surface is covered.
- **Age moves how far a mark reaches,** not how strong it is. Viewers put the three ages of five objects in the right order.

## What was wrong the first time

- **"The plain surface keeps its clean colour" was too strict.** The oil drum, the owner's bar, is 25% plain, 31% lightly aged and 44% covered. The kit's first drum was 64 / 3 / 33 and read as new paint with rust on it. A material has to age too. Round two: 37 / 29 / 34.
- **Hard edges beside spotless steel** lost the first blind vote 6 to 2. Softer borders and faint specks turned it round.
- **Wet covered print.** On card and paper it has to soak in and leave the lettering readable.
- **A card that fails silently.** A list given where one name was wanted painted nothing. Now every wrong input stops with a message.

## What the kit can't do

- Raise or sink anything: dents, peeling and swelling are shape.
- Carry a mark across the join of a wrapped side, or from one patch to the next.
- The drum's soft clouds of rust.
- Take a new mark without changing the pattern of the marks listed after it.
- The thing only one object has: mouse-gnawed leather, a thumb smear in wet paint. One hand-written mark is allowed for that.

## What to doubt

- **The votes.** Viewers leaned to one side of the picture: all four picked the left drum and all four the right toaster, whichever version was there. They are not blind either, since the project's notes load for them. Round two used no votes.
- **Tuning.** The kit was tuned on the four knives it was first tested on. The drum, toaster and carton were painted by a second builder from the card alone, which is the fairer test.
- **Too much light ageing on small things** was a doubt after round two. Round three settled it: where an object lived sets the amount.
- **Twenty models,** judged by their builders and the manager. The owner has seen the first seven. No food, and no see-through glass.

## Open

- Whether the colour family replaces the dull tone lists in future briefs. That changes how models are built, so it needs the owner's go-ahead.
- Joining the kit to a family generator, so a knife is a shape description plus a story.
- Shine: the kit can give it for every point, but only the toaster has a map to use it.
