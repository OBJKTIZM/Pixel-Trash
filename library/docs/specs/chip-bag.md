---
format: 7
name: Chip bag
status: draft 0.4, 2026-12-07
reference: chip-bag-reference.md
also called: [potato chip bag, chips bag, crisp packet, crisps bag, snack bag, snack pouch, pillow pouch]
group: Packaging
category: Food
id: null                     # not assigned yet
goes with: [drink can, plastic drink bottle, candy wrapper, plastic shopping bag]

tags:
  material: plastic film
  era: about 1980 to now
  place: [convenience store, gas station, school, park, parking lot, roadside, ditch, fence line, living room, kitchen, landfill, camp]

shape:
  complexity: irregular
  recipe: {name: soft lump, rests: lying}
  sizes:                     # mm. Flat sizes are the bag as made, laid flat, seals included. Filled sizes are the sealed bag puffed with air, and are estimates
    flat width:   {anchor: 120, range: [100, 200]}                                       # across, edge to edge
    flat length:  {ratio: 1.5, range: [1.35, 1.65], of: flat width, outline: false}     # seal tip to seal tip
    seal height:  {ratio: 0.06, range: [0.04, 0.08], of: flat length}                   # each crimped end seal, from its tip to where the body starts
    filled length: {ratio: 0.88, of: flat length}   # seal tip to seal tip, puffed
    filled width:  {ratio: 0.9, of: flat width}     # across the waist, at the middle
    filled height: {ratio: 0.35, of: flat width}    # the thickness at the middle, lying
    opened length: {ratio: 0.95, of: flat length, outline: false}   # opened only: bottom seal's tip to the lower lip's tip
    opened width:  {ratio: 0.93, of: flat width}    # opened only: across the middle
    opened height: {ratio: 0.5, of: filled height}  # opened only: at its highest, a quarter of the way from the bottom seal
    top seal angle: {anchor: 135, range: [130, 160], unit: degrees}   # opened only: from the lower lip, level toward +X, up and back to the upper lip
  loose parts: []
  fixed details:
    - top seal, crimped across the +X end
    - bottom seal, the same across the −X end
    - back seal, a fin about 10 mm wide folded flat down the middle of the back from seal to seal, in the normal map
    - brand mark, on the flat bag's front, from 0.5 to 0.85 of its height and 0.1 to 0.9 of its width
    - food picture, on the flat bag's front, from 0.15 to 0.45 of its height and 0.2 to 0.8 of its width

variants:                    # each one writes only what differs from the object
  snack bag: {}              # about 1 to 2 oz
  large bag: {flat width: {anchor: 220, range: [180, 220]}, flat length: {ratio: 1.455, range: [1.35, 1.5]}}   # about 7 to 8 oz
each variant:
  - sealed, puffed with air, both seals crimped shut
  - opened, the top seal pulled apart into a mouth, the air gone
  - empty, balled up into a loose wad with no air, a seal sticking out of it

picks:
  finish: glossy or matte
switches: []

damage: [torn, flattened, shredded, melted]
tints:
  bag: blue or red or yellow or green or orange or black or silver   # the ground color printed over the whole outside
  print: white or yellow or red or black                             # the brand mark's one ink
  inside: silver or white                                            # the film's inner face, where the mouth, tears and folds show it
labels: true

exceptions: {}
---

# Chip bag

The facts are in the block above, and this page explains them. Built on the [template](template.md) and the [soft lump](../recipes/soft-lump.md) recipe, which holds what every bag shares. Sources and reasons: [chip-bag-reference.md](chip-bag-reference.md).

The shiny pillow of printed film that potato chips, corn chips and puffs are sold in, puffed with air so the chips don't break. It is bought, emptied and dropped in one sitting, and the film outlasts almost anything, so it turns up everywhere people ate on the move: roadsides, parking lots, school yards, under car seats.

## Must-haves

1. A crimped seal across each end: flat, as wide as the bag, standing out of the body like a fin.
2. A taut pillow body puffed with air: thickest in the middle, pinching to a straight line at each seal, the sides drawn in at the waist.
3. Bold print on shiny film: one ground color all over and a big brand mark across the front.

The opened state overrides the second: the bag lies softer and flatter, its upper lip tipped back over a mouth at the +X end where the silver inside shows. The empty state overrides the first two: a crinkled wad with silver in its folds, one seal poking out as a stiff fin, so it still reads as a chip bag and not a candy wrapper or a shopping bag.

## Shape

An irregular object, lying, built by the soft lump recipe with a crimped seal at each end in place of a neck. The flat sizes are the real ones, the bag as made: a tube of film sealed down the back, then crimped shut across both ends. The bag lies on its back, its front print facing up and its top seal at +X, so the hero angle turns toward the mouth when it is opened. From there the print reads turned 90°, as a real bag on the ground does.

The seals are the bag's own film, not a closure: they count with the bag, in its triangles and its outline.

**Puffed.** The sealed bag is the recipe's puffed pouch, with almost no creases. Across, its body is a lens: two shallow curves meeting at the two side folds, which stay sharp. The film running into a seal folds into a small point at each of the four corners.

**Sides and rings.** The two side folds are among the body's 12 sides. Along its length the top stays near its full height over the middle and falls over the last fifth of the body's length before each seal, measured seal line to seal line, so its rings crowd toward the seals. The fall is gentle, close to straight, never rounder than a parabola; a rounder one, like a quarter ellipse, runs the film short. The filled length leaves the film enough to cover a gentle fall at every range corner. The side folds and the line where each seal meets the body hold a fold or a seam, so they never go in triangle steps.

**The shapes.** The sealed bag is the first lump. The opened bag is the recipe's slump, lying, at the opened sizes, which take the place of the slump's shares so its film fits: the air gone, the chips pooled at the bottom seal's end, where it is highest, and the top falling to about 0.6 of that at the mouth. Its bottom lies flat from there to the mouth.

**The mouth.** The top seal's two halves are the lips. The lower lip lies on the ground, pointing +X. The upper lip's root sits at the mouth's top, about 0.6 of the opened height up and as far back toward −X from the lower lip's root, so the mouth leans back and faces halfway between up and +X; the top film's last stretch runs straight up to it. The upper lip is tipped back from its root at the top seal angle, so its silver inside faces up, and the hero angle looks down into the mouth. At the angle's anchor its tip stays under the opened height; with the tallest seals near 130 degrees it may stand a few millimeters above it, since the opened height measures the body. It is the recipe's open mouth without the folded-down rim: a shallow dip printed with the silver inside and a darker floor.

**Empty** is a loose wad, as thin film makes: about 0.55 of the flat width across, 0.45 of the flat length long and 0.4 of the flat width high. The film is stiffer than a shopping bag's and springs back, so its creases are sharp and few, with silver showing where they open. The silver shows only as narrow slivers deep in the folds, darkened by their shadow, not as open patches, which read as white. The top seal pokes out of the wad as a flat fin. On the wad, glossy and matte hardly differ, as on a real crumpled bag.

The film is about 40 to 70 micrometers thick, two or three films glued together, printed outside and silver inside. Glossy is the common finish; matte is on many kettle chip bags.

## Wear

Sun fades the print toward pale and bluish, and the ground color goes first. Every hard crease shows as a thin pale line, where the ink and the metal layer crack along it; a bag crumpled and smoothed out again is netted with them. The seals' ridges scuff to silver at their tips.

## Goes together

- Only the sealed bag is puffed. Opened and empty have no air.
- The finish goes on every state.
- Torn goes on the opened and empty bags: a split along the back seal or down from a corner of a seal, with ragged edges. Its flaps curl out to show the silver inside, each split into narrow tongues: three folded back over the top and two at the +Z side on the opened bag, two on the wad. Each tongue is about a quarter of the flat width long, about a third of that wide at its root and half as wide at its tip, creased across at about half its length. The tongues differ in length by up to a fifth, with narrow gaps between them and tips torn unevenly, not square, so they read as stiff film, not paper or blocks; the damaged model's larger budget pays for it. A tear in a sealed bag lets the air out, which makes it an opened bag.
- The opened bag and a flattened one are longer than the sealed bag; they keep its size class, as the template says for a state.
- Flattened goes on the opened and empty bags, not the sealed one, which would pop at its back seal first. Flattened, the bag lies at its flat sizes, a few millimeters high, creased in a few straight folds, with the crease lines from Wear.
- Shredded goes on the opened and empty bags left in the sun for years. This film is stiffer than a shopping bag's, so it cracks along its creases into stiff flakes and short ragged strips, not long threads. The seals last longest, and the print is faded.
- Melted goes on every state, and differs from the shared default: this film shrinks in heat rather than slumping, and a sealed bag bursts at its back seal first. The bag draws up to about a third of its flat length and a third of its flat width, and about half its state's height. What shows it melted, not small: the surface puckered into fine wrinkles running in from the edges, the edges curled up by about a quarter of the shrunk width, the print shrunk and browned over the rim's outer seventh, the gloss gone waxy, and a few beaded holes. At 0.6 m only the dark curled rim reads, so the curl is modeled and the browning is wide enough to show; the bead along the rim and the wrinkles are only printed and in the normal map, not modeled.

## References

To add: a sealed bag lying on a shelf or the ground, an opened bag with its seal pulled apart, a crumpled empty bag in grass, a sun-faded bag on a roadside. Own photos or free-to-use ones only, with any real brand covered or left out.

## Exceptions

None.

## Open

The filled and opened sizes, the seal height, the top seal angle, the lip's root, the torn tongues, the back seal's width, the wad's size, the melted size and the film thickness are estimates, unchecked. The default bag's size is from a general maker's guide that doesn't say where it measures; the US 1 oz bag, about 5 by 8 inches, is from a search summary only. The era's start, when metallized film replaced waxed paper and clear film, is unchecked. Larger party bags, about 13 to 16 oz, wait for a size of their own. Bags with a gusset or a flat bottom that stand on a shelf, and bags sealed into a tear notch, are left out. Whether chips spilled in front of an opened bag are a switch, like the sandbag's sand spill, or the pile builder's.
