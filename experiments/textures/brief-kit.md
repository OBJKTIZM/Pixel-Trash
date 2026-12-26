# Kit brief

Build the kit, then test it on four knives against the same knives painted by hand.

Read first: [README.md](README.md), [survey-wear.md](survey-wear.md), [survey-colour.md](survey-colour.md) and `results/family.json`.

## What the kit is

Three files in `kit/`:

- **`materials.js`**: the colour family from `results/family.json`, and for each material its grain (the fine pattern of the plain surface) and how it ages. The plain surface keeps its clean colour at every age.
- **`wear.js`**: the ten causes of the wear survey, one rule each.
- **`kit.md`**: the card, under 100 lines. What a model must hand the kit, each cause and what it can be told, and what the kit can't do. Write it for a builder who has never seen the kit's code: the next test is a stranger painting a toaster and an oil drum from this card alone.

## What the surveys decided

1. **A cause starts from a real feature** of the object: an edge, a hole, a seam, a ridge, the low side. Never an oval at a point by default.
2. **Borders are in millimetres** and stay that wide however big the mark is. Where something wet dried, the border carries a line.
3. **Causes happen in order:** outdoors, then water, then heat, then rubbing and hits. Later ones paint over earlier ones.
4. **A budget:** two or three heavy places, and no more than about 40% of the surface covered at full age. About half stays plain.
5. **Wear covers, it doesn't tint.** Between clean and fully aged, the plain part's colour must not move.
6. **Age moves the reach, not the strength.** The tide climbs, runs lengthen, cracks grow, chips multiply. This is a guess the test is there to check.
7. **One hand-written mark is allowed** per object, for the thing only it has.

## The kit knows nothing about knives

A model hands the kit a surface: one or more flat patches in millimetres, each with its material and its features (its outline, holes, seams, ridges, grain direction), and a story (which way was down, what touched the ground, where it was held, where it worked, where it was hit, the hot end), plus an age from 0 to 1 and a seed. The kit hands back the colour at any point. How exactly is yours to design; keep it small.

## The test

Four knives: cleaver, machete, paring knife, hunting knife. Each exists painted by hand (`experiments/tiers/<knife>/`) and by the old generator (`experiments/tiers/<knife>-family/`).

- **Shape:** copy `experiments/tiers/knives/family.js` to `kit/knives.js` and replace its paint with the kit. Don't edit anything in `experiments/tiers/`. Take each knife's shape lines unchanged from its `-family` description, so only the paint differs.
- **Story:** rewrite each knife's wear as causes. The hand-painted knife's card and notes say what happened to it.
- **Where:** `experiments/textures/<knife>/model.js`, with `export const steps = ["lowest"]` and `export const ages = [0, 0.5, 1]`. `make("lowest", { age })` builds one age; no age given means 1; `{ clean: true }` means 0.
- **Looking:** `node experiments/tiers/tools/shoot.mjs "cleaver" --quick --root=textures` draws your knife beside the hand-painted one and the old generator's, and `-ages.png` shows the three ages. Pictures land in `experiments/textures/models/`. At most 6 looks a knife, ending with one full run without `--quick`.

## Checks

1. **Measured,** with the wear survey's own measure, for all four knives and all three ways of painting: the share left plain, the share only slightly changed (by hand 12%, old generator 19%: the kit should be near 12), the share covered, and how far the plain colour moved between age 0 and 1.
2. **Blind, by hand against kit.** For each knife, a viewer sees the hand-painted and the kit version side by side under neutral names, in an order you vary, and is asked: which wear looks more like it happened to this object, and why; and does either look like patches placed on top. Two viewers a knife. Copy pictures out of the repo under neutral names and use a read-only viewer started outside the repo, as the knives pass learned.
3. **Blind, the ages.** A viewer gets the three ages of one knife in a shuffled order and puts them in order of age. Then: does the middle one look like a real halfway, or like the old one faded? Two knives.
4. **By your own eye:** where the kit's version is still worse than by hand, say so, knife by knife.

## Limits

- Write only in `experiments/textures/`. No git. Change nothing in `experiments/tiers/` or anywhere else; if the picture tool is wrong, say so in your notes.
- No ready-made pictures. Everything is computed into the knife's own texture.
- Plain words; "the owner", never a personal name.

## Done

`kit/` holds the three files, the four knives draw in a full run with no errors, and `kit/notes.md` (under 500 words, then the viewers' answers word for word) gives the measured table, the blind answers, what the kit can't do, how many lines each knife's story took, and a plain verdict: is the kit's wear as good as by hand, close, or not.
