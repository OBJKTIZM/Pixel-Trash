# Steel rim: baseline

Read experiments/baseline/rules.md, then experiments/baseline/light-brief.md for how to work. Your object is "steel rim". Your folder is steel-rim.

**The detailed model:** experiments/scout/steel-rim/model.js, 702 triangles (one mesh), map and normal map at 1024 px. Where its parts have no useful names, give yours plain ones. Its pictures are experiments/baseline/models/steel-rim-source-near.png and -source-around.png. Judged at 2 m, where 1 mm is about 0.74 pixels.

**Must still show:**
1. A steel wheel lying face up: two flanges with a narrower barrel between, like a spool, and the dished centre inside the top.
2. The centre bore, the five lug holes and the round vent holes: you see through them from above.
3. The crushed place in the flange.
4. Black paint with rust on the lips and round the holes.

**What must come off:** nothing.

**Watch for:** The holes are real mesh now. Holes cut in triangles cost a lot: make the disc a plain shallow shape and cut the holes out in the texture (alphaTest), with their edges painted. The thickness of the disc doesn't show at 2 m. The two flanges are outline and need the most sides, about 20; the barrel between them can have fewer, joined by one band. The barrel's inside shows only from above, down past the disc, and from below.

**How low:** round things save less than boxes, because their sides are their outline. Between 40 and 55% of the detailed count is likely here. Share corners between neighbouring triangles (an indexed mesh) wherever the shading and texture run on.
