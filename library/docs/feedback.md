# Feedback on models

Started 2026-12-04, when new specs paused (map, Zoom levels). The owner looks at the models in the [library browser](../browser/README.md) and says what looks wrong. The manager writes each note here and works out where it belongs:

- **Build:** the spec is right, and the model got it wrong. It goes to the build manager.
- **Spec:** a fact about this one object. It goes in its spec.
- **Recipe:** true of everything built the same way. It goes on the recipe page.
- **Shared:** true of every object. It goes in the shared lists or the map.

A note that holds for a recipe or for every object is worth the most, since one fix improves many models. Each change made from a note is proposed until the owner agrees it. Done means the change is made and a rebuilt model shows it.

| Date | Object | Model | What the owner saw | Goes to | Change | Done |
|---|---|---|---|---|---|---|
| 2026-12-05 | Bottle cap | draft 0.2 | The damaged cap's design needs rework | Spec, then build | Draft 0.3 already changed bent: the back side lifts, so the fold faces the camera instead of going edge-on, and flattened takes the shared damage numbers. The build manager checks the rest when rebuilding | |
| 2026-12-05 | Beer bottle | draft 0.5 | The label glitches against the bottle's surface | Shared | How far a label sits off the surface, and how it wraps, for every object with labels: the Labels item in the [backlog](backlog.md) | |
| 2026-12-05 | Beer bottle | draft 0.5 | The inner walls look over-modeled | Recipe | The spun profile's inside follows only the rings where the outline turns, one wall in, with a flat floor: a straight body is one band. Proposed on the [spun profile](recipes/spun-profile.md) page, step 3 | |
| 2026-12-05 | Beer bottle | draft 0.5 | The damage needs refining | Shared, then build | The shared damage table now says how far chipped, shattered and snapped go (agreed 2026-12-05), and draft 0.6 lets snapped points vary between a sixth and a third of the shoulder. The build manager rebuilds from these | |
| 2026-12-05 | Beer bottle, bottle cap | draft 0.5, 0.2 | Wants closures besides the crown cap: cork, cap, wrap and wax | Spec | The Cap variants item in the [backlog](backlog.md) | |

The Model column names the spec draft the model was built from, since a note on an old build may already be fixed in the spec.
