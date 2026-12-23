# Beer bottle: baseline notes

Detailed 492 triangles, baseline **266**, under **258**. Same one 512 px texture, two materials, no normal map.
Standard material settings, geometry and texture only, so it survives GLB export.

Sides: 10 round the body, 8 round the neck, 10 round the lip and cap, 5 and 4 for the two label backs. Radii are
widened a little to keep the detailed model's average width. A band between two side counts takes the sum of the two
in triangles.

Outline against the detailed model (judging distance, 24 views), the same for both versions:

| Area differs | By more than 2 px | Farthest off, average | Worst |
|---|---|---|---|
| 1.90% | 0.13% | 3.17 px | 4.0 px |

## What is kept

| Triangles kept | Count | What looks wrong without it |
|---|---|---|
| Base disc | 8 | An open bottom when it lies on its side |
| Foot slope (foot edge to body bottom) | 20 | No rounded foot |
| Body wall, one band from foot to shoulder | 20 | No body |
| Body label, its own band just proud of the glass | 20 | No label |
| Body label's plain back, 5 sides | 10 | The print shows mirrored through the glass, from above |
| Shoulder, lower band (with the middle ring) | 20 | The curve turns into a straight cone, 11 px off |
| Shoulder, upper band (10 sides to 8) | 18 | No shoulder |
| Neck below the neck label | 16 | No neck |
| Neck label, a band of the neck itself | 16 | No label |
| Neck label's plain back, 4 sides | 8 | The amber glow above the neck label goes dull |
| Neck above the neck label | 16 | No neck |
| Lip ledge (8 sides to 10) | 18 | A gap under the lip and the cap's skirt |
| Lip side | 20 | No thick lip with the cap off |
| Lip top, with a painted mouth | 8 | An open tube with the cap off |
| Cap, flared skirt | 20 | No crimped cap |
| Cap, bevelled top edge | 20 | Reads as a flat tin lid |
| Cap, top | 8 | Open cap |

The compare tool counts 18 lip triangles as never seen. They sit under the cap and are there for when it comes off.

## What went, and where

- **The inside skin (132).** The glass is front-faced with transmission, so another transmissive face behind it never
  reaches the picture. All it did was cast faint shadows on things seen through the glass.
- **Both label backs (48 to 18).** Real faces still, but fewer: they are only seen dimly through the glass.
- **The bore and inside base,** with the cap off: a dark round mouth painted on the lip's top.
- **The rings at the body label's edges.** The glass runs in one band from foot to shoulder and the label wraps round
  it, 0.5 mm proud of the glass (label 0.25 mm out, glass wall 0.25 mm in). Same corners on both.
- **Sides:** 12 to 10 and 8.

The neck label's printed border shows as a thin upright line at the back, where its ends meet. The detailed model has it
too; it reads as the label's seam, so it stays.

## The two label bands

**Body: taken.** Two bands where there were three, 20 fewer. A long band drags the rounding at its ends along its whole
length, which moves the highlights, so the straight wall is shaded straight and the short foot and shoulder bands keep
their rounding.

**Neck: tried, not taken (16 more triangles kept).** The neck is exactly straight between its ends, so the shape
allows it. The highlights don't: with one band, the streak below the label runs as one long bright line where the
detailed model has a shorter one. It shows in the near picture. No choice of end normals gave both neck ends back. The
`oneNeck` switch in `model.js` builds it, at 250.

**Flicker.** Counted pixels where glass shows through the body label, over many angles: none at 0.2 and 0.6 m. With
a near plane of 0.1 m, none at 3 and 6 m either. With the compare stage's very small near plane (a thousandth of the
distance), a little at 3 m and more at 6 m (about 1% of the label): the depth buffer can't split 0.5 mm there. The
detailed model has no overlap, so it has none.

**GLB.** The exported file renders the same as the live build, pixel for pixel, once the texture's anisotropy is set to
4 again. GLB doesn't store it, and without it the thin lines on the neck label blur.

## Under (258)

The neck label's back goes. The amber glow above the neck label goes dull: a small patch, faint in the near picture.

Other cuts judged too far, all showing more:

- One band for the neck (250): the long highlight line. Saves the most and shows the most.
- No back for the body label (256): mirrored print from above.
- 8 sides on the lip and cap (248): the cap reads as an octagon.
- 8 sides all round: the label edges turn angular and the print bends.
- No bevel on the cap: it changes shape.
- No middle ring on the shoulder: the shoulder's curve is gone.

## Rules that were wrong, unclear or missing

- Missing, for labels: wrap the label round the surface as its own band, slightly proud, and run the surface behind it
  in one piece. Say the gap (about 0.5 mm here), and that the corners must match.
- Missing: lengthening a band changes its normals. Check highlights on glossy things, not only the outline.
- Missing: a baseline should use only what survives GLB export (no shader edits).
- Missing: parts of one round shape may take different side counts.
- Missing, for glass: try removing the inside skin first. Transmissive faces don't see each other.
- The brief's "liquid line": the bottle has no liquid. The edge seen through the glass above the label is the far
  label's inner face.
