# Plastic fork baseline: 92 triangles (detailed: 224)

Under: 82 triangles. Same 512 x 128 texture and painting code, no normal map, same origin and size.

| | Detailed | Baseline | Under |
|---|---|---|---|
| Triangles | 224 | 92 | 82 |
| Outline area that differs | | 4.29% | 4.62% |
| Differs by more than 2 px | | 0% | 0.02% |
| Farthest off, average | | 1.31 px | 2.19 px |
| Farthest off, worst | | 2.4 px | 3 px |

No unseen triangles and no spare flat ones.

## What is kept

Parts: "handle and head" (52), "tines" (30), "snapped tine" (10). The detailed model is one mesh. Draws merge on export.

| Group | Triangles | What looks wrong without it |
|---|---|---|
| Handle end face | 3 | A hole at the end |
| Handle end to the ring at -79 mm (bottom, two walls, ridge) | 10 | The rounded end turns square (this is "under") |
| -79 to the ring at -48 mm | 10 | The handle narrows and no longer lies flat where the bend starts |
| -48 to the neck ring at -24 mm | 10 | No pinched neck, no bend |
| Neck to the ring at 11 mm, where the ridge dies out | 9 | No join from handle to head. The ring at 11 mm makes the oval |
| Head, 11 mm to its end at 44.5 mm | 8 | No head |
| Head end face | 2 | You see into the head through the gaps |
| Three whole tines, four sides each | 24 | With three sides the edge turns into a dotted line and the dark side is lost |
| Their tip caps | 6 | Open tips |
| Snapped tine, four sides and its slanted break | 10 | No snapped tine, or an open end |

## What moved into the texture

- The rib's flat top and two slopes became one ridge. The painted lines at 1.9 mm each side, already there, carry its edges.
- The head's very low rib (0.1 to 0.5 mm) is now flat.
- Six cross-rings went (-81.5, -72, -34, -10, 8 and 28 mm; 8 became 11). Nothing needed painting for them.

Two changes are not texture:

- Three corners on each face where the ridge dies out are shaded as flat top. This removes a slanted line at the neck.
- The tines now start at the head's end face. In the detailed model they start 2 mm inside the head.

## The "under" version

It drops the ring at -79 mm and widens the end ring, saving 10. The handle end goes from rounded to square-cut, with a corner about 1.5 px past the detailed one. This is a close call: it shows when enlarged or from above, and hardly at all in the near picture.

Other cuts tried, which showed more:

- **No side walls, knife-edged tine tips (56):** the fork reads as a flat ribbon. The dark side edge is gone and the tips fade out (outline 10.8 px off).
- **Three-sided tines with a tip cap (80, with side walls on the body):** dotted line along each tine.
- **Flat handle with no ridge (84):** walls twice as dark and tall, and the end reads as a block.

## Rules that were wrong, unclear or missing

- "Under about 20 pixels wide, 3 sides are enough" failed on the tines (10 px wide, 3.5 px thick). One side face sat nearly edge-on to the camera and broke into dots. "Flat bars stay 4-sided" should say it covers any flat section, tapered ones too.
- Nothing says that the thin side wall of a flat object counts. Here 1.5 mm (under 4 px) mattered a lot.
- "Take normals from the detailed shape" says nothing for a detailed model that is flat-shaded, as this one is.
- The rules ask for a face-on and a low view, but compare.mjs saves neither. A scratch copy of it, kept out of the repo, made them.
