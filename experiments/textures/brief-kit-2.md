# Kit brief, round two

One round of fixes, from two tests: the four knives, and a second builder who painted an oil drum, a toaster and a milk carton from the card alone ([strangers.md](strangers.md)). Read that file first, and look at `models/kit-strangers.png` and `models/kit-three-ways.png`.

## Where the kit stands

- **As good as by hand:** cleaver, hunting knife, toaster.
- **Close:** oil drum. Its rust edges and runs are better than the original's, but the paint between looks new.
- **Worse:** machete (sap is a block, not a smear), paring knife (stain is a rough band, not a soft tide), milk carton (mud like cracked rock over the lettering; the original won 4 to 0).

## The fixes, most important first

1. **A material ages, not only its marks.** The original drum, the owner's bar, measures 25% plain, 31% slightly changed and 44% covered against a clean drum. The kit's drum is 64 / 3 / 34. So the bar has a lot of surface that is lightly aged: chalked, scuffed, dulled paint. The kit has none, which is why its drum reads as new paint with rust on it. Give every material its aged state from `results/family.json` (clean, aged, worst), and let age move part of the plain surface to it: about 30% at full age, as the colour survey proposed. It must not be a wash: it comes in patches with a shape and a reason (the side that faced up, the band where drums rub, the faces that stick out), it keeps the material's own colour readable, and at least a third of the surface still stays truly clean. Check it against the original drum's three numbers and by eye.
2. **A mark that thins to nothing:** a smear, and a soft tide. The machete's sap and the paring knife's acid stain need it. Crisp where the stuff stopped, thinning away where it was wiped or drained.
3. **Wet that soaks instead of covering.** On card, paper, cloth and wood, damp and thin dirt stain the material and leave the print readable through them. Only thick stuff hides print. Lettering should fade and stain with its board, not vanish under rock.
4. **The card's 13 shortfalls,** listed in `strangers.md`. Fix the kit where it is wrong (a list given to `on`, `ran` at half its length, `split` and `knocked` ignoring `colour`, the hard cut at the end of a `stretch`, the arch on a long `crevice`, knocks piling up on a point, `rubbed` along a fold as a solid strip) and the card where it is silent (`down` on a flat lid, `mmPerDot` when scales differ, `coarse`, the sign of `crisp`, how many marks a big object needs).
5. **Nothing fails silently.** A feature name the patch doesn't have, an option the cause doesn't know, a list where one name is wanted: each throws an error that says what was wrong.
6. **Shine, if it comes cheaply.** Rust shines like the steel round it. If `kit.at` can also say how rough and how metallic the point is, a model can draw those into its own maps, as the toaster already has one. Leave it out if it grows the kit much.
7. **`kit/measure.mjs`** should measure any model in `sources.json`, not only knives, and not overwrite a result without being asked.

## Then run all seven again

The four knives and the three objects in `experiments/textures/`. You may change their stories where a fix needs it: the drum gets its paint's ageing, the machete its smear, the paring knife its tide, the carton its soaking damp. Keep each object's shape and layout as it is.

Make a before and after: copy the current pictures of the seven to `models/round-1/` before you change anything.

## Checks

- **Measured:** plain, slightly changed and covered for all seven, before and after, beside the hand-painted or original version.
- **Your own eye,** object by object: better, same or worse than round one, and against the original.
- **No votes this round.** The viewers lean to one side of the picture, and they are not blind: the project's notes load for them. The owner will judge by eye.

## Limits

Write only in `experiments/textures/`. No git. Change nothing outside it. No ready-made pictures. Keep the kit small: if a fix needs more than its share of code, say so and stop.

## Done

All seven draw in a full run with no errors. `kit/kit.md` is updated and still under 120 lines. `kit/notes-2.md` (under 400 words) gives the before and after table, what each fix did, what you left out and why, and what the kit still can't do. End with a short report of the same.
