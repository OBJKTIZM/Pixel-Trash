# Findings

Rated blind by the owner on 2026-12-09: 32 models (seven prompts and scout's first take, four objects), each 1 to 5 for charm, reads as the object, texture, and shape and form. One score is missing (control A's rotary phone, charm). The raw ratings are in [sheets/ratings.json](sheets/ratings.json).

**One model per prompt and object is a small sample.** The two takes of the control prompt (A, and scout's first take) differ by up to 1.5 points on one object (the teddy bear, 3.75 against 2.25). So only a gap bigger than that, or one that holds on every object, counts.

## The averages

Each scale from 1 to 5, averaged over the four objects. *Per object* is the four scales averaged.

| Prompt | Charm | Reads | Texture | Form | **All** | Phone | Toaster | Extinguisher | Bear | Triangles (medium objects) |
|---|---|---|---|---|---|---|---|---|---|---|
| A. Control | 4.0 | 4.0 | 3.75 | 3.5 | **3.80** | 3.0 | 4.0 | 4.25 | 3.75 | 1,220 / 1,410 |
| Scout's first take (control) | 3.0 | 3.5 | 3.0 | 3.0 | **3.13** | 3.0 | 3.0 | 4.25 | 2.25 | 1,202 / 1,270 |
| D. No self-check | 3.5 | 3.75 | 3.0 | 2.75 | **3.25** | 3.0 | 3.75 | 4.0 | 2.25 | 1,244 / 1,380 |
| F. Fresh prompt | 2.75 | 3.0 | 3.5 | 2.75 | **3.00** | 1.75 | 4.0 | 3.5 | 2.75 | **724 / 724** |
| B. No story | 3.0 | 3.25 | 2.0 | 2.5 | **2.69** | 1.75 | 3.5 | 4.0 | 1.5 | 1,094 / 1,420 |
| G. Bare bones | 3.0 | 3.0 | 2.0 | 2.75 | **2.69** | 1.5 | 3.5 | 3.75 | 2.0 | 1,020 / 1,304 |
| C. No style line | 2.0 | 2.25 | 2.0 | 1.5 | **1.94** | 1.75 | 1.25 | 3.25 | 1.5 | 1,104 / 1,364 |
| E. Fewer triangles | 2.0 | 2.75 | 1.75 | 1.25 | **1.94** | 2.0 | 1.25 | 2.5 | 2.0 | 1,080 / 1,492 |

## What it says

1. **The bare prompt as it stands is the best of the seven.** The two control takes average 3.45 together, and no change beat them overall.
2. **The style line matters most.** Without "Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length." (C), models fall to 1.94, lowest on every scale and below both control takes on all four objects. Its toaster is a plain box with blotchy rust.
3. **"As few triangles as it needs" hurts, and doesn't save triangles.** E scored 1.94, with the worst shape and form (1.25), below both controls on all four objects, yet three of its four used nearly the full budget. The wording seems to push builders to plainer shapes while they still fill the budget. Don't use it.
4. **The story line is where the texture comes from.** Without "found as junk after the end of the world" (B), and with nothing but the mechanics (G), texture drops to 2.0 (control 3.0 to 3.75). The builders' notes agree: those models came out new or lightly worn.
5. **Looking at its own pictures made little difference.** D (no self-check) scored 3.25, inside the two control takes. D builders cost about the same. One D builder said it couldn't confirm a hose cleared the body, so looking still catches mistakes, just not ones that moved the ratings here.
6. **A target number halves the triangles at a modest cost.** F, written from scratch with "about 700 triangles is usually enough", built the extinguisher and the bear at 724 where the others used 1,000 to 1,500, and scored 3.0 overall, with the second-best texture (3.5). Its extinguisher (3.5) fell short of the controls (4.25); its bear (2.75) sat between them. It was weak on the phone (1.75), and it cost the most tokens (100,000 a model on average).

## What to try next

- **The control prompt plus a target number** ("about 250 triangles is usually enough" for small, about 700 for medium), changing nothing else. F suggests a target saves half the triangles on medium objects; adding it to the best prompt would show whether the quality holds when the rest of the wording stays.
- **Keep the style line and the story line word for word** in any prompt the library uses. They carry the form and the texture.
- **Real sizes still drift without facts:** the teddy bears ran 32 to 43 cm tall. The scout batches that gave a line of real facts fixed this.
- Nothing here changes the library or scout until the owner says so.
