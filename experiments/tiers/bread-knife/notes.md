# Bread knife: notes

4 looks. No old model. Texture 512 x 128, shared by both sides and both steps.

| Step | Blade | Handle | Total |
|---|---|---|---|
| Lowest | 18 | 32 | **50** |
| One up | 20 | 56 | **76** |

**Named** a bread knife from the picture at both steps. From the black shadow: "most likely a serrated bread knife".

**The lowest loses** one corner of the round tip and the rounded butt.

**The family's rules**
- **Rule 5 is wrong for teeth.** As shape, fifteen scallops would cost at least 60 triangles, more than the whole knife. Cut out of the texture they cost none, and the shadow has them.
- **Teeth must be cut a little deeper than life.** They lie flat and are seen from low down, so a 3 mm hollow is about 3 pixels. I went from 3.2 to 4.
- **Rule 1's "corners where the profile turns" is thin for a curve.** With three corners the round tip looked snapped. It needs five.
- **Missing: wear can rub out the soul.** My first worn edge flattened six scallops and packed the rest with plaster, and the knife stopped reading as a bread knife. Now it flattens about three, and the points of the plastered ones stay bare steel.

**Weak spots:** the plaster is close in colour to the stage's ground. One viewer couldn't tell residue from chipping.

## What the viewers said, word for word

**Lowest:** "A knife: specifically a serrated bread knife, old and worn. Parts visible: Long, narrow, straight steel blade with a rounded tip. Scalloped (serrated) cutting edge, with pale chipped or crusted patches towards the tip. Plain spine. Small dark maker's mark near the handle. Rust at the blade's base. Wooden handle of two scales, with a worn pale patch and a long crack. Full metal tang showing between the scales. One bright rivet, and one dark hole where a rivet is missing."

**One up:** "A bread knife: a long, serrated kitchen knife with a wooden handle, old and worn. Parts visible: Long, narrow steel blade with a rounded tip. Plain, straight spine. Scalloped (wavy) serrated edge. Small dark maker's mark near the handle. Two wooden handle scales, with a dark crack and a pale worn patch. Full metal tang showing between the scales. One bright rivet, and one dark hole where a rivet is missing. Rust where blade meets handle. Cream-coloured residue or chipping along the edge near the tip (unclear which)."

**Lowest, black shadow from above:** "A knife, seen as a solid black silhouette. Most likely a serrated bread knife: long, nearly parallel-sided blade with a blunt, rounded tip and scalloped edge. Parts visible: Handle, flaring towards the butt, with a chamfered end. Narrower neck where handle meets blade. Heel: small square step down at the blade's start. Straight spine. Scalloped (serrated) cutting edge, scallops shallower or uneven mid-blade. Rounded, faceted tip. No rivets, bolster or surface detail can be seen."

## Blind check

Asked again because the viewers above may have been shown the names of the knife folders. These saw a copy of the picture outside the repo under a name that says nothing, and each was asked what else had hinted at the answer.

**Named from the picture. No longer named from the black shadow:** one viewer of three said bread knife first. The other two said a disposable plastic knife, with a bread knife second. All three saw the scallops and the round tip. A shadow shows no size, and the two knives share that outline. The project's name may have pushed toward "disposable", as all three say. The plan was one viewer; two more were asked after the first said plastic knife.

**Lowest:** "A bread knife: long, scallop-serrated and round-tipped, old and discarded-looking. Parts: steel blade, spine, serrated edge, rounded tip, faint etched maker's mark, rust at the heel, cream residue (butter or dough?) along the edge near the tip; two wooden handle scales, metal tang between them, one rivet, a dark empty rivet hole, a long crack, a pale worn patch. Outside hints: nothing named a knife; the folder name "Pixel Trash" and a skill's "filled trash bag" example suggested only trash."

**Lowest, black shadow from above, first:** "A serrated table knife in solid black silhouette. Most likely a one-piece disposable plastic knife; a small bread knife is possible, since a silhouette shows no material. Parts: flared handle with angular butt end, narrower neck, small step at the heel, straight spine, blade, scalloped cutting edge (teeth uneven mid-blade), blunt rounded tip. Outside hints: the file name gave nothing, but my context showed the project folder "Pixel Trash" and a "filled trash bag" example, which may have nudged me toward "disposable"; "serrated knife" comes from the picture."

**Shadow, second:** "A serrated knife, shown as a solid black silhouette. Most likely a bread knife; a disposable plastic knife is possible, since no material or scale shows. Parts: handle, flared towards an angular butt; narrower neck; stepped heel; long straight spine; blade; scalloped serrated edge, uneven mid-blade; blunt, rounded tip. Hints besides the picture: nothing named the object. The file name "t9.png" says nothing, but the working folder "Pixel Trash" and a skill example, "filled trash bag", suggest trash items, which may have prompted my plastic-knife alternative."

**Shadow, third:** "A serrated knife, shown as a solid black silhouette. Best guess on kind: a one-piece disposable plastic table knife. A small bread knife is possible; the outline alone can't settle it. Parts: flared handle with angled butt end, narrower neck, small step at the blade's heel, straight spine, scalloped cutting edge (uneven mid-blade), blunt rounded tip. Hints: nothing named a knife, but the project folder "Pixel Trash" and a skill description mentioning "filled trash bag" suggested trash, which may have nudged me towards "disposable"."

## Description, for the generator

Millimetres. x runs from the joint (0) toward the tip, and below 0 into the handle. z runs across: minus is the spine side, plus the edge side.

1. Blade corners (x, z): spine at the handle -10, -13; spine end 184, -14; round tip 197, -9.5, then 203.5, -1, then 203.5, 9; end of the edge 196, 18; heel 2, 20.
2. Thickness: 2 at the handle, 1.8 at the spine's end, 1.6 and 1 round the tip, none from the tip's last corner along the edge to the heel.
3. Handle, joint to butt (x, spine side, edge side, thickness): 0, -14, 12.5, 16; -48, -12.5, 11, 18; -123, -14, 18.5, 18.
4. One up: a sixth corner in the tip, five handle sections, the butt drawn in at -124.
5. Joint: none. The heel drops 7 below the handle.
6. Edge: scallops 12 apart and 4 deep, round hollows between sharp points, from the heel to 182 along the edge. Cut out.
7. Marks: a hollow ground into the steel above each scallop, bright at the edge and darker behind; three rivets 8 across at -20, -60, -100; the tang's steel line; an etched wheat ear at 16 to 44, -1.
8. Colours: steel #a4a9ae brushed along its length, hollows #d6dadb, honey beech #b27c44, steel rivets #c4c5c1.
9. Wear, edge: points worn flat from 78 to 122; one scallop snapped at 146; long scratches along the blade from 40 to 185, in its lower half.
10. Wear, plaster: cream crust #ded8ca in the scallops from 108 to the tip, 4 to 11 up the blade, the points left bare. A smear of the same on the grip, -108 to -34, on the edge side.
11. Wear, joint: rust out to 10 to 35 along the blade; a dark water stain over the handle's first 15.
12. Wear, handle: the front rivet gone, a dark hole, and a split along the grain from the joint through it to -92.
13. Lies: blade heavy, tips forward until the tip touches the ground.
