# Outline points in the probes

- **Rule:** [map part 6](../../library/docs/map.md), outline editing (proposed 2026-12-05), and the [spun profile](../../library/docs/recipes/spun-profile.md) recipe's step 2 for the curve middles.
- **Done:** 2026-12-06, for the backlog's "Which size moves each point" (the owner's go-ahead).
- **Built:** the nine probes whose recipe the rule names points for, every whole model. Evidence: `outline` on each model in `results.json`, and `shots/curve-*.png` for the curves.
- **Result:** every whole model of the nine passes: 73 of 73. Nothing else in the results changed.

## How a build gives the points

| Where | What it holds |
|---|---|
| `group.userData.points` | Every point a drag may move: `{ id, mesh, kind, at }`, with `at` in metres in the model's own space. A ring's point is its front point (+Z). A bend or end is the tube's middle line there. A row line's point is its middle, on the front face, with `span`, its left and right ends in x. |
| `kind` | `ring` (a spun profile), `bend` or `end` (a tube frame), `row` (a panel box) |
| `curve` | On a curve's middle ring only: `{ out, up }`, each 0 to 1. `out` runs from a straight line between the two rings round it (0) to the wider ring's radius (1); `up` runs from the lower ring (0) to the upper (1). Those are the recipe's limits. |
| `build(spec, { curves })` | Moves a curve's middle ring: `{ "shoulder middle": { out: 0.6, up: 0.5 } }`. Left out, the ring sits where the probe's guess puts it, and its `curve` reports that guess as a setting. |

**Which size moves each point** comes from `pointSizes(build, spec, options)` in `tools/probe.js`. It's worked out rather than written by hand, so it always matches the build:
1. It builds the model with every size the variant has passed in, so shares stop following their parents.
2. It nudges each size alone by a tenth of a mm and rebuilds.
3. Each point that moves gets that size in its `sizes` list, as `{ size, move, range, of }`:
   - `move` is how far the point goes, in mm per mm of the size, as [x, y, z].
   - `range` is the size's range in mm. It is `null` when the size has none: then the point only follows that size's parent, `of`, or stays fixed.
4. The size that moves the point most comes first. A point with an empty list stays put.

The browser can call `pointSizes` itself after each change: it takes the same options as `build()`. A drag then becomes size changes. Use `move` to find the size, or two sizes, that carry the point where it was dragged, and stop each at its `range`.

The pivot stays at the base's middle. So a size that grows one side also shifts the rest by half, and `move` includes that shift.

## The points

| Probe | Recipe | Points on the first variant | Draggable through a ranged size | Curves |
|---|---|---|---|---|
| Beer bottle | spun profile | 8 rings | 8 | shoulder middle |
| Bottle cap | spun profile | 3 rings | 2 | none |
| Drink can | spun profile | 7 rings | 6 | foot curve, shoulder curve |
| Paint can | spun profile | 6 rings | 6 | none |
| Hand truck | tube frame | 27 bends and ends | 27 | none |
| Lawn chair | tube frame | 16 bends and ends | 16 | none |
| Shopping cart | tube frame | 26 bends and ends | 26 | none |
| Range | panel box | 5 row lines | 5 | none |
| Refrigerator | panel box | 5 row lines | 5 | none |

The soft lump (the filled trash bag, the sandbag) and the folded sheet (the cardboard box) give no points. The rule names none for them, so the check reads "none (recipe)".

What the probes chose where the rule leaves room:
- **Tube frames:** a path's two ends and every corner where it turns more than a degree. The lawn chair builds each corner as two short angled joints, so its points come from the layout's own corners instead: a brace's bend at the foot, a leg's top, the seat and back frames' ends and bends, each on both sides. The hand truck's cross straps bow, so their middle points count as bends.
- **Panel boxes:** each row's top and bottom edge, and the toe kick's or toe grille's top. A row split into two doors is one row line.
- **The paint can's six rings:** the spec gives only their count, so the probe named them after the seams: "bottom seam bottom" up to "top seam top".
- **Damage:** damaged models carry no points. Outline editing works on the whole model, and damage comes after it.

## What the spec or rule could add

These are suggestions for the owner. The probes changed nothing in the library.

| # | What the probes met | Suggestion |
|---|---|---|
| 1 | **Row lines can't be dragged on their own.** The range's oven door and drawer, and the fridge's freezer door, are sizes with no range. So the line between two rows moves only with the box's overall height. | Give those sizes ranges, or say that a panel box's row lines only scale with the box |
| 2 | **A curve at its outer limit reads as a corner.** "All the way out" with one middle ring makes a step in the outline, not a round (`shots/curve-longneck-12-oz-shoulder-middle-round.png`) | Stop the outer limit at about 0.8, or say that a full round needs more rings |
| 3 | **Some rings move only with sizes that have no range:** the drink can's foot edge (foot diameter), the bottle cap's skirt edge (crimped diameter), and the bottle's lip width (finish diameter). They follow their parent and can't be dragged themselves. For the lip, that is right: the finish is a standard size. | Nothing, unless one of them should be draggable |
| 4 | **No points for soft lumps or folded sheets** | Say whether a bag's or box's outline is editable at all, and with which points |
| 5 | **The paint can's rings have no names** | Name the six rings in the spec, as the bottle and can do |

## Changes to the probe tools

- **`probe.js`:** `point`, `pathPoints`, `curveMiddle`, `curveOf` and `pointSizes`.
- **`probe.html`:** `pointCheck`, saved as `outline` on each whole model. It also checks that each curve middle lands where `curves` asks, at both ends of its limits.
- **`run.mjs`:**
  - the summary line gives "outline points pass X of Y";
  - two shots per curve, at its straight and round ends.
- **Builds:**
  - the nine builds mark their points;
  - the bottle and the drink can take `curves`;
  - the drink can's foot and shoulder middles now come from `curveMiddle`, at the same place as before.

## After the agreed answers (2026-12-06)

The owner agreed answers to the findings above. The bottle was rerun, and the drink can, paint can, range and refrigerator were re-probed on their new drafts. The other probes wait for their next round.

- **Curves stop at about 0.8 out.** `curveAt` in `tools/probe.js` places a curve's middle ring and gives the point's `curve` a `max`: 0.8, or the build's own place when that is further out. The check asks for `max`, and expects a request for all the way out to stop there. The curve shots now show the straight end and the `max` end. The bottle and the drink can use it.
- **Row lines drag with the new ranges.** The range's oven door and drawer lines move with their own sizes now. The fridge's freezer door lines move with each variant's own share and range.
- **A tool fix.** `rangeOf` used to read only the object's size. A variant's own share and range were lost, so the bottom freezer's line showed the wrong range. It now takes the variant's. A variant share with no range of its own has none, like the early range's height: its line only follows.
- **The paint can's rings** take the spec's names. Written as the probes write ring ids, they are the same ids as before: `bottom seam bottom` to `top seam top`.
- **No points on soft lumps or folded sheets:** the check already read "none (recipe)".

What this round found:
1. **A line between columns,** like the one between a side by side fridge's two doors, moves with a ranged size. The probe marks it as a point. Map part 6 names only row lines.
2. **Variant shares with no range.** The early range's height share (1.508) and the European's (1.0) lie outside the object's range and have none of their own, so their lines can't be dragged.

## After the six rule answers (2026-12-06)

Six probes were re-probed on their current drafts. What changed for points and names:
- **The named parts check takes a size's whole name.** It used to take only a size's first words, so the bags' `neck` was refused. A must-have piece that a size names keeps that size's whole name.
- **The lawn chair** marks 16 bends and ends, all draggable. Its frame is now a kite: the front legs, back legs and seat frame cross at pivots, printed as 8 markers, so it folds flat.
- **The hand truck** marks 23 points (29 with the convertible's caster bar), and **the shopping cart** 26: the bends and ends of every tube, strap, rim wire and gate frame. All draggable.
- **The bags and the cardboard box** have none: a soft lump and a folded sheet name no points ("none (recipe)").
- **Column lines drag like row lines:** the answer agrees with what the probes already built.

## The first wave (2026-12-07)

- **The car tire** marks the spec's 12 rings, all draggable, with 4 curve middles (each sidewall and each shoulder).
- **The office chair** marks 26 points on the task chair, 28 on the executive and 30 on the mesh back: the legs, column, spine, arms and the mesh frame's corners. All draggable. Every point also moves with the base diameter and leg width, because the pivot is the middle of the wheels.
- **The wood pallet and pizza box** have none: neither the boards recipe nor a folded sheet names points ("none (recipe)"). The pallet suggests stringer ends, notch edges and deck edges as candidates.

## Wave 1 on draft 0.3, and the oil drum and shopping bag (2026-12-07)

- **The oil drum** marks its 12 named rings, all draggable. On the open head, the clamp ring (sealed) or the curl (opened) takes the top chime's two rings.
- **The car tire and office chair** are as before. The chair's points no longer include the crown's or the curved back's, which draft 0.3 took out.
- **The shopping bag, pizza box and pallet** have none ("none (recipe)").

## The milk carton and chip bag (2026-12-07)

- **Both have none** ("none (recipe)"): a folded sheet and a soft lump name no points.
- *Draft 0.3 quick checks:* still none.
