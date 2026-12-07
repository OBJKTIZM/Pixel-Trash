---
format: 7
name: Oil drum
status: draft 0.3, 2026-12-07
reference: oil-drum-reference.md
also called: [55 gallon drum, 200 litre drum, steel drum, barrel, oil barrel, fuel drum, 44 gallon drum, chemical drum]
group: Containers
category: Drums
id: null                     # not assigned yet
goes with: [wood pallet, hand truck, fuel hand pump]

tags:
  material: steel
  era: about 1905 to now
  place: [junkyard, gas station, garage, farm, factory, warehouse, building site, roadside, ditch, alley, dump, camp]

shape:
  complexity: single shape
  recipe: {name: spun profile, top: lid below a rim}
  rings: 12
  sizes:                     # mm. The anchor is real, rounded to 1 mm. The range is where the generator may go
    diameter:          {anchor: 595, range: [470, 610]}    # over the rolling hoops, the drum's widest point
    height:            {ratio: 1.472, range: [1.4, 1.6], of: diameter}   # the floor to the top chime's top
    hoop stand-out:    {anchor: 11, range: [6, 12]}        # how far each rolling hoop stands out from the body wall
    hoop band:         {anchor: 25, range: [19, 38]}       # how tall each hoop is, up the side
    hoop rise:         {ratio: 0.333, range: [0.3, 0.36], of: height}   # the floor to the lower hoop's middle; the upper hoop sits as far down from the top
    chime stand-out:   {ratio: 0.55, range: [0.4, 0.8], of: hoop stand-out}   # how far each chime stands out from the body wall, never past the hoops
    chime height:      {anchor: 13, range: [10, 16]}
    head recess:       {anchor: 16, range: [10, 22]}       # from the top chime's top down to the top head, and from the floor up to the bottom head
  loose parts:
    - large bung, a 2 inch plug about 64 mm across standing about 6 mm off the top head, its middle 0.37 of the diameter right of the head's middle; missing, its hole is printed dark
    - small bung, a 3/4 inch plug about 35 mm across standing about 6 mm off the top head, its middle 0.37 of the diameter left of the head's middle; missing, its hole is printed dark
  fixed details:
    - top chime, the rolled seam joining the top head to the body, its top a flat ring
    - bottom chime, the rolled seam joining the bottom head to the body, standing on the floor, its underside a flat ring
    - top head, the flat end sunk inside the top chime by the head recess
    - bottom head, the flat end set up inside the bottom chime by the head recess
    - lower hoop, a rounded ridge round the body, its middle at the hoop rise
    - upper hoop, a rounded ridge round the body, its middle as far down from the top as the lower hoop is up
    - stencil, from 0.42 to 0.58 of the height, 100 degrees round, centered on the front

variants:                    # each one writes only what differs from the object
  55 gallon: {}
  open head:
    recipe: {top: lid under a clamp ring}
    ring stand-out: {anchor: 17}                           # how far the clamp ring stands out from the body wall, past the hoops
    ring height: {anchor: 32}
    lid below ring: {anchor: 10}                           # the clamp ring's top down to the lid's middle
    lever length: {anchor: 180, range: [150, 220]}         # along the ring
    without: [large bung, small bung, top head, top chime]
    loose parts:
      - lid, a flat steel disc over the curl, seen only at its middle's height inside the ring's lip, its two pressed rings in the normal map at 0.86 and 0.93 of its radius; off when opened
      - clamp ring, a channel round the lid's edge and the curl, a flat step out at its bottom, its top at the height, its top lip reaching in to the body wall, its lever a flat bar bent to its face, about 25 mm tall and standing 10 mm off it, the lever's middle on the front at the ring's middle height; off with the lid
    fixed details:
      - curl, a rolled bead round the open top, as tall as a chime and standing out as far as one, its top 6 mm under the clamp ring's top; opened, it is the drum's top, with the inside wall one sheet in below it, 1 mm
    each variant: [sealed, opened]
  30 gallon: {diameter: 476, height: {ratio: 1.574, range: [1.5, 1.6]}}

switches:
  - hazard diamond, a square sticker standing on one corner, from 0.43 to 0.57 of the height, 25 degrees round, its middle 70 degrees right of the front
  - spill streaks, dark oil run from the large bung over the top chime and down the body

damage: [dented, crushed from the side, flattened, burned, rusted through, shot]
tints:
  drum: blue or black or red or green or yellow or gray or white
  print: white or black or yellow   # the stencil, one ink
  inside: gray or red-brown   # bare steel or a lining; shows only on an opened open head
labels: true

exceptions:
  sides: 20
---

# Oil drum

The facts are in the block above, and this page explains them. Built on the [template](template.md). Sources and reasons: [oil-drum-reference.md](oil-drum-reference.md).

The 55 gallon steel drum: a tall painted cylinder ringed by two rolling hoops, made to ship oil, fuel and chemicals. Emptied drums are kept for anything, rolled behind sheds, dumped in ditches and left to rust, so a drum on its own says the world ended.

## Must-haves

1. A tall cylinder, about one and a half times as tall as wide, ringed by two rolling hoops at a third and two thirds of its height.
2. A rolled chime at the top and bottom, with the top head sunk inside the top chime.
3. On the closed head, two bungs on the top head, on opposite sides: the large one reads as a round cap, the small one as a dot.

The open head overrides 3: a clamp ring round the top, standing past the hoops, with its lever across the front. All three show from the default hero angle at 2 m.

## Shape

The twelve rings, from the bottom, each named after the chime, hoop or body edge it marks: the bottom chime's bottom, at the floor; the bottom chime's top; the body's bottom, a flat step in at the same height; the lower hoop's bottom, its peak and its top; the upper hoop's bottom, its peak and its top; the body's top; the top chime's bottom, a flat step out at the same height; and the top chime's top. The diameter places the two hoop peaks; the body's own diameter is the diameter less two hoop stand-outs, and the chimes stand out from it by the chime stand-out. Each hoop's bottom and top sit half the hoop band either side of its middle, on the body wall, so the hoop is a low rounded ridge. The chime height places the two chime steps.

The chime's top is a flat ring from its outside in to the body wall, and the top head drops straight down inside it by the head recess. The bungs stand on the head and stay below the chime's top at every size, as real drums are made, so a drum stacks and a rolling drum never knocks its caps. They lie on a line from left to right through the head's middle, so both show from the front. They are bare plated steel, not painted, so they stand out gray against the head in any drum color.

Every size that is pressed or rolled from the sheet, the hoops, chimes and head recess, stays in millimeters, since a 30 gallon drum has the same ones. Height is a share of the diameter, because drums of every size keep about the same proportion. The bungs are standard fittings, the same on every drum, so their sizes are in their phrases.

The stencil sits in the band between the hoops, since a label can't cross the hoops' rings. Its words are a made-up product name and a few made-up warning words, never a real brand or a real shipping mark. The hazard diamond is a made-up sign in its own colors, orange and black, not a real hazard class.

**Open head.** The top chime and head give way to a curl, a rolled bead round the open top, and a lid laid over it, held by a clamp ring round both. Sealed, the ring stands where the top chime would: its bottom and top take the place of the top chime's two rings, and the lid's middle sits inside it. The body wall stops at the ring's bottom; the wall under the ring, the curl and the lid's rise to it are hidden all round and left out. The lever is part of the ring's piece and its length is a size, since it carries the open head's must-have. Opened, the lid and ring are both off; the curl's two rings take their place. The drum's top is then the curl, a little under the sealed height. That is expected: the outline is measured sealed, as map part 3 says, and the opened drum is that much shorter. The inside is spun as the recipe says, a straight band one sheet in, with the bottom head as its floor. The inside tint says whether it is bare steel or lined.

## Wear

Rolling wears the paint off the hoops and chimes first, down to bright steel and then rust, since a drum is rolled on them. Rust starts there and at the bottom chime, where water sits.

## Goes together

- Only the open head opens. A closed head stays sealed; a bung that is missing leaves a printed hole.
- Spill streaks need the large bung, so they don't come on a drum with it missing, and not on the open head.
- Dented: the dents go in the body's plain faces, between the hoops and between a hoop and a chime, never on a hoop or chime, which stay round. The shared row's deeper dents for a big plain face apply.
- Crushed from the side: not squeezed evenly. One side caves in at the middle height, between the hoops, and the hoops kink inward where they cross the cave; the far side and the chimes stay round. The shared row's 40 to 60% across is measured at the cave's deepest point only.
- Flattened: the drum crusher's flat cake. The heads stay round and flat and the wall folds out between them, about 1.15 times the diameter, not the shared 1.3. A flattened open head has lost its lid and ring.
- Burned: the paint burns off to dark, blistered steel and the outline stays. A closed head's top head bulges up level with the chime's top, as a sealed drum does in a fire, and its bungs ride on the bulge. An open head's lid doesn't bulge: its gasket burns first and lets the pressure out.
- Rusted through: the holes sit low on the body and along the bottom chime, where water stands.

## References

To add: a front view of a closed head drum with its hoops and stencil, a top view of the head with both bungs, and an open head with its lever ring beside a 30 gallon.

## Exceptions

Sides: 20. The probe measured how far the top's outline swings in and out, seen from above at 2 m: 6.5, 3.9, 2.7 and 2.1 pixels at 12, 16, 20 and 24 sides. At the medium class's 16, the chimes and hoops show their corners; the hoops make corners easier to see than a plain can's wall does. 20 reads round at 2 m, at 640 triangles, the biggest gain for its cost; 24 adds little, seen mostly at 1 m.

## Open

Bolt rings on the open head, which a variant can't add as its own pick. Body beads, small ribs pressed between the hoops on some drums. Liquid in an opened drum, like rainwater, waits on the recipe's liquid question. Unchecked estimates: the chime height, the head recess, the hoop band, the bungs' sizes and how far they stand, the open head's ring, lid, lever and curl sizes, the lid's pressed rings, the stencil's and the diamond's places, the colors, the burned and flattened numbers, the side crush's shape, and the open head's lid not bulging when burned.
