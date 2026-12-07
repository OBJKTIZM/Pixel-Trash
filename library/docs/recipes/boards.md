# Boards

Part 5 of the [map](../map.md). Words are defined in [words.md](../../../docs/words.md). Agreed unless marked *(proposed)* or *(open)*. What every model shares, like triangle steps, piece names, texture layout and damage, is in the [builder notes](../builder-notes.md).

This whole recipe is *(proposed)* until a second object uses it.

## What it makes

Flat wooden boxes, boards and blocks, laid in rows and nailed together, with gaps between the boards. A pallet is two rows of boards held apart by stringers or blocks.

It carries the [wood pallet](../specs/wood-pallet.md), and could also carry the wood crate, picket fence panel, wood stairs and plain wooden furniture.

## What the spec writes

- **Recipe line:** `nailed to`, what the main boards are nailed onto, in the shared lists' [words](../shared-lists.md#recipes): `stringers` (long timbers on edge) or `blocks` (short square posts under flat stringer boards).
- **Layout lines:** one for each row of boards or blocks: how many, which way they run, what they rest on, and how they spread. A row's pieces take its line's name (`top deck 1`).
- **Sizes:** the boards' thickness and width, and a `lead board width` for the boards at a row's ends where they differ; the stringers' thickness and height, or the blocks' height. A board's length isn't written: it runs the whole length or width its line names.
- **Spreading.** "Spread evenly" means the end boards sit flush with the ends and the rest share what is left equally. A row that covers only part of the length names that span as a share, like the pallet's `bottom middle`.
- **Counts.** A row's board count, when it varies, is a pick, like the pallet's `top boards`.
- **Corners.** At the most boards and the widest boards, a row still leaves a gap; the spec works this corner out by hand.

## Build steps

1. **Boards.** Each board and block is a box with sharp edges and square-cut ends. A chamfer is one flat bevel, only where a phrase names it.
2. **Layout.** Lay the stringers or blocks on the ground first, then each row on top as its line says, each touching what it is nailed to, neither overlapping nor floating, and stopping flush at the outline.
3. **Cuts.** A notch or cut-out changes the board's outline: draw the board's side as a flat outline with the notch in it, and push it out to the board's thickness. Nothing is cut as a hole.
4. **Nails.** Nail heads are only print: a dark dot in the color texture and a small dimple in the normal map, spread across the board where it crosses what it is nailed to, as many as Defaults give.
5. **Hidden faces.** A face pressed flat against another board is left out, unless a damage opens the joint. A face pressed only in part, like a deck's underside over the stringers, is kept whole, not cut round the joint.
6. **Shading.** Neighbors in a row alternate a little lighter and darker than the tint, by amounts picked from the model's seed, a fixed number, so a rebuild comes out the same and the boards read apart even in one tone. Faces inside the object, like the stringers' tops and the decks' inner sides and undersides, are printed darker, so the gaps between boards read dark. The grain runs along each board's length, and along a block's longest side.
7. **Texture layout.** Every face has its own spot, so each board can take its own shade. The top deck's top faces take the top half of the sheet, each board a strip across its whole width. Everything else, sides, the bottom deck, the stringers or blocks and end grain, is packed in rows into the bottom half at one scale, the largest that fits, with the spot for broken edges a tall strip at its right. A label goes on its stringer's or block's spot.
8. **Damage.** How far each goes is in the shared lists' [Damage shapes](../shared-lists.md#damage-shapes) and, for boards, in Defaults; this is how boards take them:
   - **Snapped:** a board breaks across at a joint with a jagged end of three or four splinter teeth, and its loose end hangs or is gone. A board that is gone leaves its nail heads and a cleaner stripe printed on what it lay on.
   - **Cracked:** cracks run along the grain from a board's end, through the nails.
   - **Burned:** thin boards go first, stringers and blocks last. Charred wood cracks along its grain.
9. **Triangles.** Boards and gaps are must-haves, so a boards model has little to step. Going down, the faces nobody sees, like the bottom deck's undersides, drop first, before the builder notes' step 1. Going up, the top deck's top edges take a bevel, as step 5 (rounded edges), then each top board's ends are cut into splinter teeth, as step 1 (fixed details modeled). Sizes are in Defaults.

## Defaults

Every number here is a working guess, and a spec overrides one only when it must.

| Default | Value | Status |
|---|---|---|
| Board edges | Sharp and square-cut; wear rounds them in the normal map only | Built in a probe; the wear only written |
| Nail head | About 8 mm across | Built in a probe |
| Nails per joint | Two on a board up to 133 mm wide, three on a wider one | Built in a probe |
| Shade between boards | From about 0.03 up to a tenth lighter or darker | Built in a probe |
| Board thickness, when the spec has none | 16 mm | Only written |
| Shading seed | 7 | Built in a probe |
| Inside faces, for dark gaps | About 0.6 of the tint's brightness | Built in a probe |
| Bevel, going up | 3 mm | Built in a probe |
| Splinters, going up | Four teeth at each end of every top board, the gaps between them 6 to 14 mm deep | Built in a probe |
| Snapped | The top row's end board on the hero side, a lead board, breaks at its middle support, the part toward the hero gone, its teeth reaching 12 to 38 mm past the break | Built in a probe on the second board; the lead board only written |
| Cracked | Three cracks, on the first, middle and last top boards, each 0.4 of the board's length, through the first row of nails | Built in a probe |
| Burned | The fire starts at the top deck's front right corner and reaches about 0.75 m. The nearest top board is gone; the bottom deck's edges are eaten 0.6 as far as the top's; stringers and blocks only char | Built in a probe |

## Open

- **Posts and legs:** posts set in the ground, for fences, and legs, for furniture, are other `nailed to` words, waiting for those specs. *(open)*
- **Hinges and latches,** for crates and doors. *(open)*
- **Boards nailed at an angle,** like a crate's diagonal brace or a fence's cross rail. *(open)*
