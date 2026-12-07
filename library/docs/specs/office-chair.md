---
format: 7
name: Office chair
status: draft 0.4, 2026-12-07
reference: office-chair-reference.md
also called: [desk chair, task chair, swivel chair, computer chair, rolling chair, executive chair, mesh chair]
group: Furniture
category: Seating
id: null                     # not assigned yet
goes with: [office desk, filing cabinet, CRT monitor, desktop tower, desk lamp]

tags:
  material: [fabric, foam, vinyl, hard plastic, steel, aluminum]
  era: about 1975 to now
  place: [office, cubicle, home office, school, warehouse office, curb, alley, dumpster, junkyard, camp]

shape:
  complexity: assembly
  recipe: {name: tube frame, panels: none, rolls on: casters}
  sizes:                     # mm, seat lowered. Base diameter is twice the reach from the middle to a leg tip's outer end; seat height from the floor to the top of the seat cushion's middle; back height from there to the top of the back
    base diameter:   {anchor: 710, range: [610, 740]}
    hub height:      {anchor: 100, range: [80, 115]}   # the hub, from level with the leg tips' undersides to its top
    leg width:       {anchor: 50, range: [40, 60]}     # each base leg's channel, as wide as deep, at the hub
    column:          {anchor: 50}                       # the gas lift's outer tube
    seat height:     {anchor: 419, range: [380, 460]}
    lift:            {anchor: 114, range: [75, 127]}    # how far the raised state lifts the seat
    seat width:      {anchor: 495, range: [430, 560]}
    seat depth:      {anchor: 457, range: [410, 510]}
    seat thickness:  {anchor: 75, range: [50, 100]}     # the seat cushion with its shell, at the middle
    seat round:      {ratio: 0.5, range: [0.3, 0.5], of: seat thickness}
    back height:     {anchor: 572, range: [450, 650]}
    back width:      {ratio: 0.9, range: [0.8, 1], of: seat width}
    back thickness:  {ratio: 0.9, range: [0.7, 1], of: seat thickness}   # the back cushion with its shell
    back round:      {ratio: 0.5, range: [0.3, 0.5], of: back thickness}
    back gap:        {anchor: 130, range: [60, 200]}    # from the seat's top at its back edge up to the back's lowest point
    back lean:       {anchor: 12, range: [5, 20], unit: degrees}    # the back, back from upright
    tilt:            {anchor: 15, range: [10, 20], unit: degrees}   # seat and back together, tilted back
    arm height:      {anchor: 203, range: [180, 260]}   # from the seat's top to the top of an arm pad
    tube:            {anchor: 35, range: [25, 45]}      # the width of the spine, arms and lever, and the mesh back's frame
    bar thickness:   {anchor: 8}                        # the spine's, arms' and lever's flat bars
  loose parts:
    - caster, the shared caster, twin wheel, hard plastic, under each leg's tip, its 11 mm stem hidden in the leg's socket half a tip's width in from the end; each wheel a quarter of its diameter wide, the two touching, under a hood that is half a round over both, open below, 2 mm clear of the wheels at each side and above; on a still model each trails as if last pushed toward the front
    - arm, one each side, by the arms pick, as the arms line says; a t-arm's pad 250 mm long, 75 wide and 25 thick, a loop arm's level run padded the same width and thickness
  fixed details:
    - seat shell, a hard plastic pan under the seat cushion, as wide and deep as it, about 12 mm thick, showing as a dark rim under the upholstery
    - back shell, a hard plastic cover over the back cushion's back, as wide and tall as it, about 12 mm thick
    - column cover, a plastic sleeve 1.4 columns across over the column, from the hub up to where the lowered column meets the mechanism
    - mechanism, a flat steel box under the seat's middle, about half the seat depth long, 0.45 of the seat width across and 60 mm tall
    - lift lever, a flat bar paddle, level, from the mechanism's side on the sitter's right (-X) out to just past the seat's edge, at the mechanism's middle height, an eighth of the seat depth forward of its middle
    - tilt knob, the shared knob at 65 mm, hanging under the mechanism's front, its axis upright, its front flush with the mechanism's
  layout:
    base: five legs 72 degrees apart, one pointing straight back; each a channel, open side down, the same on every base pick, swept from the hub's top out and down, then level over its caster socket for its last 1.2 tip widths, counted from where its bend ends, narrowing to 0.8 of the leg width at the tip; the hub a round boss 2.4 leg widths across at the middle, from level with the tips' undersides up to the hub height
    column: upright from the hub's bottom, through the hub, to the mechanism's underside, as long as the seat height leaves; raised, its bare steel tube slides up and shows above the cover by the lift, still at least 30 mm inside the cover and hub
    seat: the seat cushion on its shell, flat on the mechanism, its middle over the column; a plain padded slab borrowing the panel box's steps 1 and 2, box and edge rounds, by the seat round; its top and the back's front take the top half of the texture sheet
    spine: a flat bar twice the tube wide, from the mechanism's back under the seat to just behind its back edge, bending up behind the back to its middle, bolted to the back shell
    back: the back cushion on its shell on the spine, its lowest point the back gap above the seat, leaning back by the back lean, centered on the seat, never wider than it; a plain padded slab borrowing the panel box's steps 1 and 2 like the seat, by the back round
    arms: t-arms, a flat bar post bolted under the seat shell 60 mm in from each side at the seat's middle front to back, out just past the seat's side, then up to its pad at the arm height, the pad centered over the post, clear of the back, which is never wider than the seat; loop arms, a flat bar each side from under the seat 60 mm in from its side and a sixth of the seat depth back from its front, out and up just outside the seat to the arm height, then level back to just past the back's front, where it carries on as a tab, in until it meets the back shell's side, then back 40 mm flat along the middle of that side, bolted there; on the mesh back, the frame's side
    tilting: the seat, back, spine, arms and the mechanism with its lever and knob turn back together by the tilt, about a line across the top of the column; the base and column stay

variants:                    # each one writes only what differs from the object
  task chair:  {}
  high-back executive:
    seat height: 432
    lift: 121
    seat width: 521
    seat depth: 483
    seat thickness: 100
    back height: {anchor: 737, range: [650, 800]}
    back width: {ratio: 1, range: [0.9, 1]}
    back gap: {anchor: 20, range: [0, 60]}
    arms: loop arms
  mesh back:
    era: mid 1990s to now
    recipe: {panels: see-through}
    without: [back thickness, back round]
    layout:
      back: a loop of tube on the spine, the back width and back height its outside, its corners bent round twice the tube, its lowest point the back gap above the seat, leaning back by the back lean, the mesh stretched across it as a see-through panel; no back cushion or back shell
    fixed details:
      - lumbar pad, a hard plastic strip 80 mm tall and 12 thick across the mesh's back at a third of the back's height, as wide as the frame inside, just behind the mesh
each variant: [lowered, raised, tilted back]

picks:
  arms: t-arms, loop arms, or none
  upholstery: fabric, or vinyl
  base: black plastic, polished aluminum, or chromed steel
switches: []

damage: [torn, cracked, bent, snapped, burned]
tints:
  upholstery: charcoal gray or black or navy blue or burgundy or brown
  plastic: black or gray      # the black plastic base, shells, arms, cover and casters
  foam: pale yellow or orange
labels: false

exceptions: {}
---

# Office chair

The facts are in the block above, and this page explains them. Built on the [template](template.md). Sources and reasons: [office-chair-reference.md](office-chair-reference.md).

The padded swivel chair on five casters, in every office, school and home study since the 1970s. When the offices emptied, they were rolled out to the curb by the hundred, and they turn up everywhere: split open with yellow foam showing, a caster gone, or the back snapped off and only the seat left on its column.

## Must-haves

1. A five-legged star base, raised on small casters at its tips.
2. One column rising from the middle of the base to hold the seat.
3. A padded seat and a separate padded back, joined under the seat.

All three show from the default hero angle at 2 m, as the probe found; at that distance the casters read as small dark lumps under the tips, as they do on a real chair. The mesh back overrides the third: its back is a see-through mesh on a frame.

## Shape

An assembly with two kinds of piece. The base, column, spine and arms are a tube frame: the legs swept as channel, the spine and arms as flat bar, the column as a round tube, the casters as the recipe builds them. The seat and back are not: they are foam under fabric or vinyl, and no tube frame step builds them.

**The cushions** are padded slabs. As [map part 5](../map.md#5-recipes) lets a recipe do, they borrow the [panel box](../recipes/panel-box.md)'s steps 1 and 2: a box whose top edges and upright corners round by its own round, its bottom edges sharp where it sits on its shell. The back's "top" is the face toward the person. For now they are plain slabs: a crowned top, a waterfall front and a back that cups the person wait for the padded slab recipe. They are not a [soft lump](../recipes/soft-lump.md): foam holds its shape, and nothing about a cushion sags, gathers into a neck or presses flat on the ground. The upholstery's seams, the welt round each cushion's edge and the fabric's weave go in the normal map.

**Which sizes drive the others.** The base diameter and leg width set the star. The seat height sets everything above it: the column is as long as is left after the casters, the mechanism and the seat thickness, since it runs down through the hub. That keeps it longer than the lift at every corner, so raised, the tube never leaves its cover. The seat's width and depth set its cushion and shell, and the back's sizes are its own, measured from the seat. Overall height, width and depth follow and aren't written. The base reaches farthest out, except where a high back leans back past it.

**The base** is what a builder sees most from above. Its legs are channels, open underneath, their ribs in the normal map. The base picks change only the surface: polished on aluminum and chrome, matte on black plastic, the same shape on all three, which keeps loop arms on a metal base inside the budget.

**States.** Lowered is the default, how a chair ends up once its gas lift leaks. Raised lifts the seat, back and arms by the lift, showing the column's bare tube above its cover. Tilted back is lowered with the seat and back turned back together by the tilt, as a chair is left when the tilt lock is off. The seat turns on its column, but on a still model it faces the front, with one leg straight back under the back. The mechanism tilts with the seat, so the seat never sinks into it.

**Left and right.** The lift lever is on the sitter's right, which is -X, the left as you face the chair's front.

## Goes together

- The arms pick decides the arms. T-arms, a post and a pad, are the usual task chair's. Loop arms, a flat bar from the seat to the back, are the executive's. None is the armless task chair. A missing arm leaves its bolts' holes in the seat shell.
- Vinyl upholstery, often sold as leather, is mostly on the executive chair; fabric is mostly on the others. Any variant takes either. Peeling vinyl, flaking off in patches to the cloth behind, is a look, not a damage.
- The base pick decides how the base ages. Black plastic fades and chalks; polished aluminum dulls; chromed steel ages as plated, as the shared lists' Finishes say.
- A missing caster leaves its socket's hole in the leg's tip. Four casters still hold the chair level.
- Torn splits the seat's upholstery from the front edge back, up to about half the seat, its edges curling, with the foam showing pale yellow in the gap, not dark; on the back, it opens one corner. On the mesh back, torn opens the mesh.
- Cracked runs through the back shell or a plastic leg.
- Bent kinks the spine just above the seat, the shared bend, toward halfway between +X and the back, so the back hangs askew and reads as broken from the front, not reclined: the broken-back chair. With loop arms, which hold the back, bent kinks the +X loop arm instead, halfway up its front upright, outward toward +X, so its back end swings out and down clear of the seat, its tab torn off the back shell; the back stays.
- Snapped breaks the back off at the spine, leaving a 30 mm stub of flat bar; with loop arms, their tabs tear out with it and the arms' back ends stand free. Or it breaks one arm off at its post. Each broken end, the stub's or a torn tab's, takes the texture's broken-edge spot.
- Burned leaves the shells, the spine and the mechanism bare where the upholstery and foam burned away. A plastic base slumps and loses its casters; a metal base stands, blackened. Melted isn't listed: a chair's plastic softening without a fire doesn't read as its own damage.

## References

To add: a black mid-back task chair from the front three-quarter showing the star base and t-arms, a high-back vinyl executive chair from the side showing its loop arms, and a curbside chair with a split seat.

## Exceptions

None.

## Open

The default task chair's sizes are unchecked, read only from search summaries; the high-back executive's are from one maker's sheet. The base diameter, the hub height and the column are from replacement-part listings seen only in search summaries. The leg width, seat thickness, seat round, back round, back width, back thickness, back gap, back lean, tilt, tube, bar thickness, the hub's width, the arm pads, the lever, the mechanism's size and the lumbar pad are estimates. The era is an estimate, from general knowledge of when gas lifts and five-legged bases became usual. The tightest range corner (seat height 380, seat thickness 100, lift 127) leaves the column only 3 mm more than the lift and its 30 mm inside the hub; a taller mechanism or caster would break it. The cushions are plain padded slabs until the padded slab recipe, which the couch will test, says how a crowned top, a waterfall front, a back that cups the person and an executive's stitched rolls are built.
