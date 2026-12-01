# Demo notes

Status on 2026-12-01: 98 of 98 demos built, and all 98 converted to the platform (`build-plan.md`). What conversion dropped is in `dropped.md`. Each was run through `tools/check.mjs` and looked at in screenshots. The owner hasn't reviewed them all yet.

## Checked
- All 98 pass the checker: they open, every tool is used, they zoom where they should, nothing shifts, and they don't scroll sideways on a phone-size screen.
- On an Apple M4 Max in Chrome, all 98 show their first content in under 1.1 s (typically 0.1 s). Longer work, such as bakes, may still be running after that.

## Not checked
- Real phones and touch, other browsers, other graphics cards, and screen readers.
- Dragging in most cards, the color picker in Tint masks.
- Sounds in Gameplay metadata, real photos in Photo match test and Photo-to-spec, and screen calibration in Real-world dimensions.

## Mock-ups and things that did not run
| Card | What is missing |
|---|---|
| Engine import check | Godot, Unity and Unreal were not run. What they should show is from memory |
| Compressed meshes | meshopt's own encoder and Draco were not run |
| GPU texture compression | No KTX2 file was made |
| Photo match test, Photo-to-spec | No photo exists. Both use a labeled stand-in and can load a photo, which stays in the browser |
| Blind ID test | No AI runs. The owner is the guesser |
| Synthetic AI training data | No detector was trained |
| CI builds, Spec pull requests | Checks and renders are real. Commits, people, publishing and merging are not |
| Real-world dimensions, Era cards | Numbers are general knowledge, unverified |
| Damage, decay and gameplay cards | Rules made for the card, not physics |

## Needs the owner
- **Pass limits and size classes are guesses** (Triangle budgets, Automated gates, Silhouette test, Golden-set regression). Nobody has set real ones.
- **Shared materials:** the card says fewer materials means fewer draw calls. Measured in three.js, sharing alone changed nothing (120 and 120). Instancing gave 8 and merging gave 1. The card text may need rewording.
- **Coverage tracking** counts the two concept cards as missing.
- **Brand names** are invented but not trademark-checked. Eight were searched online once (names only); most were not. "VISTA" and "DUNMORROW" on the pack's own models may be close to real brands.
- **The model pack:** `tyre.glb` sidewall text and the cereal box back read mirrored. `television.glb` has hanging back feet, `garden-chair.glb` a detached leg, and the trolley is missing a wheel.
