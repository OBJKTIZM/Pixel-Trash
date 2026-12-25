# Tractor tire: baseline

Read experiments/baseline/rules.md, then experiments/baseline/light-brief.md for how to work. Your object is "tractor tire". Your folder is tractor-tire.

**The detailed model:** experiments/scout/tractor-tire/model.js, 1,228 triangles (one mesh, 44 lugs in it), map and normal map at 2048 px. Where its parts have no useful names, give yours plain ones. Its pictures are experiments/baseline/models/tractor-tire-source-near.png and -source-around.png. Judged at 3 m, where 1 mm is about 0.5 pixels.

**Must still show:**
1. A huge tire lying flat, round-crowned, with an open, hollow hole.
2. The big chevron lugs, standing 40 mm proud, leaning in a V and wrapping onto the shoulders. They make the outline from the side and from above.
3. The crushed place in the crown and the split in the sidewall.
4. The earth and straw packed between the lugs.

**What must come off:** nothing.

**Watch for:** **What the car tire taught** (864 to 512 triangles, already accepted): the outside ring kept its 24 sides, since the hole and the crown are outline from above. The inside of the tire, behind the sidewalls, never makes the outline: its far rings took 8 sides, stitched to the full count at the lips of the hole. A sidewall ring that bulges can draw the edge of the hole at a slant, so look before you cut its sides. The tread and lettering stay in the texture and normal map. The lugs are most of the cost: 44 of them. Work out the fewest triangles one lug can take and still show its top and its steps at the shoulder: its end faces, its sides toward the ring and its inner tip may be paint, a slope instead of a wall, or shared with the ring. Try a lug that is highest at the shoulder, where it makes the outline, and fades into the crown. Judge it standing against the background, from the side and from above.

**How low:** round things save less than boxes, because their sides are their outline. Between 40 and 55% of the detailed count is likely here. Share corners between neighbouring triangles (an indexed mesh) wherever the shading and texture run on.
