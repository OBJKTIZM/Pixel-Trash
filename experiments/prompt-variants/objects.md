# Objects

Four objects, each built once with every prompt: 28 models. Each already has a scout model from the control prompt (`experiments/scout/<object>/`), so every object has two control takes to compare against. The builders never open those.

Picked for different kinds of shape, two small and two medium:

| Object | Class | `{triangles}` | `{max}` | `{target}` (F) | `{texture}` | Scout's first take | Why |
|---|---|---|---|---|---|---|---|
| rotary phone | small | 100 to 300 | 300 | 250 | 512 | 265 | A curved body and a handset: a character piece |
| toaster | small | 100 to 300 | 300 | 250 | 512 | 282 | A rounded shiny box with slots and a lever |
| fire extinguisher | medium | 300 to 1,500 | 1,500 | 700 | 1024 | 1,202 | A spun cylinder with a valve, hose and label: an everyday icon |
| teddy bear | medium | 300 to 1,500 | 1,500 | 700 | 1024 | 1,270 | A soft organic body, the weak point of earlier tests |

The classes and budgets are the library's (`library/docs/shared-lists.md`), as in scout. F's targets are a guess from what the owner has seen (most small objects read at 250 to 300) and what the scout medium objects spent (1,200 to 1,400 of 1,500, the cone 894).

Each model is named `<object> <prompt>`, as `rotary phone a`, in a folder `rotary-phone-a/`.

## Round 2 (2026-12-09)

A against H (the control with a target, see [prompts.md](prompts.md)), with more than one take of each, since round 1's two control takes differed by up to 1.5 points on one object.

- **Round 1's four objects:** H three times each (`rotary phone h`, `h2`, `h3`). They are judged against the two control takes already rated (A and scout's first take).
- **Four new objects**, from scout's third batch (built there with the control prompt and no real facts, so scout's take is a third control): A twice and H twice each (`car battery a`, `a2`, `h`, `h2`).

| Object | Class | `{triangles}` | `{target}` | `{texture}` | Scout's take | Why |
|---|---|---|---|---|---|---|
| car battery | small | 100 to 300 | 250 | 512 | 250 | A boxy block with terminals and a handle |
| gas mask | small | 100 to 300 | 250 | 512 | 272 | An organic face piece with lenses and a filter |
| watering can | medium | 300 to 1,500 | 700 | 1024 | 1,284 | A spun body with a long spout and handles |
| boombox | medium | 300 to 1,500 | 700 | 1024 | 1,258 | A boxy body with many small details |

28 builds: 12 on the old objects, 16 on the new.

## Round 3: a detail ladder (2026-12-09)

The owner's ask, after round 2: the rotary phones all look alike, good in texture and details, but "three parts stuck together", maybe because 300 triangles is too few for its curves. So the control prompt (A), word for word, on the rotary phone at three budgets, changing only `{triangles}`. Three takes at each rung, since takes of one prompt differ by up to 1.75 points.

| Rung | `{triangles}` | `{texture}` | Takes |
|---|---|---|---|
| 300 | 100 to 300 | 512 | `rotary phone a` and scout's first take (round 1), and `rotary phone a3` (new) |
| 600 | 300 to 600 | 512 | `rotary phone 600a`, `600b`, `600c` |
| 1,200 | 600 to 1,200 | 512 | `rotary phone 1200a`, `1200b`, `1200c` |

The texture stays at 512 px on every rung so only the geometry changes, and every rung is judged from the small class's distance (0.6 m). 7 builds.

## Round 4: the joins line (2026-12-09)

The teddy bear only, the object whose joins the owner called out. J three times (`teddy bear j`, `j2`, `j3`) against three control takes: round 1's A and scout's first take, and one new (`teddy bear a2`). Same budget as round 1: 300 to 1,500 triangles, 1024 px. 4 builds.
