# The stranger test, second set

Four objects painted from the kit's card alone, 2026-12-25. Verdicts are one pair of eyes.

| Object | Verdict | Story lines | Looks |
|---|---|---|---|
| Wine bottle | As good. The damp label beats the original's | 11 | 3 |
| Car tire | Close. Rust and bald patch louder than the original's | 15 | 3 |
| Teddy bear | Not as good. Dirt works; the burst seam is a thin slit | 10 | 3 |
| Wood crate | Not as good. Blotchy grain | 7 | 4 |

| Plain / slight / covered, % | Original | Kit |
|---|---|---|
| Bottle | 72 / 23 / 6 | 56 / 30 / 14 |
| Tire | 46 / 41 / 13 | 57 / 26 / 17 |
| Bear | 74 / 6 / 20 | 78 / 8 / 15 |
| Crate | 40 / 40 / 20 | 4 / 94 / 2 |

Only the bear's original can be built clean, so the other "original" figures are rough.

**Ages:** four viewers, four right orders. Halfway leaned old on all but the crate, whose halfway looked like camouflage.

## Where the card fell short

- `split`: `to` takes only a written point. A feature's name gives a vague error or, with `fork: 0`, draws nothing and says nothing. `wide: 24` came out about 12 mm.
- `aged` outdoors leaves near-white streaks on glass that `colour` can't change. Indoors has none.
- `wraps` doesn't join an `aged` mark that has a `from`. I hid the tire's join in the mud.
- Default colours were too loud (orange wood and chips, white scratches on glass), so I set my own.
- The crate takes 13 s to paint at full age, the others 3 s or less.

The card changed twice meanwhile: `lived`, then "bleached in streaks". I added `lived` and ran all four in full again. Only the bear changed, slightly; its viewer saw the earlier version.

## What the kit can't do

- **See-through glass:** no. The original is solid too.
- **Pile and fur:** no. The bear's clean fur is the original's, passed through `paint`. Its lacing and denim patch are missing.
- **Tread:** grooves are `paint` too. The kit can cover them, not wear them down.
- **Round shapes:** "low" and "paw" had to be worked out from the shape, about 15 lines of code.
