# Survey one: wear

What good wear in this library does, written so a kit could reuse it. 2026-12-25.

**Read:** the wear code of 30 models: the oil drum, the office chair, the eight hand-painted knives and 20 picked scout models. **Looked at:** pictures of all 30, and of the generator's knives. **Measured:** the 16 knives, clean against worn, and the drum's rust. Shares marked "by eye" are estimates. Paths start at `experiments/`; L is the line number.

## 1. The causes

Ten causes cover what I read. Each is a rule about a place, and the material decides the colour.

| Cause | Shape it draws | Follows | Materials | Of 30 | Best example |
|---|---|---|---|---|---|
| **Ran down**: water ran from a feature | Thin streaks, one way only. They start at full strength, narrow, wander and end raggedly at different lengths | The lower side of a hole, rim, ridge or bolt, then "down" | Metal most; also cloth, plastic, glaze, wood below iron | 13 | `tiers/cleaver/model.js` `bladeWear` L187-198 |
| **Stood**: water, or anything wet, sat there | A filled area with a wavy but crisp border and a dark line on it. A few loose spots beyond. Mould in clusters on cloth, card and food | Height above the ground, or distance from the low edge. A ring where it pooled on top | Nearly all | 19 | `tiers/machete/model.js` `bladeWear` L166-170 |
| **Crevice**: damp and dirt held in a gap | Uneven fingers growing out of a line, darkest in the gap | Joints, seams, rivets, slots, grooves | Metal and wood most; also rubber, plastic, glaze | 18 | `tiers/bread-knife/model.js` `bladeWear` L201-204 |
| **Rubbed**: held, or rubbed in use | On high lines, broken dashes of paler or bare material. Where a hand closed, dark grease | Ridges, rims, edges, the grip | Nearly all | 22 | `scout/keg/model.js` L188-194; grip: `tiers/cleaver/model.js` `handleWear` L208-210 |
| **Knocked**: hit, chipped, dented | Small, hard and angular: pale lifted rim, bare material or rust inside, a bruise around | A list of hits, thicker near edges and corners | Hard things | 15 | `scout/gas-cylinder/model.js` `chip` L134; `tiers/cleaver/model.js` L199-204 |
| **Dragged**: scraped | Straight scratches in one direction, some light, some dark | The direction of use, inside one band | Nearly all | 18 | `tiers/bread-knife/model.js` `bladeWear` L192-194 |
| **Split**: cracked or torn | A wandering dark line, widest where it starts, with a pale lip along one side. A tear shows the layer beneath | Starts at a hole, edge or bend, then follows the grain | Wood, plastic, rubber, card, glass, cloth | 20 | `tiers/bread-knife/model.js` `handleWear` L214-217 |
| **Dried on**: something spilled or stuck | A solid patch with a hard edge and a thin darker rim | Where it landed: hollows, a drip, the working edge | Any | 11 | `tiers/bread-knife/model.js` `bladeWear` L197-200 |
| **Heat** | Bands of colour in a fixed order, then soot or char, then ash | Distance from the hot end | Steel, wood, plastic, cloth | 4 | `tiers/steak-knife/model.js` `bladeWear` L176-187 |
| **Outdoors**: sun above, dirt below | One wide soft change: paler where the sun reached, dirtier low down | Which side faced up; height | Nearly all | 24 | `scout/heating-oil-tank/model.js` L195-198 |

*Outdoors* is the one soft cause, so it is the one that turns into a grey wash. Keep it faint.

Most scout models also sprinkle scratches and specks over the whole surface. That has no cause and follows nothing. A little of it belongs to the material; it shouldn't count as wear.

## 2. What a cause needs to know

The list splits in two. The kit can work out the first half from the shape. Someone has to say the second half, because it is the object's story.

| The kit works it out | What it means | Where it is used now |
|---|---|---|
| Real position | Millimetres along and across, so a mark never changes size with the object | Every knife |
| Distance to an edge, and how far along it | Two numbers for any line on the object | `along` in `tiers/cleaver/model.js` |
| Holes and rivets | Centre and radius of each | `HOLE`, `RIVETS` |
| Joints and seams | Lines where parts meet or paint traps water | `rows` in the oil tank |
| High and low places | Ridges get rubbed, hollows fill | The car tire reads its own height picture, L446-469 |
| Grain | The direction the material splits and streaks | All wooden handles |
| Material, and what lies beneath | Paint over steel, print over card, plating over brass | `chip`, label tears |
| Where the marks are | So a crack goes round a rivet and lettering stays readable | `onRivet` in the steak knife, `skip` in the car tire |

| The story says | What it means | Example |
|---|---|---|
| Which way was down | While it wore, not how it lies now | The cleaver hung by its hole |
| What touched the ground, and how deep | Sets the tide line | The machete stood on its nose |
| Which side faced up | Sun, dust and pools | The oil tank's top |
| Where it was held | One zone | Cleaver grip |
| Where it worked | A stretch of the edge, and the direction of the stroke | Bread knife, 40 to 185 mm |
| Where it was hit | A list the shape and the paint both read | `DENTS` in the oil drum, `NICKS` in the cleaver |
| The hot end | One point or line | Steak knife's tip |
| How old | One number | None of the 30 has it; the knives can only switch wear off |

## 3. Designed against generic

The generator's `spread` (`tiers/knives/family.js` L247-266) asks one question for every kind of wear: how far is this point from the middle of an oval? It has a setting, `hug`, to cling to the rim. None of the eight knives uses it.

| Knife | By hand | By `spread` | What a kit can copy |
|---|---|---|---|
| **Cleaver** | Rust rings the hole. The run goes only toward the handle, narrows as it goes, and is cut into streaks about 1.7 mm wide and 40 mm long. The ends vary by up to 35 mm either way | Two ovals, one on the hole and one beside it. The second is widest in its middle, so it reads as a separate patch | Start at the hole's edge; go one way; narrow; end unevenly |
| **Machete** | Rust fills the nose to a tilted line, going from none to full in 10 mm, with a dark line on the border. Spots thin out beyond it | An oval 74 mm long. Its rust takes about 25 mm to fade, inside a film twice that wide | Fill to a line; draw the line; scatter a few spots past it |
| **Paring knife** | The stain is measured from the cutting edge, so it follows the curve. Its border is 1.6 mm wide, with a brown line. The bright sharpened edge is painted over it | An oval laid near the edge, with blotches. No border | Measure from the real edge; keep the border crisp; let causes happen in order |

Two things stand out:

- **Fade.** In `spread` the fade is a share of the mark's size, so bigger marks are blurrier. By hand it is a few millimetres at any size.
- **Half-worn surface.** Both sets are equally plain: on average 65% by hand and 66% by generator. But 19% of the generator's surface is only slightly changed, against 12% by hand. It has more on seven of the eight knives.

So the generator doesn't have too much wear. Its wear has no edge and no reason. Ovals aren't wrong in themselves: by hand they do hand dirt and the mouse-gnawed patch well.

## 4. What can't be shared

These should stay hand-written, one or two per object:

- Hunting knife: leather gnawed by mice, with tooth marks.
- Snap-off cutter: a thumb smear in wet paint, and gum left by tape.
- Bread knife: points worn flat and one snapped, which changes the shape too.
- Office chair: duct tape half over a split.
- Car tire: the cut with cords showing, and the bubble.
- Inner tube: patches and talc. Pizza: the bite.
- Pocket knife: a broken corner showing the brass liner.

## 5. How much is plain

| Model | Plain | Wear gathers |
|---|---|---|
| Oil drum | 65%, measured | Bottom 10 cm with the underside (94% rust), top rim and lid (41%). Between them, 4 to 26% |
| Cleaver | 70%, measured | Hole and run, spine, nicks, butt |
| Machete | 62%, measured | Nose, cutting edge, grip |
| Paring knife | 57%, measured | Cutting edge, butt |
| Steak knife | 55%, measured | Tip, teeth, both ends of the handle |
| Detergent jug | 85%, by eye | Spout and drip |
| Heating oil tank | 65%, by eye | Four seams, fittings, valve |
| Office chair | 60%, by eye | One corner, seat middle, metal arms |
| Keg | 35%, by eye | Rims, ribs, foot |
| Dumpster | 25%, by eye | Everywhere; worst at rims and foot |

The drum's figure counts rust only, and its cream lettering counts as rust, so it is slightly low. For the knives, "plain" means a colour change under 0.05 on the OKLab scale, roughly where I start to see one. That limit is my choice.

## What the kit should do

1. **Write one rule per cause**, each starting from a real feature. No oval-at-a-point as the default.
2. **Set borders in millimetres**, with a line on them where something wet dried.
3. **Let causes happen in order**: outdoors first, then water, then heat, then rubbing and hits.
4. **Hold a budget**: two or three heavy places, and stop at about 40% covered.
5. **Make age move the reach**: the tide climbs, runs lengthen, cracks grow. Turning up the strength alone would give a wash. This is my guess; nothing here tests it.
6. **Leave a slot for one hand-written mark** per object.

## The tally

An x means the code draws that cause on purpose. Some calls were close, so read the totals as give or take two.

| Model | Material | Ran down | Stood | Crevice | Rubbed | Knocked | Dragged | Split | Dried on | Heat | Outdoors |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Oil drum | painted metal | x | x | x | x | x | x |  |  |  | x |
| Heating oil tank | painted metal | x | x | x | x | x | x |  | x |  | x |
| Gas cylinder | painted metal | x | x | x | x | x | x |  |  |  | x |
| Dumpster | painted metal, plastic | x | x | x | x | x | x | x | x |  | x |
| Bathroom scale | painted metal, glass |  | x |  | x | x | x | x |  |  | x |
| Hot plate | enamel, bare metal | x | x |  | x | x |  |  |  | x | x |
| Keg | bare metal | x | x | x | x | x | x |  | x |  | x |
| Food can | bare metal, paper | x | x | x |  |  | x | x |  |  | x |
| Wood crate | wood |  |  |  |  |  |  | x |  |  | x |
| Wood barrel | wood, iron | x | x | x | x |  | x | x |  |  | x |
| Wheeled trash bin | hard plastic | x | x | x | x | x | x | x |  |  | x |
| Detergent jug | soft plastic |  |  |  | x |  | x |  | x |  | x |
| Cereal box | card |  | x |  | x | x | x | x |  |  | x |
| Cardboard sheet | card |  | x |  |  |  | x | x |  |  | x |
| Car tire | rubber | x |  | x | x |  | x | x | x |  | x |
| Inner tube | rubber |  |  | x | x |  | x | x | x |  | x |
| Office chair | cloth, plastic, metal | x | x |  | x |  | x | x |  | x | x |
| Bulk sack | woven plastic |  | x |  |  |  |  | x |  |  | x |
| Wine bottle | glass, paper |  |  |  | x |  |  | x |  |  | x |
| Toothbrush holder | ceramic | x | x | x |  | x | x | x | x |  | x |
| Banana peel | food |  | x |  |  |  |  |  |  |  | x |
| Pizza slice | food |  | x |  |  |  |  | x |  |  | x |
| Cleaver | steel, wood | x |  | x | x | x |  | x |  |  |  |
| Machete | steel, wood |  | x | x | x | x |  | x | x |  |  |
| Bread knife | steel, wood |  |  | x | x | x | x | x | x |  |  |
| Steak knife | steel, wood |  |  |  |  |  |  | x | x | x | x |
| Paring knife | steel, plastic |  | x | x | x |  |  |  |  | x | x |
| Pocket knife | steel, brass, plastic |  |  | x | x | x |  |  |  |  |  |
| Hunting knife | steel, brass, leather |  |  | x | x | x |  |  |  |  |  |
| Snap-off cutter | steel, plastic |  |  | x | x |  | x | x | x |  |  |
| **Total** | | **13** | **19** | **18** | **22** | **15** | **18** | **20** | **11** | **4** | **24** |

