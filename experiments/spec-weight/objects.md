# Objects

Sixteen objects in two groups. Paths for the pack are in the owner's Trailer Park Simulator repo, under `src/props/`.

## Objects in both

The library has a spec and a probe for each of these, and the pack has a piece. Each one gets all three levels.

| Object | Library probe | Pack piece | Class | Note |
|---|---|---|---|---|
| oil drum | `oil-drum` | `junk/oil-drum.js` | medium | |
| office chair | `office-chair` | `junk/office-chair.js` | medium | |
| paint can | `paint-can` | `trash/paint-tin.js` | small | |
| plastic shopping bag | `plastic-shopping-bag` | `trash/carrier-bag.js` | small | |
| car tire | `car-tire` | `junk.js`, `makeTyre` | medium | Older pack file |
| shopping cart | `shopping-cart` | `junk.js`, `makeTrolley` | medium | Older pack file |
| pizza box | `pizza-box` | `trash.js`, `makePizzaBox` | medium | Older pack file |
| drink can | `drink-can` | `trash.js`, `makeCan` | small | Older pack file |
| filled trash bag | `filled-trash-bag` | `bags.js` | medium | Older pack file |
| lawn chair | `lawn-chair` | `junk/garden-chair.js` | medium | **Not the same chair:** the library's is a webbed folding chair, the pack's a plastic stacking chair. Compare look only. |

"Older pack file" marks a piece from before the pack's rules page. Some older pieces painted their own wear into the texture. Check each one when exporting, and note it on its sheet.

## Small objects

The pack has a card and a piece for each of these, and the library has no spec yet. All six get the bare and card levels. The first three also get the full level, if the owner agrees (step 4 in the README).

| Object | Pack piece | Pack's budget | Full level |
|---|---|---|---|
| traffic cone | `trash/traffic-cone.js` | 300 to 700 | Yes |
| frying pan | `trash/frying-pan.js` | 300 to 700 | Yes |
| claw hammer | `trash/claw-hammer.js` | see its card | Yes |
| flip-flop | `trash/flip-flop.js` | see its card | No |
| work glove | `trash/work-glove.js` | see its card | No |
| TV remote | `trash/tv-remote.js` | see its card | No |

## Budgets for the bare level

The bare prompt takes each object's budget from the library's size classes (`library/docs/shared-lists.md`). That way the bare level and the full level are held to the same limits.

| Class | Longest side | Triangles | Texture |
|---|---|---|---|
| Small | Up to 30 cm | 100 to 300 | 512 |
| Medium | Up to 1.5 m | 300 to 1,500 | 1024 |

The traffic cone (71 cm), frying pan (44 cm with its handle) and claw hammer (33 cm) are medium by these limits. The flip-flop, work glove and TV remote are small.

Note that the pack allowed more: 300 to 700 triangles for a traffic cone or frying pan, and more for large pieces. Its oil drum has about 3,200 triangles. The sheets give each model's count, so the owner can see whether triangles explain any of the look.
