# Bicycle tire: baseline

Read experiments/baseline/rules.md, then experiments/baseline/light-brief.md for how to work. Your object is "bicycle tire". Your folder is bicycle-tire.

**The detailed model:** experiments/scout/bicycle-tire/model.js, 760 triangles (casing 640, liner 120), map and normal map at 1024 px. Where its parts have no useful names, give yours plain ones. Its pictures are experiments/baseline/models/bicycle-tire-source-near.png and -source-around.png. Judged at 2 m, where 1 mm is about 0.74 pixels.

**Must still show:**
1. A thin floppy ring lying nearly flat, out of round, 64 mm at its tallest.
2. The crease where it folds into a wave, at the front.
3. The amber gum inner wall against the black knobby tread, with the scalloped edge between them.
4. The knobs that step the outline, as far as they show at the judging distance.

**What must come off:** nothing.

**Watch for:** The section is only about 54 mm, or 40 pixels, so it needs very few faces round it: perhaps a tread face, a shoulder and an inner wall. It is an open U, seen from inside through the big hole. Put the corners round the ring where it wanders and creases, more of them there and fewer where it runs evenly. The hole is big and its edge is outline from above, so the ring keeps about 20 sides. The scallops can be paint.

**How low:** round things save less than boxes, because their sides are their outline. Between 40 and 55% of the detailed count is likely here. Share corners between neighbouring triangles (an indexed mesh) wherever the shading and texture run on.
