# Motorcycle tire: baseline

Read experiments/baseline/rules.md, then experiments/baseline/light-brief.md for how to work. Your object is "motorcycle tire". Your folder is motorcycle-tire.

**The detailed model:** experiments/scout/motorcycle-tire/model.js, 768 triangles (one mesh), map and normal map at 1024 px. Where its parts have no useful names, give yours plain ones. Its pictures are experiments/baseline/models/motorcycle-tire-source-near.png and -source-around.png. Judged at 2 m, where 1 mm is about 0.74 pixels.

**Must still show:**
1. A narrow ring lying flat, its tread a round crown, almost a half circle, with short sidewalls and an open, hollow hole.
2. The crown worn flat down the middle, the crushed spot and the blister.
3. The slanted grooves and the faded lettering, which stay in the texture and normal map.

**What must come off:** nothing.

**Watch for:** **What the car tire taught** (864 to 512 triangles, already accepted): the outside ring kept its 24 sides, since the hole and the crown are outline from above. The inside of the tire, behind the sidewalls, never makes the outline: its far rings took 8 sides, stitched to the full count at the lips of the hole. A sidewall ring that bulges can draw the edge of the hole at a slant, so look before you cut its sides. The tread and lettering stay in the texture and normal map. This one is smaller in section, 136 mm, so it needs fewer rings than the car tire. The crown is its outline from the side.

**How low:** round things save less than boxes, because their sides are their outline. Between 40 and 55% of the detailed count is likely here. Share corners between neighbouring triangles (an indexed mesh) wherever the shading and texture run on.
