# Truck tire: baseline

Read experiments/baseline/rules.md, then experiments/baseline/light-brief.md for how to work. Your object is "truck tire". Your folder is truck-tire.

**The detailed model:** experiments/scout/truck-tire/model.js, 712 triangles (casing 336, crown 48, retread cap 328), map and normal map at 1024 px. Where its parts have no useful names, give yours plain ones. Its pictures are experiments/baseline/models/truck-tire-source-near.png and -source-around.png. Judged at 2 m, where 1 mm is about 0.74 pixels.

**Must still show:**
1. A tall square-shouldered tire lying flat, with nearly straight sidewalls and an open, hollow hole.
2. The retread cap peeled off on one side: a thick strip that leaves the tread, bends up and stands well above the tire, with its broken end.
3. The shoulder teeth that step the outline.
4. The bare casing where the cap has gone, the lettering on the upper sidewall, the earth in the grooves.

**What must come off:** nothing.

**Watch for:** **What the car tire taught** (864 to 512 triangles, already accepted): the outside ring kept its 24 sides, since the hole and the crown are outline from above. The inside of the tire, behind the sidewalls, never makes the outline: its far rings took 8 sides, stitched to the full count at the lips of the hole. A sidewall ring that bulges can draw the edge of the hole at a slant, so look before you cut its sides. The tread and lettering stay in the texture and normal map. The cap takes almost half of the triangles: that is the first place to look. Where it still lies on the tire it needs no underside, and only its teeth and edges show. The peeled part needs its thickness and a smooth curl. The detailed one reads a little like a plank, so don't make it straighter. Keep the teeth in the outline, but each may need fewer triangles.

**How low:** round things save less than boxes, because their sides are their outline. Between 40 and 55% of the detailed count is likely here. Share corners between neighbouring triangles (an indexed mesh) wherever the shading and texture run on.
