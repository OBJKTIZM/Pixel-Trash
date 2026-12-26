# Notes: the kit, round two

2026-12-25. Before and after: `../models/kit-before-after.png`.

**Verdict:** five are better than round one, two about the same. The drum now looks old, but isn't yet equal to the original.

## Measured: plain / slightly changed / covered, %

| | By hand or original | Kit, round one | Kit, round two |
|---|---|---|---|
| Oil drum | 25 / 31 / 44 | 64 / 3 / 33 | 37 / 29 / 34 |
| Toaster | 93 / 2 / 5 | 95 / 1 / 3 | 86 / 10 / 3 |
| Milk carton | 77 / 1 / 22 | 74 / 3 / 24 | 59 / 18 / 24 |
| Cleaver | 70 / 10 / 21 | 66 / 7 / 27 | 56 / 14 / 30 |
| Machete | 62 / 5 / 34 | 60 / 4 / 36 | 47 / 17 / 36 |
| Paring knife | 57 / 7 / 36 | 61 / 6 / 33 | 49 / 17 / 34 |
| Hunting knife | 65 / 6 / 29 | 58 / 11 / 32 | 47 / 23 / 30 |

The other six originals have little light ageing, so the kit's now have more than theirs. `aged` turns it down.

## By my eye, against round one

- **Better:** drum, machete (the sap is a smear), paring knife (a soft tide), carton (readable lettering).
- **A little better:** cleaver.
- **Same:** hunting knife. Toaster: its corner rust sits better, but the new grime is a bit messy, and the original's rust is bolder.

## The fixes

1. **Ageing:** a new cause, `aged`, on by default. The survey's aged paint moves too little to see, so I made it darker.
2. **Smear and tide:** `as: "smear"`, `as: "tide"`.
3. **Soaking:** automatic on wood, card, paper, cloth and leather.
4. **The 13 shortfalls:** fixed, or explained in the card.
5. **Mistakes:** 21 tried, all stopped with a clear message.
6. **Shine:** `kit.at` gives it. Only the toaster has a map to use it.
7. **Measuring:** any object; saves only when asked.

The code grew from 430 to 535 lines.

## Left out

- Shine on the other six: each needs a second texture.
- Rust that joins across a wrapped side.

## Still can't

- Make the drum's soft rust clouds. Its thick rust still looks a bit like camouflage.
- Vary ageing much: on big plain paint it looks cloudy.
- Add a mark without changing the pattern of those after it.
- Raise or sink anything.
