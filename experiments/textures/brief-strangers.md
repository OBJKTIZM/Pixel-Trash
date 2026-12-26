# Stranger brief

The kit was built and tuned on four knives by the session that wrote it. This test hands it to a builder who has never seen its code, on three objects that are not knives.

## The question

Can a builder paint an object well from the kit's card alone? And does the kit's wear hold up beside wear that was painted by hand for that object?

## The three objects

| Object | Original | Why |
|---|---|---|
| Oil drum | `experiments/spec-weight/bare/oil-drum/model.js` | The owner's bar for wear. Painted metal, round, large, left outdoors |
| Toaster | `experiments/tiers/toaster/model.js`, its lowest step | Painted metal and chrome, small, indoors |
| Milk carton | `experiments/tiers/milk-carton/model.js`, its lowest step | Printed board: a material the kit has never been judged on |

## How

- **Read only the card,** [kit/kit.md](kit/kit.md). Don't open `kit/wear.js`, `kit/materials.js`, `kit/knives.js`, `kit/notes.md` or the four knives' folders. If the card leaves you stuck and you have to open the code, write down each time: what you needed and what the card should have said. That list is half the result.
- **Keep the shape.** Copy the original's shape code into `experiments/textures/<object>/model.js` and leave its triangles and its texture layout alone. Replace only how the texture's colours are worked out: hand the kit the patches, their features and a story. The maker's marks (the drum's lettering, the carton's print, the toaster's dial) go through the patch's `paint`.
- **The story** comes from the original: read what its wear code says happened to it, and tell that to the kit in causes. Don't copy its drawing.
- **Ages:** `export const steps = ["lowest"]` and `export const ages = [0, 0.5, 1]`. `make("lowest", { age })` builds one age; no age means 1; `{ clean: true }` means 0.
- **Don't change the kit.** Where it can't do what the object needs, use the one mark of your own the card allows, or leave it out, and write it down.
- **Looking:** `node experiments/tiers/tools/shoot.mjs "oil drum" --quick --root=textures` draws yours beside the original, and `-ages.png` shows the three ages. At most 6 looks an object, ending with one full run without `--quick`.

## Checks

1. **Measured:** for each object, original and kit: the share left plain, only slightly changed and covered. `kit/measure.mjs` may do it; if you can't run it without reading the kit's code, write your own small one in `tools/`.
2. **Blind, original against kit.** Two pictures side by side under neutral names. Ask: which wear looks more like it happened to this object, and why; does either look like patches placed on top; which is the more colourful, and is that better or worse. Four viewers an object: two with the kit on the left, two with it on the right, because the knives' viewers leaned toward the right-hand picture.
3. **Blind, the ages.** The three ages shuffled: put them in order, and say whether the middle one is a real halfway. One viewer an object.
4. **By your own eye,** object by object: where is the kit's version worse than the original, where better?

Viewers see only pictures copied out of the repo under neutral names, and end by saying whether anything but the picture told them what it was.

## Limits

- Write only in `experiments/textures/`: your three object folders, `tools/` and `strangers.md`. No git. Change nothing in `kit/` or outside this folder.
- Plain words; "the owner", never a personal name.

## Done

The three objects draw in a full run with no errors, and `strangers.md` (under 500 words, then the viewers' answers word for word) gives: the measured table, the blind votes, how many lines each story took and how long each object took you, every time the card fell short, what the kit couldn't do for these objects, and a plain verdict for each object: as good as the original, close, or not.
