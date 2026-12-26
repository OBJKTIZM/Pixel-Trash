# Survey two: colour

Done 2026-12-25. Swatch sheet: `models/colour-family.png`.

**In short.** Models did get greyer, by about half, and the later briefs asked for it. In the models the owner likes, wear covers some of the main colour but doesn't change it.

## How it was measured

A script built 697 models (all 665 in scout, picked or not, spec-weight's sixteen, sixteen from tiers) and read the colour at 6,000 points spread evenly over each surface. None failed. These are painted colours, with no lighting.

**Colour strength** is how far a colour sits from a grey that is equally light: grey, black and white score 0, the drum's blue 5, its rust 6 to 8, the red paring knife 19. (Technically: OKLCH chroma, times 100.)

No model built after 12-11 is picked yet, so the tables count every model.

## 1. Drift over time

| Built | Models | Average strength | Models with a strong colour (8 or more) on a tenth of the surface |
|---|---|---|---|
| 12-07 to 12-08 | 119 | 5.3 | 44% |
| 12-09 to 12-10 | 145 | 3.8 | 12% |
| 12-11 to 12-23 | 148 | 3.3 | 9% |
| 12-24 to 12-25 | 253 | 2.6 | 1% |

The picked models alone fall the same way: 5.2 on 12-08, 3.5 on 12-09.

Some of that is subject: tyres are grey. So here is each colour against itself, in models showing it on a tenth of the surface:

| | 12-07 to 08 | 12-09 to 10 | 12-11 to 23 | 12-24 to 25 |
|---|---|---|---|---|
| Red | 13.5 | 7.7 | 8.5 | 6.5 |
| Orange and brown | 7.1 | 6.0 | 4.8 | 4.2 |
| Yellow and cream | 5.0 | 5.1 | 4.5 | 3.7 |
| Green | 5.3 | 4.3 | 4.2 | 3.7 |
| Blue | 8.2 | 5.2 | 3.6 | 4.3 |

Red halved. Blue rests on few models (4 to 11 a column).

**When, and the likely cause.** The first drop is 12-09, from Small appliances on. I found no single cause, though that day's Crates and Drums sheets asked for "dull" colours. On 12-24 the Toys sheet told builders to turn reds "chalky greyish brick". From Hand tools on, sheets listed dull tones by value, said to paint them a step darker, and banned anything bright. Seven models use the same red, `#6f3a33`.

The Scraps batch (12-10) shows the way back. The owner called it too grey, it got a colour pass, and it scores 7.0, the highest of any batch.

## 2. The same material in different models

Read from the names in the code (`STEEL`, `RUST`, a comment): 283 of 703 models name one. Most are later models. "Gap" is the distance between two models' versions: about 2 is just visible, 20 is light grey against dark grey.

| Material | Models | Middle | Strength, low to high | Typical gap | Widest | Far ends |
|---|---|---|---|---|---|---|
| Steel | 60 | `#6d6b67` | 0.6 to 1.6 | 11 | 59 | car speaker `#222325`, toaster (tiers) `#c9cdca` |
| Rust | 46 | `#654834` | 4.0 to 7.4 | 4 | 23 | metal fragment `#564437`, rotary phone `#8c461e` |
| Wood | 32 | `#766654` | 2.5 to 8.9 | 8 | 38 | plunger `#716b60`, bread knife (tiers) `#b27c44` |
| White | 16 | `#d8d6c9` | 1.0 to 3.2 | 6 | 24 | clothing heap `#aaa089`, flask `#eceee4` |
| Cream | 39 | `#c1b69b` | 2.8 to 5.7 | 8 | 25 | kite `#9e9684`, soap box `#f0e4d2` |
| Red | 57 | `#7b3f35` | 7.0 to 18.9 | 7 | 26 | tennis racket `#58322d`, bicycle (tiers) `#d3161c` |
| Blue | 44 | `#4b6173` | 2.7 to 8.9 | 11 | 46 | wheel balancer `#46515d`, ice bag `#2d68b4` |
| Card | 7 | `#917659` | 1.7 to 8.3 | 13 | 41 | leaf bag `#785d41`, milk carton (tiers) `#e4dfd3` |
| Rubber | 13 | `#373634` | 0.4 to 7.3 | 8 | 49 | squeegee `#262523`, bath mat `#b2ab9a` |
| Glass | 10 | `#c0c8c2` | 1.1 to 4.5 | 15 | 41 | refrigerant machine `#535b5b`, beaker take 3 `#ced8d6` |

Strength leaves out both end tenths. Names rarely say paint or plastic, so red and blue mix the two.

Steels differ mainly in how light they are. Rust agrees with itself, but on a weak brown: 5, against the hand-painted knives' 10.

## 3. What the liked models do

| Model | Average strength | Main colours, worn |
|---|---|---|
| Oil drum | 4.3 | blue `#415863` on 66%, rust `#5d3825` on 28% |
| Office chair | 1.1 | grey `#43413d`, `#68635d` |
| Toaster | 5.1 | teal `#388d84` |
| Boombox | 10.0 | red `#a8261e` |
| Teddy bear | 9.4 | tan `#b97c44` |
| Kettle | 5.4 | navy `#0e2254` |
| Bicycle | 3.9 | black `#252529`, teal `#2d9689`, rust `#9a5125` |
| Milk carton | 7.4 | white `#e5e0d4`, red `#b3171d` |
| Paper cup | 4.2 | card `#a67e50`, black `#1b1918` |
| Remote | 1.5 | black `#292a2f` |
| Eight hand-painted knives | 2.9 to 10.3 | steel near `#a4a9ae`, with red, yellow, brass or warm wood |

- **Wear covers, it doesn't tint.** The tiers objects and knives can be built clean. Between clean and worn, the main colour moved less than 1 in all sixteen, too little to see. It kept 59% or more of its area.
- **Liked doesn't mean bright.** The chair is almost all grey. They share one clear main colour, and wear that stands apart from it.

## 4. A proposed family

These go in the texture. The plain part of the surface stays **clean**. **Aged** goes where age reached, **worst** where it was hardest. At full age: half plain, 30% aged, 20% worst. At half age: 75, 17 and 8. Half plain is the owner's rule; the other shares are mine.

| Material | Clean | Aged, half way | Aged | Worst | How far aged moves | Taken from |
|---|---|---|---|---|---|---|
| Bare steel | `#a4a9ae` | `#a19f9c` | `#9d958b` | `#864824` | 6 | knives, cleaver's rust; aged amount mine |
| Aluminium | `#b2b5b5` | `#a1a19e` | `#918e88` | `#cfcec6` | 12 | hunting knife, machete; aged and worst mine |
| Brass | `#c4963e` | `#ad8339` | `#967033` | `#709e80` | 13 | pocket and hunting knives; aged amount mine |
| Rust | `#aa6432` | `#98562b` | `#864824` | `#562a18` | 10 | cleaver |
| Painted metal | `#456c7c` | `#496c7a` | `#4d6b78` | `#5d3825` | 1 | oil drum; aged amount mine |
| Wood | `#90542b` | `#754a2e` | `#5b3f2e` | `#d6a470` | 12 | machete, cleaver's raw split |
| Coloured plastic | `#b21412` | `#bd4338` | `#c76357` | `#5c4a35` | 14 | paring knife, milk carton's dirt |
| White plastic | `#e2dccc` | `#d7cdb4` | `#cdbf9d` | `#5c4a35` | 9 | hunting knife, milk carton's dirt; aged mine |
| Rubber, black plastic | `#25262a` | `#353435` | `#454241` | `#5c4a35` | 11 | bicycle, milk carton's dirt |
| Brown card | `#a87e4e` | `#9a7449` | `#8c6a44` | `#654e36` | 8 | paper cup; aged mine |
| White board, paper | `#e4dfd3` | `#d0c2ae` | `#bda689` | `#63533d` | 17 | milk carton |
| Cloth, fur | `#be7e44` | `#ac723f` | `#9a673a` | `#5b3e28` | 9 | teddy bear; aged mine |
| Glass | `#ced8d6` | `#c7ceca` | `#c0c4bf` | `#8a8a7a` | 6 | beaker take 3 |

Paint and plastic in other colours:

| Colour | Clean | Aged paint | Aged plastic | Taken from |
|---|---|---|---|---|
| Red | `#b3161c` | `#a5332e` | `#c97168` | milk carton |
| Orange | `#c65b1c` | `#b9653a` | `#d49172` | traffic cone (spec-weight) |
| Yellow | `#e4ac14` | `#dbaf4e` | `#e8c784` | snap-off cutter |
| Green | `#3f7a3c` | `#4a7747` | `#7c9f79` | mine |
| Teal | `#358d84` | `#4a8a83` | `#7eada7` | toaster |
| Drum blue | `#456c7c` | `#4d6b78` | `#7e959f` | oil drum |
| Navy | `#0d2255` | `#13244c` | `#506082` | kettle |

**My choices.** Aged paint loses a fifth of its strength; the drum lost a third, the toaster, boombox and kettle none. Aged plastic goes paler and loses two fifths, as the paring knife does. Steel, card and wood have one clean colour each, though real ones vary. The liked set has no green or glass, so the beaker stands in.

**Not tested.** No model has been painted with these yet.

## What the kit should do

1. Keep the plain surface at its clean colour at every age. Age changes how much is covered.
2. Take steel, rust and the rest from one list, so no model invents its own.
3. Drop the dull tone list and "paint a step darker" from future briefs. The owner decides.
4. Let grey things be grey. Check that the main colour survives, not that every model scores high.

## Files

`tools/colour.mjs` measures, `drift.mjs` sorts by batch, `materials.mjs` reads the names, `family.mjs` holds the family and draws the sheet. Raw numbers are in `results/`; a kit can read `family.json`.
