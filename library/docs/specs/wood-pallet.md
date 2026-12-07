---
format: 7
name: Wood pallet
status: draft 0.4, 2026-12-07
reference: wood-pallet-reference.md
also called: [pallet, skid, shipping pallet, stringer pallet, block pallet, gma pallet, euro pallet, eur pallet]
group: Packaging
category: Shipping
id: null                     # not assigned yet
goes with: [cardboard box, hand truck, shrink wrap, plastic strapping, bulk sack, burn barrel]

tags:
  material: wood
  era: about 1940 to now
  place: [loading dock, warehouse, store back room, alley, dumpster, curb, building site, junkyard, camp]

shape:
  complexity: assembly
  recipe: {name: boards, nailed to: stringers}
  sizes:                     # mm, outside. Length along the stringers, width along the deck boards. Height isn't written: two boards and a stringer, as the layout says
    length:              {anchor: 1219, range: [914, 1219]}
    width:               {ratio: 0.8335, range: [0.625, 1], of: length}   # 1016 at the anchor length; a share, so the deck boards never outrun the stringers
    board thickness:     {anchor: 16, range: [13, 22]}
    board width:         {anchor: 89, range: [76, 102]}
    lead board width:    {anchor: 140, range: [board width, 152]}
    stringer thickness:  {anchor: 35, range: [29, 38]}
    stringer height:     {anchor: 89, range: [76, 121]}
    bottom middle:       {ratio: 0.375, range: [0.35, 0.4], of: length}   # the span the middle bottom boards cover, centered
    notch depth:         {ratio: 0.39, range: [0.28, 0.45], of: stringer height}
  loose parts: []
  fixed details:
    - notches, two cut up into the bottom edge of every stringer, each centered over the opening between a bottom lead board and the middle bottom boards, 12 mm shorter than that opening along the bottom edge; its top flat, its two top corners rounded to a radius of 0.5 to 0.75 times the notch depth, 0.75 by default, each corner three straight pieces as built
  layout:
    stringers: three on edge along the length, one under each end of the deck boards with its outer face flush with them, and one down the middle
    top deck: boards across the top of the stringers, as many as the top boards pick; a lead board at each end, flush with the stringers' ends, and board-width boards spread evenly between
    bottom deck: five boards across the bottom of the stringers; a lead board at each end, flush with the stringers' ends, and three board-width boards spread evenly over the bottom middle, the outer two's outer edges at its ends

variants:                    # each one writes only what differs from the object
  gma 48 by 40: {}
  eur 1200 by 800:
    era: about 1961 to now
    length: 1200
    width: 800
    board thickness: 22
    board width: 100
    lead board width: 145
    block height: {anchor: 78}
    recipe: {nailed to: blocks}
    top boards: five
    without: [notches, stringer thickness, stringer height, bottom middle, notch depth, heat-treatment stamp]
    layout:
      blocks: nine, in three rows of three along the length, a row under each long edge and one down the middle, a block at each end of a row and one at its middle, flush with the outside; every block a lead board width along the length, the edge rows' a board width across, the middle row's a lead board width
      stringers: three stringer boards across the width, as thick as the deck boards, lead board wide and laid flat, one on each line of three blocks across, flush with the outside
      top deck: five boards along the length on the stringer boards, flush with the ends; lead boards at both long edges and down the middle, board-width boards between, spread evenly
      bottom deck: three boards along the length under the block rows, flush with the outside; board-width boards under the edge rows, a lead board under the middle row
    fixed details:
      - corner chamfers, each corner of the top deck cut off at 45 degrees, 17 mm along each side
      - bottom chamfers, both top edges of each bottom board cut off along its length at 45 degrees, 7 mm along each side
      - brand marks, burned into the outer face of each block on the long sides, from 0.15 to 0.85 of the face's width and 0.25 to 0.75 of its height; an oval brand on each corner block, a stamped code on the middle one

picks:
  top boards: seven or five
  finish: bare or painted
switches:
  - heat-treatment stamp, printed on the outer face of each outer stringer, from 0.02 to 0.1 of the face's width and 0.5 to 0.9 of its height

damage: [snapped, cracked, burned]
tints:
  boards: pale yellow or tan or blue
labels: true

exceptions: {}
---

# Wood pallet

The facts are in the block above, and this page explains them. Built on the [template](template.md) and the [boards](../recipes/boards.md) recipe. Sources and reasons: [wood-pallet-reference.md](wood-pallet-reference.md).

The wooden platform goods ride on through every warehouse and store. Most are used a few times and left behind, so they pile up behind shops, in alleys and in yards, and in a ruined world they become fences, beds, barricades and firewood.

## Must-haves

1. Two decks of parallel boards with dark gaps between them, held apart so you can see right through the pallet from its ends.
2. What holds the decks apart, seen on the long side facing front: on the stringer pallet, a long timber with two notches cut up into its bottom; on the block pallet, three square blocks.
3. Pale raw wood.

All three show from the hero angle at 2 m. The stamp and the brand marks are details, too small to read at 2 m.

## Shape

There are two ways to hold a pallet's decks apart. A **stringer pallet**, the US standard, stands on three long timbers on edge, and its deck boards run across them. A **block pallet**, the European standard, stands on nine blocks under three flat stringer boards, and its deck boards run along the length. The `nailed to` choice picks which, and the block pallet's layout turns its deck boards to match.

Board width and lead board width drive the decks. The width is a share of the length, so a shorter pallet narrows with it. The stringer height and the board thickness set the height; the length and the bottom middle set where the notches go, so a fork can enter from the long side as well as the ends.

## Goes together

- Five top boards is a lighter stringer pallet. The block pallet fixes five, so seven isn't offered there.
- The heat-treatment stamp is for pallets that cross borders; most home-grown stringer pallets have none. The block pallet drops it: the stamped code on its middle blocks already is one.
- Painted is the pallet that belongs to a hire pool, usually a block pallet, and it takes the blue tint; bare takes the others. Weathered gray is a look, not a tint.
- Snapped takes one or two top boards, most often a lead board, where forks hit. Each breaks over a stringer (on the block pallet, a stringer board), and the piece past the break is gone; the stub stays nailed. A stringer or block can snap too, dropping its corner to the ground.
- Burned boards crack as well as char, as the shared Burned row says for wood: a few cracks along the grain in the charred part.
- A stack of pallets is the pile builder's, and a pallet leaned on a wall is a pose.

## Labels

The stamp and brand marks read upright from the front. Their art isn't set yet: a placeholder is enough, like an oval round a short made-up word on the corner blocks, and a few lines of code on the middle block and in the stamp.

## References

To add: a stringer pallet from a corner, showing the notches; a block pallet's long side with its brand marks; a pallet with a broken top board; a burned pallet.

## Exceptions

None. Both variants are medium. A pallet is boxes: about 15 to 20 boards and blocks, with the notches. It comes in under its class's lowest triangle count, which is a guide, so it needs no exception.

One tint zone: a pallet really is one tone of wood. The recipe's shading sets its boards apart.

## Open

Unchecked: the notch's 12 mm shortfall and its corner radius (one maker's sheets), the stringer thickness range, the stringer height's top end, the block pallet's corner chamfer and its bottom chamfers, the label places, and the era start. Later, as variants: the half pallet (800 by 600), once its layout is found, and the skid, a stringer pallet with no bottom deck.
