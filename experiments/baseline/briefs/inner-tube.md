# Inner tube: baseline

Read experiments/baseline/rules.md, then experiments/baseline/light-brief.md for how to work. Your object is "inner tube". Your folder is inner-tube.

**The detailed model:** experiments/scout/inner-tube/model.js, 696 triangles (tube 576, valve 120), map and normal map at 1024 px. Where its parts have no useful names, give yours plain ones. Its pictures are experiments/baseline/models/inner-tube-source-near.png and -source-around.png. Judged at 2 m, where 1 mm is about 0.74 pixels.

**Must still show:**
1. A limp rubber ring lying down: one half still plump, about 90 mm tall, the other collapsed to a flat double layer.
2. The soft creases where it goes from full to flat, and the uneven, wandering hole.
3. The two red patches and the brass-tipped valve sticking up from inside the ring.

**What must come off:** nothing.

**Watch for:** The valve has 120 triangles and is about 15 pixels tall: a stalk of a few triangles with a brass tip. The tube is soft: read the part of rules.md on soft shapes. The corners don't need to follow rings: the plump half needs a rounder section, the flat half only a top, a bottom and a soft edge. The creases can go in the normal map, except where they bend the outline. It must stay smooth and limp; straight stretches along the outer edge or the hole mean you went too far. It is lying on the ground, but it can be turned over, so keep an underside, plainer than the top.

**How low:** round things save less than boxes, because their sides are their outline. Between 40 and 55% of the detailed count is likely here. Share corners between neighbouring triangles (an indexed mesh) wherever the shading and texture run on.
