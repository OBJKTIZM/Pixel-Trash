---
format: 7
name: Lawn chair
status: draft 0.5, 2026-12-06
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
  sizes:                     # mm, open. Seat height to the top of the seat's front tube; seat width across the outside of the seat frame; seat depth from the front of that tube back along the seat to the back pivot; back length from the back pivot to the top of the back's top tube; folded height from the ground to the bundle's top
    seat depth:        {anchor: 419, range: [380, 460]}
    seat width:        {anchor: 470, range: [420, 540]}
    seat height:       {ratio: 0.94, of: seat depth}
    back length:       {ratio: 1.3, of: seat depth}
    folded height:     {ratio: 1.94, of: seat depth, outline: false}
    front pivot:       {ratio: 0.21, of: seat depth}   # from the seat's front edge back along the seat to the front legs' pivot
    seat slope:        {anchor: 20, unit: degrees}     # the seat's sides, down from level toward the back
    back lean:         {anchor: 22, range: [15, 30], unit: degrees}   # the back frame, back from upright
    folded thickness:  {ratio: 2.8, of: tube}         # the seat's back tube in front to the back's foot tube behind, folded
    arm rest width:    {ratio: 3, of: tube}
    arm cap thickness: {ratio: 0.5, of: tube}
    tube:              {anchor: 25, range: [19, 25]}
    webbing width:     {anchor: 57, range: [57, 76]}
  loose parts:
    - arm cap, a molded plastic cap or a wood slat screwed on top of each arm rest, as long and wide as it, by the arms pick
  fixed details:
    - arm rests, a flat aluminum strip along the top of each side, part of the frame
    - webbing, straps woven over and under across the seat frame and the back frame, wrapped round their tubes and screwed underneath; each panel takes as many straps as fit its own width
    - pivots, riveted, as the pivots line says
    - base braces, a U-shaped tube across the front legs' feet and another across the back legs' feet, resting on the ground
  layout:
    seat frame: a loop of tube, its front tube across at the seat height, its sides sloping down toward the back by the seat slope to the back pivots, its back tube hung under them just ahead of the pivots; its webbing lies along the underside of its front and back tubes
    front legs: one each side, straight, from the front base brace up through the seat side at the front pivot to the arm rest's front end; above the seat as long as the arm rest between its two pivots
    back legs: one each side, straight, from the back base brace up and forward through the back pivot to its pivot under the arm rest; above the back pivot as long as the seat between its two pivots; below it, to the bottom of the back base brace, as long as the folded height less the back length, which sets its lean
    arm rests: level, from flush with the front leg's front face back past the back leg's top to just behind the back frame, its end turned up into a tab, the stop, as thick as the arm rest and as tall as the arm cap thickness, reaching in from the arm rest's outer edge to the back frame's inner face, behind the back frame's side; turned up, not down, so folded it points away from the tubes and clears the back leg and back frame
    back frame: an upside-down U with a tube across its foot on its back face, its feet on the back pivots, leaning back by the back lean until it rests on the arm rests' stops; not pinned to the arm rest; its webbing lies along the back of its top and foot tubes
    across: from outside in on each side, front leg, seat frame, back leg, back frame; the arm rest lies on the front and back legs
    pivots: front leg to arm rest; back leg to arm rest; front leg to seat side; seat side, back leg and back frame together at the back pivot. Front leg, arm rest, back leg and seat side make a loop of four that folds; the back frame swings on its own pivot
    folding: each side folds in its own plane, so the width stays; the seat swings up on the back pivot until its front pivot meets the back leg's top, the front leg closing onto the back leg and the arm rest turning upright above them; the back frame swings up behind the seat; the bundle stands on the back brace, the back frame's top highest; the seat's back tube stands out in front and the back's foot tube behind, each by as much, so the bundle is the folded thickness deep and the two webbing panels lie apart

variants:                    # each one writes only what differs from the object
  classic:     {}
  wide:        {seat width: 527}
  low beach:
    seat height: {ratio: 0.61}
    folded height: {ratio: 1.52}
    seat slope: 24
each variant: [open, folded flat]

picks:
  arms: plastic cap, wood slat, or bare strip
switches: []

damage: [torn, bent, snapped, flattened, melted]
tints:                       # in sets: green, white and yellow; blue, white and red; brown, orange and cream
  down straps: green or blue or brown
  cross straps: white or orange
  stripes: yellow or red or cream
  arm caps: white
labels: false

exceptions: {}
---

# Lawn chair

The facts are in the block above, and this page explains them. Built on the [template](template.md). Sources and reasons: [lawn-chair-reference.md](lawn-chair-reference.md).

The light folding chair of aluminum tube and woven plastic straps, in every backyard and on every porch from the 1950s on. It is the chair left out in the rain, carried to the camp fire, and found in a ruined yard with its straps hanging in shreds.

## Must-haves

1. A thin bare-metal tube frame, with arm rests along the top of the sides.
2. A seat and back of wide straps woven over and under in a checked pattern, in two or three colors.
3. Folded flat, one thin bundle as wide as the open chair.

The first two show from the hero angle at 2 m on the open chair, and the third on the folded one, as the probe found.

## Shape

An assembly on the tube frame recipe, the third after the [shopping cart](shopping-cart.md) and the [hand truck](hand-truck.md).

The paths, pivots and fold are in the layout. The chair stands on its two base braces, not on four feet, and its pivot is the middle of the ground between them, by the map's rule for objects that overhang their feet.

**Which sizes drive the others.** Everything seen from the side is a share of the seat depth, so a bigger or smaller chair keeps its shape and still folds. The seat width moves on its own, since the chair folds in the side's plane. Build each side in this order: the seat side from its front edge, at the seat height and slope; the back leg through the back pivot, as long below it as the folded height less the back length, which sets its lean; the back leg's top and the front pivot, each as far from the back pivot as the other; then the arm rest's front end, level with the back leg's top and as far from it as from the front pivot. That makes the loop of four a kite, two pairs of equal sides, and a kite folds flat. The open height and depth follow, and aren't written: they would be sums.

**Folded flat.** The kite closes until the front pivot meets the back leg's top. The seat's front edge, the arm rest's front end and the back frame's top then all point up, and the back frame's top is highest, so the folded height is the back leg below the pivot plus the back length. The arm rest's back end then lies along the back leg, so the stop's tab turns up, away from the legs the arm rest lies on; turned down, it would point into the back leg and the back frame. The width stays: the chair only gets narrower if it is taken apart, as its first patent packed it for shipping, and that isn't a state of a chair found in the open.

**Webbing.** The straps lie side by side, so their count follows the panel's width and the webbing width. The seat and back don't share a count: the back frame is innermost, so the back is narrower and takes about two fewer straps down. The wide chair gets one more strap down on each. They are offset on each neighbor so the checks alternate. The seat's straps end on its front and back tubes, the back's on its top and foot tubes, so no strap crosses a pivot. The seat's panel lies under its tubes and the back's behind its tubes, so folded they are on the bundle's two outer faces, a tube or more apart; laid through the tubes' middles, they would nearly meet.

## Goes together

- The arms pick decides the arm caps: a molded plastic cap in a color, the usual arm; a flat wood slat, seen on chairs of about the 1970s; or the bare strip, as on the first chairs. Any variant takes any. A missing cap leaves the bare strip, and the frame still holds.
- The low beach chair has the same seat and back as the classic, set lower, its seat sloping a little more, so it is shorter open and folded.
- Each strap is one color with a stripe along it. The down straps and the cross straps take different colors, so the weave reads as checks. Common sets: green, white and yellow; blue, white and red; brown, orange and cream.
- Torn is the look most found in ruins: three down straps gone from the seat, two of them hanging by one end, and two cross straps gone from the back. Bent puts one sharp kink in the front leg on the hero side, bending it out sideways. Snapped breaks the back frame off at the back pivot on the hero side, so the back hangs askew. Flattened is stepped on or run over, folded or open. Melted burns the webbing away and slumps the frame.
- The aluminum frame never rusts; it dulls and takes a gray bloom, as the shared lists say. The webbing fades in the sun and shreds into threads.

## References

To add: a webbed lawn chair from the front showing the woven checks, one from the side showing the leaning back and base braces, and one folded flat.

## Exceptions

None.

## Open

The folding layout is unchecked: the patent's pivots, as read, lock the chair, so the back frame is taken off the arm rest and rests on a stop, a tab turned up at the arm rest's back end, which is an estimate, and so is its size; the kite's equal lengths, the front pivot and the seat slope were chosen so the maker's sizes fold, not measured. The back lean is an estimate. The open height and depth that follow are shorter and deeper than the one vintage listing, which doesn't say where it measured. The folded thickness is from a search summary, and the tube is an estimate; how far the seat's back tube and the back's foot tube stand off their frames follows from it, about 0.9 of a tube each, unchecked. The color sets are general knowledge. Vinyl tube chairs, with flat vinyl straps wrapped round the frame instead of woven webbing, aren't covered: vinyl has no row in the shared lists. Whether the folding chaise lounge and the web rocker are variants or objects of their own; neither is in the objects list.
