# Cup detail

An experiment, kept apart from the library and the Field Guide. Started 2026-12-08 at the owner's ask.

**The question:** how much detail does a to-go coffee cup need, and how few triangles can carry it? If a slider ran from the fewest triangles to "decent detail", where does it stop being worth adding more?

The library's paper cup today is the Field Guide's `assets/extra/coffee-cup_01.glb`: 200 triangles, three meshes, flat colors and no texture. It reads as a cup but carries almost no detail.

## What the real thing is

From retail listings (2026-12-08), rounded:

| | 12 oz | 16 oz |
|---|---|---|
| Rim across | 89 mm | 89 mm |
| Base across | 58 mm | 58 to 60 mm |
| Height, no lid | 110 mm | 133 mm |
| Sleeve height | 60 to 70 mm, about halfway up | the same sleeve |

- One lid fits both sizes, since the rim is the same.
- The lid (corrected 2026-12-08 from the owner's reference photos of two common black sip lids): a stepped skirt that snaps over the rolled rim, a narrow ledge, and a raised middle nearly as wide as the skirt (about nine tenths across), its sides leaning out a little. The sip hole is a rounded slot, about 13 by 5 mm. On the two lids in the photos it is in the raised middle's front wall; the owner wants it on top instead (see below). The top carries pressed lettering round its edge, a recycling mark and a pinhole vent. Some have a recessed channel across the top as well (the "traveler" style).
- The sleeve: corrugated kraft board, about 1.5 mm thick, glued into a ring. It slides; it sits roughly halfway.
- The cup: paper with a side seam and a rolled rim, and a recessed bottom with a short foot ring.

Today's model is 80 mm across and 58 mm at the base, so it is 9 mm too narrow at the top and tapers less than the real cup. Its sleeve is 45 mm tall, short of the real 60 to 70.

## Where today's 200 triangles go

| Piece | Triangles | Seen? |
|---|---|---|
| Cup wall, one band, 20 sides | 40 | Yes |
| Cup bottom | 20 | Yes, when it lies on its side |
| Cup top, under the lid | 20 | **Never** |
| Sleeve, one band | 40 | Yes |
| Lid's sloped side | 40 | Yes |
| Lid's top | 20 | Yes |
| Lid's underside, on the cup top | 20 | **Never** |

So about 40 triangles (a fifth) are never seen. The rest go on **20 sides with only two rings each**: all the budget is spent on roundness, none on the profile. That's why it looks plain. The lid is a cone with no skirt, ledge or ring, and there is no texture to carry the rest.

## What the research says

**1. Spend triangles on rings, not on sides.** A round object costs `sides × 2` triangles for each ring band, plus about `sides` for each flat disc. A to-go cup is recognized by its profile (the lid's steps, the overhang, the sleeve's edge), and each of those is a band. So the same 200 triangles buy far more cup at 12 sides with eight bands than at 20 sides with two.

**2. How many sides are enough.** How far a polygon's edge falls inside the true circle, on an 89 mm rim seen at the library's judging distance for small objects (0.6 m, on a 1080p screen):

| Sides | Edge falls in by | On screen |
|---|---|---|
| 8 | 3.4 mm | about 5 px: plainly faceted |
| 10 | 2.2 mm | about 3 px |
| 12 | 1.5 mm | about 2 px: the library's default |
| 16 | 0.9 mm | about 1 px |
| 20 | 0.5 mm | under 1 px |

Past 16 sides the gain is invisible at arm's length, and on the ground at 2 m or more even 10 sides is under a pixel. Smooth shading hides the facets everywhere but the outline.

**3. What earns a place in the mesh,** by its size on screen at 0.6 m (about 1.5 px per mm):

| Detail | Real size | On screen | Where it goes |
|---|---|---|---|
| Lid skirt overhang | 2 to 3 mm out, 7 mm tall | 4 px out, 11 px tall | Mesh: it's the outline |
| Lid's raised middle, its rim and ledge | 3 to 10 mm | 5 to 15 px | Mesh |
| Spout: the rim's front curving up | 3 to 5 mm | 5 to 8 px | Mesh, for free: lift the front points of two rings, no new triangles |
| Sleeve's top edge | 1.5 mm step | about 2 px | Mesh if the budget allows; it catches the light |
| Sleeve's bottom edge | 1.5 mm step | about 2 px, mostly in shadow | Texture and normal map |
| Sip slot, vent hole | 1 to 13 mm | 2 to 20 px | Texture: dark print and a normal-map dent |
| Skirt's stacked steps, rounded rim and shoulder | 0.3 to 1 mm | 1 to 2 px | Normal map |
| Raised lettering, recycling mark with its code, mould number, the circle round the top | 3 to 5 mm letters | about 5 to 8 px | Normal map; readable only close up |
| Sleeve corrugation | 3 to 5 mm flutes | 5 to 8 px | Normal map |
| Rolled rim bead, foot ring | 2 to 3 mm | 3 to 4 px | Normal map |
| Side seam, glue seam, print | under 1 mm | | Color texture |

**4. A 512 texture is the right size.** The body strip (the sheet's top half) wraps 280 mm round the cup in 512 pixels: about 1.8 texels per mm, a little more than the 1.5 screen pixels per mm at arm's length. Sleeve flutes get 5 to 9 texels each, enough for a normal map.

**5. What others do.** Store-bought game cups run about 240 triangles for an indie prop, about 400 to 650 for a mid-level one, and 1,000 to 2,000 at their closest level of detail, almost always with a normal map. The library's small class (100 to 300) sits at the indie end, which this object can reach with the profile done well.

**6. The library may already split the lid off.** The shared lists say a closure, "like a cap", counts its triangles apart from its object's, with up to 100 of its own. If a cup lid counts as a closure, the cup keeps 100 to 300 and the lid adds up to 100. The library also lists **cup lid** as its own object, in Tableware. Which way it goes is the library's call, not this experiment's.

## The ladder

One cup (12 oz, white, kraft sleeve, sip lid) built at each rung by the same code: the library's triangle steps, which build the model again at each count rather than thinning it. Counts are for the lid on, with one texture.

| Rung | Sides | Bands | Triangles | What's modeled | What's only in the texture |
|---|---|---|---|---|---|
| 1. Fewest | 10 | 3 | about 76 | Taper, lid overhang, lid top, spout curve | Sleeve, ledge, raised middle's wall, sip hole, everything else |
| 2. Today, done well | 12 | 4 | about 116 | Plus the raised middle's steep wall (the skirt and ledge run together) | Sleeve edges, the skirt's edge, the rim and dip, sip hole |
| 3. Sweet spot | 12 | 8 | about 212 | Plus sleeve top edge, the skirt, the ledge, the rim with a shallow dip inside | Sip hole, vent, lettering, flutes, rolled rim, seams, foot |
| 4. Rich | 16 | 8 | about 284 | The same profile, rounder | The same |

Each band costs `2 × sides`; the formula is `(2 × bands + 2) × sides − 4`, the base and the lid's middle being the two discs.

**The guess:** rung 3 is where it stops paying. It costs about what today's model does, but puts the triangles into the lid's steps and the sleeve. Rung 4 only rounds the outline, which shows mostly up close. Rung 1, at well under half today's count, may be enough for a cup lying on the ground in a pile.

**Can it go under 200?** Yes. Today's shape alone, in one mesh at 12 sides with no hidden faces, is about 90 triangles. The detail rungs 3 and 4 add come from the texture and normal map, which today's model doesn't have.

## Variants to try after the ladder

From the owner's reference pictures, each one at the sweet spot, and only with the owner's go-ahead:

- Lid: the sip lid as built, a traveler lid with a recessed channel across the top, no lid (the inside shows: one more band and a floor).
- Sleeve: corrugated kraft, smooth printed, none, a double-wall ripple cup.
- Size: 8, 12, 16 and 20 oz.
- Damage and states: lid popped off, tipped over, stepped on (damage may use twice the top: 600), sleeve slid down, coffee stain.

## Rules

- **Nothing here changes the library or the Field Guide.** Findings go to the owner; ideas move only with the owner's go-ahead.
- Real sizes stay the authority (the table above), with ranges, not precision.
- Models are made from code and kept; GLB files and pictures are ignored by git.
- No real brands or logos; any print is invented.

## What was built (2026-12-08, the owner's go-ahead)

One generator, [model.js](model.js), builds all four rungs from one full profile. A rung only picks which rings it builds and how many sides; the texture and its layout are the same at every rung.

| | Triangles | Cup | Lid | Draws | Texture | Size |
|---|---|---|---|---|---|---|
| Today | 200 | 120 (with the sleeve) | 80 | 3 | none | 86 × 122 × 86 mm |
| Rung 1 | 76 | 28 | 48 | 2 | 512: colour, normal, roughness | 93 × 126 × 93 mm |
| Rung 2 | 116 | 34 | 82 | 2 | the same | the same |
| Rung 3 | 212 | 82 | 130 | 2 | the same | the same |
| Rung 4 | 284 | 110 | 174 | 2 | the same | the same |

The counts match the plan above exactly. The rungs are two meshes, cup and lid, on one material, so the lid can come off later and its triangles count apart.

**What the pictures show** (for the owner to judge; these are first reads):

- **At arm's length** (`row-near.png`, each cup alone at its real size on a 1080p screen), rung 1 already reads as a to-go cup, and more so than today's, because of the texture: the ribbed sleeve, the sip hole and the lid's ribs are all paint and normal map.
- **Rungs 2 to 4 differ mostly in the lid.** Rung 3 adds the skirt's edge, the ledge, the rim with its dip, and the sleeve's top edge, which show from low down and close up. Rung 4 only rounds the outline.
- **The spout is free.** Lifting the front points of the rim and the dip's edge curves the lid up at the front at every rung, with no new triangles (`rung-4-low.png`).
- **The sip hole is texture only, and that is enough** once it sits in the right place: on top of the spout at its front edge, astride the rim, so it shows from the front and from above.
- **The lid is the expensive part.** At rung 3 it takes 130 of the 212 triangles, more than the 100 a closure gets on its own. If the library makes the lid a closure, rung 3's lid needs one ring fewer, or 10 sides.

**The first lid didn't look real enough** (the owner, 2026-12-08: "it doesn't totally look like a real coffee cup"), and its hole was in the wrong place. It had a narrow raised ring with a dip in the middle, and the front of the ring lifted into a spout with the sip hole on its outer face. The lids in the owner's photos have no spout: the raised middle is wide and flat, and the slot is in its side wall. The lid was rebuilt from the owner's two reference photos (kept beside the pictures as `models/lid-ref-1.png` and `-2.png`, ignored by git: a maker's name shows on one) with the same number of rings, so every rung kept its count. The lesson for a spec: a lid's shape needs a real reference, not a description, because the "obvious" sip lid isn't the common one.

**The second lid lost what the owner liked** (2026-12-08): the rim round the top with the slight curve up at the front, and the hole on top. It also put the slot in the side wall, as on the photos, which the owner didn't want. The third lid keeps the second's skirt, wide ledge and steep wall, and brings back a rim with a shallow dip inside, the front curving up into a spout, and the sip hole on top of the spout at its front edge. Still the same rings, so the same counts. So the photos set the proportions, and the owner's taste sets the details.

**The third lid looked like a top hat** (the owner, 2026-12-08, with a side-view photo of two cups, kept as `models/lid-ref-3.png`): its raised middle was only three quarters of the lid across, over a wide ledge. The fourth lid moves the same rings: the raised middle is nearly as wide as the skirt, the ledge is a narrow step, the walls lean out a little, and the skirt overhangs the cup by 2.5 mm instead of 3. No rings were added.

**A lesson from building it:** a round part's rings must be unrolled in the texture as a straight strip. The first try unrolled the lid round its middle, like a top view, and with 10 to 16 sides every ring and the sip hole came out wavy: the texture's circles are cut by the straight edges between the sides. Only a flat cap can take a top view.

## Files

```
README.md        this page
learnings.md     what it taught, for the spec manager to read: research, not rules
model.js         the generator: build(rung) for rungs 1 to 4, and the texture set they share
tools/           the stage, the server and shoot.mjs, copied from scout's so the pictures match
results/cup.json measurements of today's cup and each rung
models/          GLB files and pictures, ignored by git
```

To remake the pictures, from the repo root:

```
node experiments/cup-detail/tools/shoot.mjs
```

It writes, for today's cup and each rung, `models/<name>-hero.png`, `-hero-wire.png` (with its triangles), `-back`, `-top`, `-top-wire`, `-low`, `-lid` (straight down on the lid, close) and `-near` (at arm's length), and `.glb`. And for all five: `row-hero.png`, `row-hero-wire.png`, `row-top.png`, `row-top-wire.png`, `row-low.png`, and `row-near.png`.

**The ladder, by hand:** run `node experiments/cup-detail/tools/serve.mjs` and open `http://localhost:4192/experiments/cup-detail/tools/stage.html?ladder` (any of the repo's servers that serve it from its root will do, like spec-weight's on 4190). A slider steps from today's cup through the rungs; switches show the triangles, all five side by side, and the view from arm's length. Drag to turn round it, scroll to come closer.

## Status

- 2026-12-08: research pass done.
- 2026-12-08: the four rungs are built and pictured beside today's cup, with the ladder page. The owner liked them, but not the lid.
- 2026-12-08: the lid rebuilt from the owner's reference photos: a flat plateau with the sip slot in its front wall, no spout, pressed lettering on top.
- 2026-12-08: the owner's notes on it: bring back the rim and the curve, and put the hole on top. Done.
- 2026-12-08: the lid's proportions fixed from a side-view photo (it read as a top hat): a wider raised middle over a narrow ledge, the same rings and counts.
- 2026-12-08: more lid detail in the normal map only, at the owner's ask: three stacked steps on the skirt, the rim and the skirt's shoulder rounded, a circle round the flat top, the recycling mark (arrows round a 6, PS under it) and a mould number. A faint moulding grain was tried and turned down, as it looked like orange peel. The owner is to judge it.
- 2026-12-08: the owner's pick: the library browser's Paper cup shows rung 3, its Triangles slider stepping through all four (library/browser/README.md, "Cup detail"). The browser reads `model.js` and `results/cup.json` from here, and the site copies both, so a change to either shows online at the next publish. Keep `build(rung)` and the results' rung entries as they are, or change the browser with them.
- Next, only with the owner's go-ahead: the variants above at the rung the owner picks.
