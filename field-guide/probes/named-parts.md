# Named parts in the probes

- **Rule:** [builder notes](../../library/docs/builder-notes.md#naming-and-markers), "Naming and markers" (proposed 2026-12-05 in map part 3; moved to the builder notes 2026-12-07).
- **Done:** 2026-12-06, for backlog phase 3, "Named parts" (the owner's go-ahead).
- **Built:** all 12 probes, each whole model, each pick build and each damage. Evidence: `namedParts` in each `results.json`.
- **Result:** every model of all 12 probes gives every mesh a name the rule allows.

## How a build gives the names

| Where | What it holds |
|---|---|
| `mesh.userData.part` | The mesh's spec name, such as `"body"`, `"crown cap"` or `"caster 2"`. Several meshes can share one name. For example, the range's oven door 1 includes its hinge. |
| `group.userData.parts` | Every name the model uses, once each |
| `mesh.name` | Unchanged: the probe's own working name, which the measuring code still uses. An export should use `userData.part`. glTF keeps `userData` as `extras`. |

- **Repeats:** pieces with the same name get numbers. Front first (+Z), then left to right as you face the front (−X first). An unrepeated piece has no number.
- **Building:** `build()` takes no new options. The helper `nameParts(group, partOf)` in `tools/probe.js` does the naming. Each build gives it a small map from its mesh names to the spec's words (`PART_OF` at the end of each `build.js`).

## The check

`probe.html` gathers the words a spec gives each variant:
- the main shape, "body";
- each loose or fixed part's words before the first comma;
- each layout line, and the pieces in the layout's front line.

These are the rule's own sources. A pick's name or option, a switch's name, or the start of a size's name only links a piece to its controls. The check accepts these, but lists them apart under `linkedOnly`. A name from none of these sources fails. So does a mesh with no name.

## What the rule doesn't cover

These are suggestions for the owner. The probes changed nothing in the library.

| # | What the probes met | What they did | Suggestion |
|---|---|---|---|
| 1 | **Pieces a pick makes.** The beer bottle's crown cap, cork, foil wrap and wax dip. The bag's closure. The range's glass top and drip pans. The hand truck's p-handle bar and loop. The refrigerator's handles and coil. | They took the option's words, the pick's name, or the name of the part they belong to. The drip pans became "burner N" ("burners … with their grates or drip pans"), and the p-handle became "handle", its layout line. | Say which name a pick's piece takes: the option's words (as for "crown cap") or the pick's name. |
| 2 | **Pieces a switch makes.** The bottle's neck label, the paint can's grip and the sandbag's sand spill. | They took the switch's name before the first comma. | Say that a switch's piece takes the switch's name, as a loose part takes its phrase's words. |
| 3 | **Parts named only by a size.** The drink can's lid (the size "lid below rim") and the range's legs (the size "leg height", and the join "on legs"). Neither is a part phrase. | They took the size's leading words. | Add them as fixed details, or let a size's leading words name a part. |
| 4 | **A named piece of the main shape.** The filled trash bag's and the sandbag's neck: each is a size and a must-have, but the same film or cloth as the body. | Named "body", as the rule says. The browser can't pick the neck alone. | If the neck should be clickable, the rule could let a piece of the main shape that a size names keep that name. |

## What the probes didn't do

- **Repeats that share one mesh.** These are numbered pieces by the rule, but each probe builds them as one mesh:
  - the lawn chair's front legs, back legs, arm rests and webbing;
  - the paint can's ears;
  - the range's legs;
  - the refrigerator's hinge covers;
  - the shopping cart's side tubes and corner bumpers.

  So each keeps its plural phrase as one name. Splitting them would also change each probe's measuring code. That is left for a later round, if the browser needs one leg on its own.
- **Empty markers** for a piece moved into the texture came with the triangle steps (2026-12-06, [steps.md](steps.md)). The hand truck's valves and ratchet, the cart's coin lock and the fridge's hinge covers leave one at a step down. The check counts them like any piece.

## Changes to the probe tools

- **`probe.js`:** a new `nameParts` helper.
- **`probe.html`:**
  - a new `partCheck`, saved as `namedParts` on each model, pick build and damage;
  - the "ends" shot now leaves a gap for a build that stops. `ends()` already lists why. Before, one stopped build ended the lawn chair's whole run.
- **`run.mjs`:** the summary line gives "named parts pass X of Y".

## Older reports and the new results

Rerunning all 12 also brought in two checks added to the tools in earlier rounds: the range ends check and the layout check across all states. Nine probes' `results.json` files now have range ends their reports don't describe. The paint can's and the refrigerator's damage layout now passes, where their reports say it failed. Their reports describe the last re-probe and stay as they were until each object is probed again.
