# Probe: Drink can

- **Spec:** `library/docs/specs/drink-can.md`, status "draft 0.5, 2026-12-03"
- **Spec commit:** `8da4283`, repo at `8d271e8`. The spec, shared lists, map and template had no unsaved changes.
- **Built:** 8 variants × sealed and opened (16 models), plus "crushed from the side" on all 8. Probed 2026-12-04.
- **Evidence:** `results.json` (every measurement), `shots/`. To redo: `node field-guide/probes/tools/run.mjs drink-can`.

## Result

| Check | Result | Measured |
|---|---|---|
| Triangles (small: 100 to 300) | pass | 168 to 252. Damaged 264 to 348, under the 600 allowed. |
| Texture (small: 512, one set) | pass | 512, one texture set |
| Sizes within 1 mm | can't tell | Heights and lengths pass. Diameters pass at the polygon's corners, but are 2.2 mm under across its flats (guess 1). Two failures follow from gaps: the flat top's rim and the pull ring. |
| Pivot at base center, front +Z | pass | Base at y = 0, centered to 0.001 mm. Front is the label's middle (guess 19). |
| One material | pass | 1 on every model |
| Readable at 0.6 m | fail at the hero angle | 231 px tall on a 1920 × 1080 frame. Body, color and brand read. The tab and opening don't: the rim hides them at tilt 30. They read at tilt 60. |
| At 10 m | pass | 14 px: only the red and the outline read, as the map's rule expects |
| Damage keeps the texture layout | pass | All 8 damaged models cover exactly the same texels as their whole models (0 differ, at 128 × 128) |
| Variants from sizes alone | fail for 2 of 8 | Five variants come out right from their sizes. Stay tab gives the same model as standard 12 oz. Pull ring and flat top need the build to know them by name. |
| Range corners | pass | All 256 corners of the size ranges build a can whose parts fit |

Shots: `sheet.png` (all variants, sealed and opened), `sheet-damaged.png`, `near.png` (0.6 m), `far-10m.png`, `hero-*` and `top-*` (the lid from tilt 60), `texture.png`.

## What the numbers mean

**Corners and flats.** A low-poly can is a 12-sided polygon, not a circle. Measured from corner to corner it is 66 mm, as the spec says. Measured across two flat sides it is 63.8 mm, 2.2 mm less. The rule "sizes within 1 mm" passes or fails depending on which one the spec means, and nothing says.

**Triangles.** The spec's Exceptions line says "about 150 triangles". The probe lands at 232 for a standard can: 120 for the outside wall (6 rings × 12 sides), 36 for the domed bottom, 48 for the rim, 12 for the lid and 16 for the tab. That's inside the small budget, but well over 150. Reaching 150 would mean dropping the dome or the rim's inside wall.

## Guesses

Each guess is the smallest one that let the build go on. The code marks each one (`// guess 3`).

| # | What the spec didn't say | The guess |
|---|---|---|
| 1 | Where a diameter is measured on a 12-sided polygon | At the corners |
| 2 | What `rings: 6` counts | Rings on the outside wall, from foot to rim: foot edge, foot curve, body bottom, body top, shoulder curve, rim top |
| 3 | How tall the foot's taper is | It rises as much as it narrows (9 mm on a standard can) |
| 4 | The shoulder's curve | One ring between body and rim, bulging outward |
| 5 | Where the neck top diameter is measured, and the rim's width | At the rim's outer edge. A flat rim top 1.5 mm wide. |
| 6 | How deep the domed foot is | A tenth of the body width, with one ring between edge and middle |
| 7 | Which part of the can the label covers, and where the rest goes on the texture | The label is the straight body only, on the top half. Foot, shoulder, rim, lid, bottom and tab share the bottom half. |
| 8 | Where the tab sits, its shape and thickness | Centered on the lid, long side front to back, six-sided, 0.8 mm thick, no underside |
| 9 | Where the opening sits, its shape, and whether it is a hole | Toward the front, 1 mm in from the rim, six-sided. Printed on the lid, not cut: a score line when sealed, dark when opened. A cut lid would need the inside modeled. |
| 10 | What an opened stay-tab can's tab looks like | It stays flat |
| 11 | The pull ring's size and shape, and whether it replaces the stay tab | It replaces the tab. A flat six-sided ring as wide as the tab (16 mm), hole 10 mm, 0.8 mm thick, at the lid's middle. |
| 12 | The flat top's rim width: it keeps the object's neck top diameter (52) but the prose says the lid is as wide as the body | Rim at body width, so the neck top diameter fails |
| 13 | The flat top's two punched holes | Six-sided, 8 × 10 mm, front and back, 2 mm in from the rim |
| 14 | The lid designs to pick from | One design only |
| 15 | How far "crushed from the side" goes | The body's middle squeezed to 40% across, bulging 20% front to back, with 4 extra rings to bend |
| 16 | Tint colors and label art | Placeholders: red label, gray metal, brand letters 25 mm tall |
| 17 | Aluminum and steel looks | Drawn the same. Looks aren't written yet. |
| 18 | The camera for the judging distance, and which way the hero angle turns | 60° field of view on 1920 × 1080. Turn 20 goes toward +X. |
| 19 | Which side of a round can is its front | The label's middle, and the opening, face +Z |

## What failed

1. **The tab and opening don't read at the hero angle.** The lid sits 6 mm below the rim, so at tilt 30 the front rim hides the nearest 10 mm of a 49 mm lid. That's where the opening is. In the hero shot only the back edge of the tab shows, and the opening not at all, so the must-have "a tab or ring on the lid, and its opening" can't be seen. Compare `hero-standard-12-oz-opened.png` with `top-standard-12-oz-opened.png`.
2. **Two variants can't be built from sizes.** Pull ring needs a ring the spec gives no size for, and must drop the stay tab, which the block lists for every variant. Flat top must drop the tab too, and needs two holes with no size or place. The rule that it has neither is only in the prose ("the flat top overrides 2 and 3").
3. **Stay tab and standard 12 oz give the same model.** They differ only in era and in the lid design pick, and the spec describes no lid designs.
4. **The flat top's neck top diameter.** The variant keeps 52 mm from the object, which can't be right with no neck and a lid as wide as the body.
5. **Diameters across the flats are 2.2 mm short.** This is a rule gap, not a build error: see "Corners and flats" above.
6. **The label bleeds onto the rim.** Guess 7 put the rim strip right against the label on the texture, with no gap, so a thin red line shows inside the rim (`hero-standard-12-oz-opened.png`). The probe's own mistake, but no rule asks for a gap between parts of the texture.

Not tested: normal maps (the probe bakes none), looks, labels as their own axis, and the other five damages.

## What the spec could add

Each says where it belongs, using the map's "How we keep it clean" table. These are suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Store a hero angle for the can, with a tilt near 60, so the lid reads. The rules already allow a spec its own. | The spec |
| 2 | Give the flat top `neck top diameter: 66` (its body diameter), or say it has none | The spec |
| 3 | Give the pull ring a size (ring diameter, hole) and the flat top's holes a size and place | The spec |
| 4 | A way for a variant to drop a fixed detail, so the block can say "pull ring and flat top have no stay tab". A proposal for exactly this was being written in map part 3 while this probe ran (unsaved, from the range, hand truck and sandbag): "a variant can change anything on the object". The can is one more spec that needs it. | The template |
| 5 | Describe the 2 or 3 lid designs, or merge the stay tab variant into the standard ones | The spec |
| 6 | Say whether diameters on low-poly round parts are measured at the corners or across the flats | Shared lists, next to sides on round parts |
| 7 | Say what `rings` counts | The template |
| 8 | A few shape ratios: foot rise, dome depth, rim width. The can is recognizable without them, but every build will guess differently. | The spec |
| 9 | Drop "about 150 triangles, 12 sides, one 512 texture" from Exceptions. The prose shouldn't repeat numbers, and 150 is too low for this shape. | The spec |
| 10 | Decide whether openings are cut or printed | Map part 3, beside "outline in mesh, print in texture" |
| 11 | For round objects, say where the front is (the label's middle) | Map part 3, beside "front facing +Z" |
| 12 | One line per damage shape on how far it goes | Shared lists, damage shapes |
| 13 | A camera (field of view, frame size) for the judging distances, and which way the hero angle turns | Shared lists, size classes |
| 14 | Say whether a twisted-off stay tab means the tab is gone, since a fixed detail can't come off | The spec |
| 15 | Say which part of the can the label covers, and which tint the shoulder, foot and bottom take | The spec |
| 16 | A gap (padding) between the parts of a texture layout, so colors don't bleed across | Map part 5, recipes |

The first three would fix most of what failed. Number 6 matters for every round object in the library, so it may be the most useful of all.
