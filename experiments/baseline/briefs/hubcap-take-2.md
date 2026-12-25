# Hubcap take 2: baseline

Read experiments/baseline/rules.md, then experiments/baseline/light-brief.md for how to work. Your object is "hubcap take 2". Your folder is hubcap-take-2.

**The detailed model:** experiments/scout/hubcap-take-2/model.js, 684 triangles (one mesh), one map at 1024 px, with cut-outs. Where its parts have no useful names, give yours plain ones. Its pictures are experiments/baseline/models/hubcap-take-2-source-near.png and -source-around.png. Judged at 2 m, where 1 mm is about 0.74 pixels.

**Must still show:**
1. A shallow dish lying face up with a rolled rim, a raised ring, and a small dome in the middle.
2. Five small teardrop vents you see through.
3. The rim bent up on one side, and the dents.
4. Dull hazed steel, rusty at the rim and round the vents.

**What must come off:** nothing.

**Watch for:** The name for the tool is exactly "hubcap take 2". The vents are already cut out in the texture: keep them so. Go through the rings one at a time: many step by under 2 pixels (1 mm is about 0.74 pixels). The rim is outline all round and needs the most sides, about 20; the dome can have 8 to 10. The underside is the same skin seen from behind, unless something else shows there. The clips under the rim hardly show.

**How low:** round things save less than boxes, because their sides are their outline. Between 40 and 55% of the detailed count is likely here. Share corners between neighbouring triangles (an indexed mesh) wherever the shading and texture run on.
