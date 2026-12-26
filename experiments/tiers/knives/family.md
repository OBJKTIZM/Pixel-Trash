# The knife family

One set of rules and one generator, [family.js](family.js). A knife is a description of about 20 lines, and the generator builds it at two steps, `"lowest"` and `"one up"`.

## The one shape

Every part of every knife is the same thing: **a slab**, an outline seen from above with some thickness.

- A **blade** is a slab that thins to nothing at its edge.
- A **handle** is a slab with its long edges cut off: a flat top, a flat bottom, and sides that slope out to a ridge halfway down.
- A **block** is a small handle: a ferrule, a slider, a raised rib, a bolster, a guard.

## Words

**Blade:** spine (thick back), edge, tip, heel (where the edge ends near the handle). **Handle:** butt (its far end). **Joint:** where they meet. **Rail:** the line of corners down one side; every slab has a spine rail and an edge rail. **Marks:** what is painted on a new knife. **Wear:** what happened to it.

## Rules every knife follows

1. It lies flat. x runs from butt (-) to tip (+), 0 at the joint; z from spine (-) to edge (+); millimetres.
2. The profile is the knife. Spend corners on it, and on nothing else.
3. What a corner costs: 2 triangles on a blade's edge, 4 on its spine, 6 on a handle or block. A block of four corners is 20.
4. A corner may wait for one up only if leaving it out moves the outline by less than about 1.5 mm. Otherwise painted lines that follow the outline go astray. So a waist, a finger notch or a tip belongs in the lowest step.
5. A blunt or rounded tip needs its corners at the lowest step. A single corner turns any knife into a spear.
6. Teeth and nicks are cut out of the texture along the edge, where the blade has no thickness. They change the outline and cost no triangles.
7. Marks are paint. A block that waits for one up is painted on the handle at the lowest step, in its own place.
8. Wear is said as a kind, a place, a reach and a cause. The cause is a comment beside it: if you can't write one, leave the wear out.
9. It lies the way its weight makes it: the generator finds the balance point and rests the knife on the two low points either side.

## What a description can say

| Field | Meaning |
|---|---|
| `texture` | `[wide, high]` in pixels. All parts share it at one scale, as large as fits |
| `seed` | Changes the ragged edges of the wear, nothing else |
| `blade.spine`, `blade.edge` | The two rails, `[x, z]` from handle to tip. `[x, z, 1]` arrives at one up. If both end on the same point the tip is pointed; if not, it is blunt |
| `blade.thick` | `[at the joint, at the tip]`, along the spine |
| `blade.grind: "front"` | The edge is the far end, not the side (a scraper) |
| `blade.teeth` | `{ from, to, pitch, deep }`, and `shape: "scallop"` for a bread knife |
| `blade.holes` | `[[x, z, r]]`, real holes cut out of the texture |
| `blade.fold` | Degrees, for a folding knife: turned round 0, 0 toward its own edge |
| `facing` | Degrees, turns the whole knife on the ground |
| `handle.spine`, `handle.edge` | Its two rails, butt to joint |
| `thick`, `bevel` | Full thickness, and how far the edges are cut in. `[long sides, ends]` for a guard or a flat butt |
| `crisp` | Hard folds (cast metal). Left out, the shading is round (wood) |
| `made`, `colour` | `wood`, `plastic`, `steel` or `cast`, and the clean colour |
| `blocks` | A list, each with a `name`, rails, `thick`, `bevel`, `made`, `colour`, `step: 1` if it waits for one up, and `lift` if it sits on the top face |
| `marks` on any part | `rivets` (`slot` makes a screw), `hole`, `tang`, `seam`, `grind`, `label`, `stamp`, `ribs`. `long` makes a rivet or a hole oval. A `seam` with `side`, `from`, `to`, `wide` is a slot. A `grind` can start at `from`, or run along the `spine`. `ribs` with `line` and `lean` are scored lines |
| `wear` | A list, each `on` one or more parts |

**Wear kinds.** Spreading: `rust`, `food`, `grime`, `scorch`, `filler`, and `chipped` (label gone, bare handle showing). They take `at`, `reach`, `lie` (the size of the ragged tongues, along and across), `hug` (how much it clings to the rim), `strength`, `colour` (one, or `[thin, thick]`). `heat` colours steel from straw to blue (`from`, `to`, `lean`). `lost` is a missing rivet's hole. Lines: `crack` (`from`, `to`, `wide`), `scratches`. Outline: `nicks`, a list of `[x, wide, deep]`.

**One part of a knife:** `build(knife, step, { only: ["handle"] })` gives single parts, for a knife standing in something. The knife block does this.

## What it can't say

- **Marks and wear with a character of their own.** Wear is soft blots. A crisp rust line, a clear maker's mark or uneven leather rings must be drawn for that knife. This is the main limit: see [notes-2.md](notes-2.md).
- **A corner that moves between steps.** One up can add corners, not shift or drop them.
- **Anything not lying in one flat plane:** a bent blade, a curled corner, a handle that curves up, a loop of wire. A blade can fold out, but folded shut would need one slab inside another.
- **A real hole in a handle.** There it is paint. In a blade it can be cut.
- **Words, or different paint on each side.** The top and the underside share one patch of texture.
- **A round handle,** or a thickness that changes along it. The section is always six-sided.
- **A hollow** such as a slot the blade slides in, a scooped scale, or the ground hollow at each scallop.
- **A blade ground from both sides,** such as a dagger. One rail is always the thick one.
