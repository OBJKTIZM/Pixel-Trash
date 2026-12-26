# Round four: the kit's weak spots

Round three painted all thirteen knives and four objects in new materials ([strangers-2.md](strangers-2.md), `kit/notes-3.md`). This round fixes what they showed. No new objects.

## The fixes, most important first

1. **Wood over a large surface.** The crate is the kit's worst result: blotchy grain, 4% plain and 94% lightly changed, and a halfway age like camouflage. The original (`experiments/scout/wood-crate/model.js`) is quiet grey boards with grain along each board and wear at the edges and nails. Weathered wood needs boards that each run their own grain, silvering that is even where the sun reached, and quiet between the marks.
2. **Faults:** `split` draws nothing and says nothing when `to` is a feature's name, and comes out at half the width asked for. Outdoor ageing leaves near-white streaks on glass that `colour` can't change. An `aged` mark with a `from` doesn't join up on a wrapped side.
3. **Default colours too loud:** orange wood and chips, white scratches on glass. The second builder had to set their own.
4. **Speed:** the crate takes 13 seconds to paint at full age; the others 3 or less.
5. **Three things the knives lack:** a drip or splash with a crisp edge (snap-off cutter), thick plaster with strokes in it (bread knife, putty knife), and a bone material (pocket knife). And the hunting knife's rust is too thin.
6. **Round shapes:** the card should say how to hand the kit "low" and "which way is down" on a shape that isn't flat, since the bear cost 15 lines of working out.

## Then

Run again and compare with round three: the wood crate, the bread knife, putty knife, pocket knife, snap-off cutter and hunting knife, and the wine bottle. Run all twenty once at the end to check nothing else moved; say which did. Copy round three's pictures of those seven to `models/round-3/` first.

You may change the stories of the crate, bottle and the five knives where a fix needs it. Shapes and layouts stay.

## Limits and done

Write only in `experiments/textures/`. No git. No ready-made pictures. Keep the kit small, and say how many lines it grew.

Done: all twenty draw with no errors, `kit/kit.md` is updated, and `kit/notes-4.md` (under 300 words) says what each fix did, with the crate's three numbers before and after, and what is still not right. One picture, `models/round-4-before-after.png`: the seven, original, round three, round four.
