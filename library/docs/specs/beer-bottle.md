---
format: 7
name: Beer bottle
status: draft 0.8, 2026-12-06
reference: beer-bottle-reference.md
also called: [longneck, stubby, bomber, forty, brown bottle, beer, cork and cage]
group: Packaging
category: Drinks
id: null                     # not assigned yet
goes with: [bottle cap, cork, bottle crate]

tags:
  material: glass
  era: about 1900 to now
  place: [roadside, ditch, alley, bar, parking lot, campsite, beach, junkyard]

shape:
  complexity: single shape
  recipe: {name: spun profile, top: crown finish}
  rings: 8                   # along the profile, where it curves
  sizes:                     # mm. The anchor is real, rounded to 1 mm. The range is where the generator may go
    body diameter:   {anchor: 61, range: [55, 96]}
    height:          {anchor: 229, range: [150, 300]}
    body height:     {ratio: 0.52, range: [0.5, 0.65], of: height}
    shoulder length: {ratio: 0.11, range: [0.09, 0.16], of: height}
    neck base width: {anchor: 32, range: [28, 45]}
    neck top width:  {anchor: 23, range: [21, 23]}      # under the lip; at most 23, so the lip stands out 1.5 mm each side
    finish diameter: {anchor: 26}
    finish height:   {anchor: 6, range: [5, 6]}        # at most the crown cap's 6 mm, so its skirt always reaches the lip's underside
    foot radius:     {ratio: 0.07, range: [0.05, 0.1], of: body diameter}   # how far the rounded foot reaches up and in
    glass wall:      {anchor: 3, range: [2, 5]}
    cork proud:      {anchor: 20, range: [15, 25]}                          # with a cork: its top above the lip
    cork top width:  {ratio: 1, range: [0.9, 1.05], of: finish diameter}    # with a cork: its mushroomed top, widest a little under halfway up
    cork depth:      {ratio: 1, of: cork proud}                             # with a cork: how far it goes down into the bore
    foil reach:      {ratio: 0.2, range: [0.1, 0.3], of: height}            # with a foil wrap: from the top down, never past the neck's base
    wax reach:       {ratio: 0.08, range: [0.08, 0.15], of: height}         # with a wax dip: from the top down, at least the finish plus 6 mm, never past the neck's base
    wax thickness:   {anchor: 2, range: [1, 3]}
    drip length:     {ratio: 0.5, range: [0.2, 1], of: wax reach}           # below the wax's edge, never past the neck label's top
  loose parts:
    - cork, only with a cork closure; in the bore, its top flat on the lip and rounded over, the wire cage printed on it, the bore it fills left out; gone when opened
  fixed details:
    - crown finish, a thick lip ring at the top, its underside a flat ledge out from the neck's top
    - body label, from 0.17 to 0.83 of the body height, 360 degrees round
    - foil wrap, only with a foil wrap closure; the cap's faces and the neck's own down to the foil reach, opaque; opened, torn off above the lip
    - wax dip, only with a wax dip closure; the neck's own faces down to the wax reach, pushed out by the wax thickness, opaque, three to six drips in the outline, each one side wide, the cap left out; opened, cracked off 1 to 4 mm under the lip's underside, the glass kept under it

variants:                    # each one writes only what differs from the object
  longneck 12 oz: {shoulder: rounded}
  stubby:
    body diameter: 66
    height: 157
    body height: {ratio: 0.64}
    shoulder length: {ratio: 0.1}
    neck base width: 40
    shoulder: rounded
  bomber 22 oz:
    body diameter: 74
    height: 280
    body height: {ratio: 0.54}
    shoulder length: {ratio: 0.15}
    shoulder: long and sloped
  forty 40 oz:
    body diameter: 95
    height: 300
    body height: {ratio: 0.58}
    shoulder length: {ratio: 0.13}
    shoulder: long and sloped
  belgian 750 ml:
    body diameter: 80
    height: 291
    body height: {ratio: 0.58}
    shoulder length: {ratio: 0.15}
    finish diameter: 29
    shoulder: long and sloped
    closure: cork
each variant: [sealed, opened]

picks:
  shoulder: rounded or long and sloped
  closure: crown cap, cork, foil wrap, or wax dip     # sealed; foil and wax go over a crown cap
switches:
  - neck label, from 0.25 to 0.75 of the neck, 360 degrees round

damage: [chipped, cracked, snapped, shattered, shot]
tints:
  glass: brown or green or clear
  label background: white
  neck label: white
  foil: gold
  wax: red
labels: true

exceptions: {}
---

# Beer bottle

The facts are in the block above, and this page explains them. Built on the [template](template.md). Sources and reasons: [beer-bottle-reference.md](beer-bottle-reference.md).

A glass bottle with a crown cap, for one or two servings of beer. Brown, green or clear, and one of the commonest things left behind wherever people drank.

## Must-haves

1. A straight-sided body with a rounded foot.
2. A shoulder that narrows into a neck. The neck is long on the longneck and short on the stubby.
3. A crown finish at the top: a thick lip ring that the cap crimps onto.

All three show from the default hero angle at arm's length, as the probe found. Under a foil wrap or a wax dip the lip's shape still shows through the covering, as a ring at the top.

## Shape

From the base up: the body, the shoulder, the neck, then the finish. The rings, from the foot's edge up: the foot's edge, the body's bottom where the rounded foot meets the straight side, the body's top where the shoulder starts, the shoulder's middle, the neck's base, the neck's top, the lip's underside and the lip's top. Height runs from the base to the top of the finish, on the glass. Body height runs from the base to where the shoulder starts. Body height and shoulder length are shares of the height, so every height leaves room for a neck, and their ranges keep one at every corner. The neck is what is left: it starts at the neck base width where the shoulder ends and tapers to the neck top width under the finish.

The finish height is the lip alone, from its underside, where the cap's skirt crimps, to the top. It is never taller than the crown cap, so the skirt always reaches under the lip. Its diameter is 26 mm on every variant but the Belgian 750 ml, whose 29 mm finish takes a cork and wire cage, or the 29 mm crown cap. The neck's top and the lip's underside are two rings at one height: the lip steps straight out from the neck on a flat ledge. The neck top width stops at 23 mm, so the lip always stands out enough to read.

The foot radius is a share of the body: the rounded foot reaches that far up the side and that far in under the base, as one curve.

A rounded shoulder takes the recipe's curve default: it bulges out before it turns in to the neck. A long and sloped one is nearly a straight cone: its middle ring sits only a little outside the straight line from the body's top to the neck's base.

The labels follow the shared lists' rule for labels on glass: each is made from the bottle's own outer faces where it covers it. The body label's band is a share of the body height, so it stays on the straight part above the foot; the neck label's band is a share of the neck, from the neck's base up. Both wrap all the way round, with the seam at the back. Many bottles, stubbies most of all, have no neck label.

## Closures

A sealed bottle is closed one of four ways, the closure pick. None changes the bottle's sizes, except that the cork needs the Belgian 750 ml's larger finish, so it comes with that variant.

- **Crown cap**, the default: the [bottle cap](bottle-cap.md), crimped over the lip.
- **Cork**: pushed into the bore, its top mushroomed out over the lip, held by a wire cage hooked under the lip. The cage's wire is thinner than the shared lists' limit for the mesh, so it is printed on the cork, legs and top plate; the twist under the lip is left out.
- **Foil wrap**: thin foil pressed over a crown cap and down the neck, as on many European lagers. Like a label on glass, it is the bottle's own faces taking the opaque material, and over the top it is the cap's faces. Its creases go in the normal map. It covers the lip, so the cap's flutes don't show.
- **Wax dip**: a crown cap dipped in wax, as on some craft beers. The wax has a thickness the mesh shows, so the neck's own outer faces are pushed out by it, down to the wax reach, with a few drips running below the edge in the outline, each as wide as one side of the bottle. The cap and the glass's inside under the wax are hidden, and left out.

Foil and wax reach down from the top of the finish, as shares of the height; on a short neck they stop at the neck's base, so they never cross the shoulder.

## Goes together

- A sealed bottle's model includes its cap, crimped over the lip. Height doesn't include the cap, so sealed and opened share one height. The cap is its own object, the [bottle cap](bottle-cap.md): the sealed bottle takes its 26 mm variant, crimped, with its size and look.
- An opened bottle has no cap. A cap lying nearby is placed by the scene, not the bottle.
- Opened, each closure shows how it was opened: the cork and cage are gone, and the bore shows; the foil is torn off above the lip, leaving the neck's foil with a ragged top edge in the texture; the wax is cracked off a little under the lip's underside, leaving the neck's wax with a jagged top edge in the outline and the glass of the lip bare above it.
- A foil wrap is the neck's dress, so it comes without the neck label. A wax dip with the neck label stops at the label's top edge, and so do its drips.
- The cork is the Belgian 750 ml's. A generated bottle picks it only with the 29 mm finish.
- Snapped breaks round the middle of the shoulder. The edge is jagged: points alternate above and below the shoulder's middle, each between a sixth and a third of the shoulder's length from it, no two the same. The broken-off neck is not in the model, and the neck label goes with it; the body label stays. Shattered leaves only the base, with the bottom of the body label up to the break, since the label is the glass's own faces; the pieces are glass shards, their own object.
- Each named variant carries its own shoulder. The pick is for bottles the generator makes between them.

## References

To add: a side view of a longneck and a stubby, a close view of a crown finish, a snapped neck, and a corked, a foiled and a waxed neck.

## Exceptions

None.

## Open

Unchecked estimates: the body height and shoulder length shares, both neck widths, the finish height, the foot radius, the glass wall, the long shoulder's curve, where the labels sit, the Belgian 750 ml's shares and finish, and every closure size. Cork and wax aren't in the shared materials, so the material tag still lists glass alone, as it leaves out the paper labels and the steel cap. Dates of each variant. Whether a bottle can hold liquid, and if so whether the fill level is a variant, a switch or a look.
