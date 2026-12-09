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

---

# Round 2: the control with a target number

Rated blind by the owner on 2026-12-09. Prompt H is the control, word for word, with "about {target} is usually enough" added to the budget line (250 small, 700 medium). 40 models on eight objects; the owner rated 30 of them on six objects and skipped the rotary phone and the teddy bear, whose takes "all look pretty much the same". One score is missing on each of two models (control A's toaster, reads; scout's boombox, form). The raw ratings are in [sheets/ratings-2.json](sheets/ratings-2.json).

## The averages

Each group is every take of its prompt; *per object* is every score of its takes averaged.

| | Charm | Reads | Texture | Form | **All** | Small objects | Medium objects |
|---|---|---|---|---|---|---|---|
| Control (A, A2, scout's): 17 models | 3.94 | 4.40 | 3.56 | 3.67 | **3.89** | 3.84 | 3.94 |
| H, control with a target: 13 models | 3.29 | 3.86 | 3.07 | 3.07 | **3.32** | 2.93 | 3.71 |

| Object | Control | H | Each take (control · H) | Triangles, control · H |
|---|---|---|---|---|
| Toaster | **4.00** | 3.17 | 4.67, 3.50 · 3.00, 3.50, 3.00 | 268, 282 · 270, 222, 249 |
| Car battery | **4.17** | 2.62 | 3.75, 4.00, 4.75 · 1.75, 3.50 | 208, 246, 250 · 232, 252 |
| Gas mask | **3.42** | 2.88 | 4.00, 2.50, 3.75 · 3.00, 2.75 | 276, 282, 272 · 276, 258 |
| Fire extinguisher | 4.62 | **4.83** | 4.50, 4.75 · 4.75, 4.75, 5.00 | 1,220, 1,202 · 952, 864, 840 |
| Watering can | **3.33** | 2.00 | 2.25, 4.00, 3.75 · 1.25, 2.75 | 1,244, 1,192, 1,284 · 896, 1,064 |
| Boombox | **4.09** | 3.75 | 4.50, 4.25, 3.33 · 3.50, 4.00 | 1,040, 1,168, 1,258 · 734, 1,068 |

## What it says

1. **The target number made models worse and saved nothing where it mattered.** H scored lower on five of six objects (3.32 against 3.89 overall) and lower on every scale. The control stays the best prompt.
2. **On small objects H lost the most, while using the same triangles.** The small objects' counts didn't move (the control already lands near 250), yet H scored 2.93 against 3.84. The likeliest reading is round 1's again: wording about fewer triangles pushes builders toward plainer work even when the count doesn't change ("as few as it needs", E, did the same).
3. **On medium objects H saved about a quarter of the triangles for a small loss** (3.71 against 3.94). Its fire extinguishers, at 840 to 952, scored as well as or better than the controls at 1,200. So some medium objects have room to spare, but a prompt line isn't a reliable way to find it.
4. **Takes of one prompt still differ a lot.** The control's gas masks run 2.50 to 4.00 and its watering cans 2.25 to 4.00; H's car batteries 1.75 and 3.50. One take per prompt says little, which is why this round built two or three.
5. **The watering cans are weak in form under every prompt** (form 1 to 3; every can is 66 to 77 cm long, spout to handle). That's the object, not the prompt.

## The owner's notes on what they skipped

- **Rotary phone:** the texture, layout and details are good, but the phone itself looks like three parts stuck together, not fully modelled. 250 triangles may be too few for a rotary phone's curves.
- **Teddy bear:** all good in detail and about the same, but where legs meet the body is undeveloped, and sometimes the legs float, not attached at all.
- Both are modelling faults (how parts join), not prompt faults. Every prompt in both rounds has shown them.

## What to try next

- **Keep the control prompt as it is, with no target number.** If triangles must come down on medium objects, set it in the budget line's maximum instead and test that, or trim afterward.
- **Joins, for the floating and stuck-on parts.** The bear's legs and the phone's handset show the same fault: parts placed side by side, not joined. A test could add one modelling line to the control (parts meet or overlap where they'd be sewn, welded or moulded together; nothing floats) and see whether the bears and phones improve.
- **A detail ladder on the rotary phone** (250, 500, 1,000 triangles), to see where it stops looking like parts stuck together and whether 300 is too tight a cap for small objects with curves.
- Nothing here changes the library or scout until the owner says so.

---

# Round 3: a detail ladder on the rotary phone

The control prompt, word for word, on the rotary phone at three budgets (100 to 300, 300 to 600, 600 to 1,200), three takes each, texture kept at 512 px. The owner looked at all nine blind on 2026-12-09 and gave notes instead of scores, then closed the test: no more phone builds. The triangle counts were hidden, but the owner could tell which models had more.

## What the owner picked, matched to the budgets

The sheet's numbers are its shuffled order, kept in [sheets/ratings-3.json](sheets/ratings-3.json).

| Sheet | Model | Budget | Triangles | Owner's note |
|---|---|---|---|---|
| 1 | a3 | 300 | 244 | Too minimal |
| 2 | 600b | 600 | 536 | Looks least like a phone in the body (its builder said it looks like an iron) |
| 3 | a (round 1) | 300 | 256 | Among the best bodies |
| 4 | 600c | 600 | 450 | One of the two best dials |
| 5 | scout's take | 300 | 265 | **Best body shape**, and one of the two best handsets |
| 6 | 1200c | 1,200 | 1,084 | The most triangles (the only one with real holes cut in the dial), but not better, maybe worse |
| 7 | 1200b | 1,200 | 984 | One of the two best handsets, among the best bodies |
| 8 | 1200a | 1,200 | 1,002 | One of the two best dials |
| 9 | 600a | 600 | 440 | No note |

## What it says

1. **More triangles didn't make a better phone.** "They all look about the same." The best body is a 300-triangle model (scout's first take); the best handsets are one at 300 and one at 1,200; the most expensive model is no better and maybe worse. Only one at 300 was too plain.
2. **Extra triangles go into the dial, not the body.** With more budget, builders spent it on the finger wheel (the two best dials are at 600 and 1,200), and the body and handset stayed about as they were. Asked for more, they don't fix the shape that made the phones look like "parts stuck together".
3. **No builder used the whole 1,200**; they stopped at 984 to 1,084.
4. **The phone looks like an object that needs its own steer.** What the owner wants (a body and handset that look like one designed piece) depends on where triangles go, and a bare budget doesn't say. That is what a spec's "must show" and shape notes are for, so the lesson for the library is that a character object like this needs more than the bare prompt, not a bigger budget. Maybe an edge case; worth checking on another character object before drawing a rule.
5. **Hiding the counts didn't hide them**: denser models show their density. A blind test of budgets can't fully be blind.

Closed by the owner, 2026-12-09. No more phone builds.

---

# Round 4: the joins line on the teddy bear

Prompt J, the control plus one line ("where parts are sewn, glued, welded or moulded together, they meet or overlap with no gap, and nothing floats"), three times on the teddy bear against three control takes. The owner looked at all six blind on 2026-12-09, gave notes instead of scores, and didn't want to go further with it.

| Sheet | Model | Prompt | Triangles | Owner's note |
|---|---|---|---|---|
| 1 | a (round 1) | Control | 1,410 | **Wins** for design, pose, look, texture and details |
| 2 | a2 | Control | 1,420 | Subpar |
| 3 | j | Joins | 1,448 | Subpar, arms built into the body |
| 4 | j3 | Joins | 1,224 | Subpar, arms built into the body |
| 5 | scout's take | Control | 1,270 | Subpar |
| 6 | j2 | Joins | 1,468 | Subpar, arms built into the body |

## What it says

1. **The joins line did what it said, and no more.** The joins bears' arms look built into the body, but "it just shifted them in rather than changing the design at all." Builders read it as "move the parts closer", not "shape them as one piece".
2. **The best bear is round 1's control**, the same take the owner rated 3.75 then. It used a 1024 px texture; the four new bears all chose 512, which may be part of why its texture and details won.
3. **What the owner wants from joins is a design change, not an overlap.** A bear whose legs grow out of the body, or a phone whose handset and body read as one piece, needs the shapes themselves built differently (one lofted form, shared edges), which one prompt line doesn't bring about.

Closed by the owner, 2026-12-09.

---

# Where the four rounds leave it

- **The bare prompt as it stands (A) is the best tried.** Every change lost to it or tied: no story, no style line, no self-check, "as few triangles as it needs", a fresh prompt, a target number, more triangles, a joins line.
- **The style line carries the form and the story line the texture.** Keep both word for word.
- **Lines about triangles make builders plainer**, whether or not the count changes. Set the budget by the range alone.
- **Takes of one prompt differ by up to 1.75 points.** Judge a prompt on several takes, never one.
- **What the bare prompt can't fix is how character objects are built**: phones like parts stuck together, bears whose limbs are placed rather than grown. Neither a bigger budget nor a joins line changed that. It needs an object-specific steer, the kind a spec gives, or a different way of building the shapes.
