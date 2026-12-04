---
format: 5
name: Lawn chair
status: draft 0.2, 2026-12-04
reference: lawn-chair-reference.md
also called: [folding lawn chair, webbed lawn chair, web chair, aluminum lawn chair, folding web chair, patio chair, beach chair]
group: Furniture
category: Seating
id: null                     # not assigned yet
goes with: [cooler, drink can, beer bottle, kettle grill, folding table, patio table]

tags:
  material: [aluminum, woven plastic, hard plastic, wood]
  era: about 1947 to now
  place: [backyard, porch, trailer park, campsite, beach, curb, roadside, dump, junkyard, camp]

shape:
  complexity: assembly
  recipe: {name: tube frame, panels: see-through, rolls on: nothing}
  sizes:                     # mm. Seat height to the front of the seat, open. Height and depth are outside sizes, open, height to the top of the back. Folded sizes are the chair folded flat
    seat height:      {anchor: 394, range: [230, 430]}
    seat width:       {anchor: 470, range: [420, 540]}
    seat depth:       {anchor: 419, range: [380, 460]}
    back height:      {anchor: 546, range: [480, 650]}
    height:           {ratio: 1.44, of: back height}
    depth:            {ratio: 1.27, of: seat depth}
    folded height:    {anchor: 813, range: [600, 900], outline: false}
    folded thickness: {anchor: 71, range: [50, 100]}
    tube:             {anchor: 25, range: [19, 25]}
    webbing width:    {anchor: 57, range: [57, 76]}
  loose parts:
    - arm rest, along the top of each side frame, from the front leg to the back
  fixed details:
    - webbing, straps woven over and under, side by side across the seat frame and the back frame, wrapped round the tubes and screwed underneath
    - pivots, riveted where the legs, seat frame and back frame of each side meet
    - base braces, a U-shaped tube across the front legs and another across the back legs, resting on the ground
  layout:
    front legs: one each side, from the front base brace up to the front end of the arm rest
    back legs: one each side, from the back base brace up and forward to the middle of the arm rest
    seat frame: a U of tube, open at the back, its sides from the middle of the front legs back to the middle of the back legs, sloping down a little toward the back
    back frame: an upside-down U, its feet at the back of the seat frame, rising and leaning back past the back end of the arm rests
    pivots: arm rest to front leg, back leg and back frame; seat frame to front leg; seat frame, back frame and back leg together at the back of the seat
    folding: each side folds in its own plane, so the width stays; the seat swings up against the back and the front legs close onto the back legs, into one flat bundle

variants:                    # each one writes only what differs from the object
  classic:     {}
  wide:        {seat width: 527}
  low beach:
    seat height: 254
    folded height: 635
    height: {ratio: 1.23}
each variant: [open, folded flat]

picks:
  arms: plastic, wood, or aluminum strip
switches: []

damage: [torn, bent, snapped, flattened, melted]
tints: [webbing, arm rests]
labels: false

exceptions: {}
---

# Lawn chair

The facts are in the block above, and this page explains them. Built on the [template](template.md). Sources and reasons: [lawn-chair-reference.md](lawn-chair-reference.md).

The light folding chair of aluminum tube and woven plastic straps, in every backyard and on every porch from the 1950s on. It is the chair left out in the rain, carried to the camp fire, and found in a ruined yard with its straps hanging in shreds.

## Must-haves

1. A thin bare-metal tube frame, with arm rests on top of the sides.
2. A seat and back of wide straps woven over and under in a checked pattern, usually striped in two or three colors.
3. Thin enough to fold flat.

## Shape

An assembly on the tube frame recipe, the third after the [shopping cart](shopping-cart.md) and the [hand truck](hand-truck.md).

The paths and pivots are in the layout. The chair stands on its two base braces, not on four feet. The webbing straps lie side by side, so their count follows the seat width and the webbing width; the wide variant gets one more strap down. They are offset on each neighbor so the checks alternate.

**Which sizes drive the others.** The seat height, seat width and seat depth set the seat frame. The back height and how far the back leans set the height, which is why the height is a share of the back height. The outside width is the seat width plus the two side frames, with the arm rests on top; it isn't written, as a sum. The legs spread a little past the seat at front and back, which is why the depth is a share of the seat depth.

**Folded flat.** Folding keeps the width: the frames scissor shut front to back, as the layout says, and nothing moves sideways. The chair only gets narrower if it is taken apart, with the base braces pulled out of the legs so the two sides can lie together, as its first patent packed it for shipping. That isn't a state of a chair found in the open.

## Goes together

- The arms pick decides the arm rests. Aluminum strip is a flat bar bent at a right angle, seen on the first chairs. Plastic is a molded cap in a color, the usual arm today. Wood is a flat hardwood slat, seen on chairs of about the 1970s. Without arm rests the side frames end in bare tube at the top of the front legs.
- The low beach chair has the same seat and back as the classic, set lower, so it is shorter open and folded.
- Torn is the look most found in ruins: straps snapped and hanging, or gone, leaving bare frame. Bent folds a leg sideways or kinks the back. Snapped breaks a tube at a pivot, where aluminum cracks. Flattened is stepped on or run over, folded or open. Melted burns the webbing away and slumps the frame.
- The aluminum frame never rusts; it dulls and takes a gray bloom, as the shared lists say. The webbing fades in the sun and shreds into threads.

## References

To add: a webbed lawn chair from the front showing the woven checks, one from the side showing the leaning back and base braces, and one folded flat.

## Exceptions

None.

## Open

The height, depth and folded thickness are unchecked: the height and depth come from one vintage listing that doesn't say where it measured, and the thickness from a search summary. The low beach chair's height is unchecked, from another maker's low chair seen only in a search summary; how far its legs spread is not known. The tube is an estimate: no source gives it. The fold is unchecked: the patent gives the pivots and a search summary says the chair folds to a slim flat rectangle, but no source was read that shows the motion step by step. Wood arms in the 1970s are unchecked. Vinyl tube chairs, with flat vinyl straps wrapped round the frame instead of woven webbing, aren't covered: vinyl has no row in the shared lists. Whether the folding chaise lounge and the web rocker are variants or objects of their own; neither is in the objects list.
